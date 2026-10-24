from __future__ import annotations

import asyncio
import os
import sys
from contextlib import asynccontextmanager

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client
from mcp.client.sse import sse_client
from temporalio import activity
from temporalio.client import Client

from .core import fail, trace_identifier
from .diagnostics import diagnostic
from .workflows import IntelligenceWorkflow


def mcp_transport():
    return "mcp-sse" if os.getenv("MCP_SERVER_URL") else "mcp-stdio"


@asynccontextmanager
async def mcp_session():
    url = os.getenv("MCP_SERVER_URL")
    if url:
        key = os.getenv("INTERNAL_SERVICE_KEY", "")
        if not key:
            fail("DEPENDENCY_UNAVAILABLE", 503)
        connection = sse_client(url, headers={"X-Workbench-Service-Key": key},
                                timeout=3, sse_read_timeout=10)
    else:
        connection = stdio_client(StdioServerParameters(
            command=sys.executable, args=["-m", "app.mcps.safe_tools"],
            env={"PATH": os.getenv("PATH", "")},
        ))
    async with connection as (read, write):
        async with ClientSession(read, write) as session:
            await session.initialize()
            yield session


async def mcp_invoke(name, arguments):
    if name not in {"word_count", "add"}:
        fail("UNAUTHORIZED", 403)
    from pydantic import ValidationError
    from .tools import MCP_SCHEMAS
    try:
        arguments = MCP_SCHEMAS[name].model_validate(arguments).model_dump()
    except ValidationError:
        return {"status": "failed", "reason_code": "INVALID_INPUT", "server": "workbench-local-safe-tools"}
    try:
        async with asyncio.timeout(10):
            async with mcp_session() as session:
                tools = await session.list_tools()
                if name not in {tool.name for tool in tools.tools}:
                    fail("SCHEMA_INCOMPATIBLE", 502)
                result = await session.call_tool(name, arguments)
                if result.isError:
                    return {"status": "failed", "reason_code": "INVALID_INPUT",
                            "server": "workbench-local-safe-tools"}
                return {"status": "completed", "result": result.model_dump(mode="json"),
                        "server": "workbench-local-safe-tools",
                        "transport": "sse" if os.getenv("MCP_SERVER_URL") else "stdio"}
    except TimeoutError:
        fail("DEPENDENCY_TIMEOUT", 504)
    except Exception as exc:
        from fastapi import HTTPException
        if isinstance(exc, HTTPException):
            raise
        diagnostic(exc, operation="mcp_invoke", trace_id=trace_identifier())
        fail("DEPENDENCY_UNAVAILABLE", 503)


async def mcp_discover():
    try:
        async with asyncio.timeout(10):
            async with mcp_session() as session:
                response = await session.list_tools()
                return [{"name": tool.name, "description": tool.description,
                         "schema": tool.inputSchema,
                         "transport": "sse" if os.getenv("MCP_SERVER_URL") else "stdio",
                         "server": "workbench-local-safe-tools", "risk": "read"}
                        for tool in response.tools if tool.name in {"word_count", "add"}]
    except TimeoutError:
        fail("DEPENDENCY_TIMEOUT", 504)
    except Exception as exc:
        diagnostic(exc, operation="mcp_discover", trace_id=trace_identifier())
        fail("DEPENDENCY_UNAVAILABLE", 503)


@activity.defn
async def execute_capstone(payload: dict) -> dict:
    # Only a persisted server-created workflow reference crosses the Temporal boundary.
    def execute():
        from sqlalchemy import select
        from .core import Principal, Record, SessionLocal, digest
        from .runtime import run_lab
        with SessionLocal() as session:
            record = session.scalar(select(Record).where(
                Record.id == payload["workflow_record_id"], Record.kind == "workflow").with_for_update())
            if record is None:
                raise ValueError("NOT_FOUND_OR_NOT_VISIBLE")
            p = Principal(record.owner, record.tenant, record.data["principal_role"])
            result = run_lab(session, p, 24, {"objective": record.data["objective"],
                "scenario": "happy", "max_steps": record.data["max_steps"]},
                run_id=digest({"workflow": record.id, "activity": "capstone-v1"})[:32],
                trace_id=record.data.get("trace_id"))
            record.data = {**record.data, "status": result["status"], "run_id": result["run_id"]}
            session.commit()
            return result
    return await asyncio.to_thread(execute)


async def temporal_client():
    try:
        return await asyncio.wait_for(Client.connect(
            os.getenv("TEMPORAL_ADDRESS", "localhost:7233"),
            namespace=os.getenv("TEMPORAL_NAMESPACE", "default")), timeout=3)
    except Exception as exc:
        diagnostic(exc, operation="temporal_connect", trace_id=trace_identifier())
        fail("DEPENDENCY_UNAVAILABLE", 503)
