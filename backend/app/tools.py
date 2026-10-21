from __future__ import annotations

import os
import time
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, ValidationError
from sqlalchemy import update

from .core import Record, audit, digest, event, fail, get, identifier, put, records, serialize, trace_identifier
from .knowledge import retrieve


class CalculateArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    operation: str = Field(pattern="^(add|subtract|multiply|divide)$")
    a: float = Field(ge=-1e9, le=1e9, allow_inf_nan=False)
    b: float = Field(ge=-1e9, le=1e9, allow_inf_nan=False)


class SearchArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    query: str = Field(min_length=1, max_length=2000)
    top_k: int = Field(default=5, ge=1, le=20)


class PublishArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str = Field(min_length=1, max_length=120)
    content: str = Field(min_length=1, max_length=5000)
    idempotency_key: str = Field(min_length=8, max_length=120)
    approval_id: str | None = None


class MCPAddArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    a: float = Field(ge=-1e9, le=1e9, allow_inf_nan=False)
    b: float = Field(ge=-1e9, le=1e9, allow_inf_nan=False)


class MCPWordCountArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    text: str = Field(max_length=4000)


TOOL_SCHEMAS = {"calculate": CalculateArgs, "safe_search": SearchArgs, "publish_report": PublishArgs}
MCP_SCHEMAS = {"add": MCPAddArgs, "word_count": MCPWordCountArgs}


def catalog():
    direct = [{"name": name, "version": "1.0.0", "owner": "workbench",
        "risk": "write" if name == "publish_report" else "read",
        "requires_approval": name == "publish_report", "schema": schema.model_json_schema(),
        "deprecation": None, "compatibility": "major-version-exact", "transport": "local"}
        for name, schema in TOOL_SCHEMAS.items()]
    return direct + [{"name": name, "version": "1.0.0", "owner": "workbench-local-safe-tools",
        "risk": "read", "requires_approval": False, "schema": schema.model_json_schema(),
        "deprecation": None, "compatibility": "pinned-sdk-1.9.0",
        "transport": "mcp-sse" if os.getenv("MCP_SERVER_URL") else "mcp-stdio"}
        for name, schema in MCP_SCHEMAS.items()]


def action_digest(p, name, arguments):
    return digest({"tenant": p.tenant, "principal": p.id, "tool": name,
                   "arguments": {k: v for k, v in arguments.items() if k != "approval_id"}})


def invoke(session, p, name, arguments, trace_id=None):
    trace_id = trace_id or trace_identifier()
    if name not in TOOL_SCHEMAS:
        fail("SCHEMA_INCOMPATIBLE", 404)
    try:
        args = TOOL_SCHEMAS[name].model_validate(arguments).model_dump()
    except ValidationError:
        fail("INVALID_INPUT", 422)
    if name == "calculate":
        if args["operation"] == "divide" and args["b"] == 0:
            fail("INVALID_INPUT", 422)
        a, b = args["a"], args["b"]
        value = {"add": lambda: a+b, "subtract": lambda: a-b,
                 "multiply": lambda: a*b, "divide": lambda: a/b}[args["operation"]]()
        result = {"value": value}
    elif name == "safe_search":
        result = retrieve(session, p, **args)
    else:
        if os.getenv("POLICY_AVAILABLE", "true").lower() != "true":
            audit(session, p, "POLICY_UNAVAILABLE", trace_id, name)
            fail("POLICY_UNAVAILABLE", 503)
        if not p.admin:
            event(session, p, "tool.denied", trace_id, status="denied", reason_code="UNAUTHORIZED")
            audit(session, p, "UNAUTHORIZED", trace_id, name)
            fail("UNAUTHORIZED", 403)
        fingerprint = action_digest(p, name, args)
        prior = next((r for r in records(session, p, "publication")
            if r.data["idempotency_key"] == args["idempotency_key"]), None)
        if prior:
            if prior.data["action_digest"] != fingerprint:
                fail("CONFLICT", 409)
            return {"status": "completed", "result": serialize(prior), "replayed": True}
        if not args.get("approval_id"):
            approval = put(session, p, "approval", {"tool": name, "action_digest": fingerprint,
                "status": "pending", "requested_by": p.id}, expires=time.time()+300)
            return {"status": "partial", "reason_code": "APPROVAL_REQUIRED",
                    "approval_id": approval.id, "action_digest": fingerprint, "expires_at": approval.expires}
        approval = get(session, p, "approval", args["approval_id"])
        if approval.data["status"] != "approved" or approval.data["action_digest"] != fingerprint:
            fail("UNAUTHORIZED", 403)
        # Atomic consume protects against concurrent approval replay.
        consumed = session.execute(update(Record).where(Record.id == approval.id,
            Record.version == approval.version, Record.expires > time.time()).values(
                version=approval.version+1, data={**approval.data, "status": "consumed"}))
        if consumed.rowcount != 1:
            fail("CONFLICT", 409)
        publication_id = digest({"tenant": p.tenant, "idempotency_key": args["idempotency_key"]})[:32]
        from sqlalchemy.exc import IntegrityError
        try:
            with session.begin_nested():
                result = serialize(put(session, p, "publication", {**args, "action_digest": fingerprint},
                                       id=publication_id))
        except IntegrityError:
            fail("CONFLICT", 409)
        audit(session, p, "AUTHORIZED", trace_id, publication_id, fingerprint)
    event(session, p, "tool.completed", trace_id, status="completed")
    return {"status": "completed", "result": result, "trace_id": trace_id,
            "trust": "untrusted-tool-output"}
