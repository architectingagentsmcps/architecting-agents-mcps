from __future__ import annotations

import asyncio
import os
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import select, text
from sqlalchemy.exc import IntegrityError
from temporalio.common import WorkflowIDReusePolicy
from temporalio.service import RPCError, RPCStatusCode

from .chapters import chapter_catalog
from .core import (Database, Identity, MANIFEST, Record, SessionLocal, audit, db, digest, engine, event, fail,
                   get, identifier, initialize, put, records, serialize, trace_identifier)
from .integrations import IntelligenceWorkflow, mcp_discover, mcp_invoke, temporal_client
from .knowledge import (add_relation, classify_legacy_lab_fixtures, document, ingest, pack_context,
                        remove_document, retrieve, seed_defaults, traverse)
from .runtime import cas, evaluate, run_lab
from .schemas import (Chapter, ContextRequest, DocumentCreate, DocumentOut, Envelope, HealthOut,
    LabRequest, MCPInvoke, MemoryCreate, MemoryOut, ObjectOut, OverviewOut, RelationCreate,
    RetrievalOut, RetrieveRequest, StateUpdate, ToolInvoke, ToolOut, WorkflowCreate)
from .tools import MCP_SCHEMAS, catalog, invoke
from .agents.contracts import ROLES
from .models import model_metadata
from .diagnostics import diagnostic


@asynccontextmanager
async def lifespan(app):
    initialize()
    if os.getenv("SEED_SAMPLE_CORPUS", "true").lower() == "true":
        with SessionLocal() as session:
            seed_defaults(session)
    with SessionLocal() as session:
        classify_legacy_lab_fixtures(session)
    yield


app = FastAPI(title="Enterprise Intelligence Workbench", version="1.0.0", lifespan=lifespan,
              description="Deterministic by default; optional Azure OpenAI grounded extractive chat. Demo credentials are local-only.")
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173,http://localhost:3000").split(","),
                   allow_credentials=False, allow_methods=["GET", "POST", "PUT", "DELETE"],
                   allow_headers=["Authorization", "Content-Type"])


@app.exception_handler(HTTPException)
async def http_error(request, exc):
    detail = exc.detail if isinstance(exc.detail, dict) else {"reason_code": "INTERNAL"}
    return JSONResponse(status_code=exc.status_code, content={**detail, "detail": detail},
                        headers=exc.headers)


@app.middleware("http")
async def request_size(request: Request, call_next):
    # Streaming count also protects callers without a Content-Length header.
    if request.method in {"POST", "PUT", "PATCH"}:
        data = bytearray()
        async for piece in request.stream():
            data.extend(piece)
            if len(data) > 150000:
                return JSONResponse(status_code=413, content={"reason_code": "INVALID_INPUT"})
        request._body = bytes(data)
    try:
        return await call_next(request)
    except Exception as exc:
        diagnostic(exc, operation="http_request", trace_id=trace_identifier())
        raise


try:
    from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor
    from opentelemetry.sdk.trace import TracerProvider
    from opentelemetry import trace
    provider = TracerProvider()
    # OTLP export is optional; instrumentation and local event records work offline.
    if os.getenv("OTEL_EXPORTER_OTLP_ENDPOINT"):
        from opentelemetry.exporter.otlp.proto.grpc.trace_exporter import OTLPSpanExporter
        from opentelemetry.sdk.trace.export import BatchSpanProcessor
        provider.add_span_processor(BatchSpanProcessor(OTLPSpanExporter(
            endpoint=os.environ["OTEL_EXPORTER_OTLP_ENDPOINT"],
            insecure=os.getenv("OTEL_EXPORTER_OTLP_INSECURE", "true").lower() == "true")))
    trace.set_tracer_provider(provider)
    FastAPIInstrumentor.instrument_app(app)
except ImportError:
    pass


@app.get("/health", response_model=HealthOut)
def health():
    return {"status": "ok", "service": "workbench-backend"}


@app.get("/ready", response_model=ObjectOut)
def ready():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return {"status": "ready", "database": "connected",
                "temporal": "checked-on-demand; not required for offline labs"}
    except Exception as exc:
        diagnostic(exc, operation="readiness", trace_id=trace_identifier())
        fail("DEPENDENCY_UNAVAILABLE", 503)


@app.get("/api/overview", response_model=OverviewOut)
def overview(p: Identity, session: Database):
    runs = records(session, p, "run")
    return {"metrics": {"chapters": 24, "runs": len(runs),
        "completed_runs": sum(r.data["status"] == "completed" for r in runs),
        "documents": sum(r.data.get("scope") != "lab" for r in records(session, p, "document")),
        "lab_documents": sum(r.data.get("scope") == "lab" for r in records(session, p, "document")), "tools": len(catalog()),
        "evaluations": len(records(session, p, "evaluation"))},
        "services": [{"name": "database", "status": "connected", "adapter": engine.dialect.name},
                     {"name": "langgraph", "status": "local"},
                     {"name": "mcp", "status": "sse-on-demand" if os.getenv("MCP_SERVER_URL") else "stdio-on-demand"},
                     *[{"name": f"agent-{role}", "status": "configured-http" if os.getenv("AGENT_URL_TEMPLATE")
                        else "local", "adapter": f"app.agents.{role}"} for role in ROLES],
                     {"name": "temporal", "status": "checked-on-demand"}],
        "models": model_metadata(),
        "version_manifest": MANIFEST}


@app.get("/api/models", response_model=list[ObjectOut])
def models(p: Identity):
    return model_metadata()


@app.get("/api/deployment", response_model=list[ObjectOut], tags=["Deployment"])
def deployment(p: Identity):
    """Configured process topology, not a claim of current dependency health."""
    return [
        *[{"id": f"agent-{role}", "kind": "agent", "role": role,
           "module": f"app/agents/{role}.py", "container": f"agent-{role}",
           "transport": "http" if os.getenv("AGENT_URL_TEMPLATE") else "in-process",
           "health": "check-compose-health", "authority": "proposal-only"}
          for role in ROLES],
        {"id": "mcp-safe-tools", "kind": "mcp-server", "module": "app/mcps/safe_tools.py",
         "container": "mcp-safe-tools", "tools": ["add", "word_count"],
         "transport": "sse" if os.getenv("MCP_SERVER_URL") else "stdio",
         "health": "check-compose-health"},
    ]


@app.get("/api/chapters", response_model=list[Chapter])
def chapters(p: Identity):
    return chapter_catalog()


@app.post("/api/labs/{chapter_id}/run", response_model=Envelope)
def lab(chapter_id: int, body: LabRequest, p: Identity, session: Database):
    if chapter_id not in range(1, 25):
        fail("NOT_FOUND_OR_NOT_VISIBLE", 404)
    return run_lab(session, p, chapter_id, body.model_dump())


@app.get("/api/runs", response_model=list[Envelope])
def runs(p: Identity, session: Database):
    return [r.data for r in records(session, p, "run")]


@app.get("/api/runs/{id}", response_model=Envelope)
def run(id: str, p: Identity, session: Database):
    return get(session, p, "run", id).data


@app.get("/api/documents", response_model=list[DocumentOut])
def documents(p: Identity, session: Database, include_labs: bool = False):
    return [serialize(r) for r in records(session, p, "document") if include_labs or r.data.get("scope") != "lab"]


@app.post("/api/documents", response_model=DocumentOut, status_code=201)
def create_document(body: DocumentCreate, p: Identity, session: Database):
    if not p.admin:
        fail("UNAUTHORIZED", 403)
    result = ingest(session, p, body.model_dump())
    event(session, p, "document.created", identifier(), status="completed", resource_id=result["id"])
    session.commit()
    return result


@app.get("/api/documents/{id}", response_model=DocumentOut)
def get_document(id: str, p: Identity, session: Database):
    return document(session, p, id)


@app.delete("/api/documents/{id}", response_model=ObjectOut)
def delete_document(id: str, p: Identity, session: Database):
    if not p.admin:
        fail("UNAUTHORIZED", 403)
    remove_document(session, p, id)
    event(session, p, "document.deleted", identifier(), status="completed", resource_id=id)
    session.commit()
    return {"status": "completed", "id": id}


@app.post("/api/retrieve", response_model=RetrievalOut)
def retrieval(body: RetrieveRequest, p: Identity, session: Database):
    return retrieve(session, p, **body.model_dump())


@app.get("/api/memory", response_model=list[MemoryOut])
def memories(p: Identity, session: Database):
    return [serialize(r) for r in records(session, p, "memory")]


@app.post("/api/memory", response_model=MemoryOut, status_code=201)
def create_memory(body: MemoryCreate, p: Identity, session: Database):
    result = put(session, p, "memory", {"key": body.key, "value": body.value, "scope": "tenant-and-principal"},
                 expires=time.time()+body.ttl_seconds)
    session.commit()
    return serialize(result)


@app.delete("/api/memory/{id}", response_model=ObjectOut)
def delete_memory(id: str, p: Identity, session: Database):
    record = get(session, p, "memory", id)
    session.delete(record)
    session.commit()
    return {"status": "completed", "id": id}


@app.get("/api/tools", response_model=list[ToolOut])
def tools(p: Identity):
    return catalog()


@app.post("/api/tools/{name}/invoke", response_model=ObjectOut)
def tool(name: str, body: ToolInvoke, p: Identity, session: Database):
    try:
        result = (asyncio.run(mcp_invoke(name, body.arguments)) if name in MCP_SCHEMAS
                  else invoke(session, p, name, body.arguments))
    except HTTPException:
        session.commit()
        raise
    session.commit()
    return result


@app.get("/api/events", response_model=list[ObjectOut])
def events(p: Identity, session: Database):
    return [serialize(r) for r in records(session, p, "event")]


@app.post("/api/evaluations/run", response_model=ObjectOut)
def evaluation(p: Identity, session: Database):
    result = evaluate(session, p)
    session.commit()
    return result


@app.get("/api/evaluations", response_model=list[ObjectOut])
def evaluations(p: Identity, session: Database):
    return [serialize(r) for r in records(session, p, "evaluation")]


@app.get("/api/approvals", response_model=list[ObjectOut])
def approvals(p: Identity, session: Database):
    return [serialize(r) for r in records(session, p, "approval")]


@app.post("/api/approvals/{id}/approve", response_model=ObjectOut)
def approve(id: str, p: Identity, session: Database):
    if not p.admin:
        fail("UNAUTHORIZED", 403)
    record = get(session, p, "approval", id)
    if record.data["status"] != "pending":
        fail("CONFLICT", 409)
    record.data = {**record.data, "status": "approved", "approved_by": p.id, "approved_at": time.time()}
    record.version += 1
    event(session, p, "approval.approved", identifier(), status="completed", resource_id=id)
    audit(session, p, "APPROVED", trace_identifier(), id, record.data["action_digest"])
    session.commit()
    return serialize(record)


@app.get("/api/shared-state", response_model=list[ObjectOut])
def shared_state(p: Identity, session: Database):
    return [serialize(r) for r in records(session, p, "shared_state")]


@app.put("/api/shared-state/{key}", response_model=ObjectOut)
def write_state(key: str, body: StateUpdate, p: Identity, session: Database):
    if not 1 <= len(key) <= 160:
        fail("INVALID_INPUT", 422)
    result = cas(session, p, key, body.value, body.expected_version)
    session.commit()
    return result


@app.post("/api/mcp/invoke", response_model=ObjectOut)
async def mcp_tool(body: MCPInvoke, p: Identity, session: Database):
    trace_id = trace_identifier()
    try:
        result = await mcp_invoke(body.name, body.arguments)
    except HTTPException as exc:
        event(session, p, "mcp.failed", trace_id, status="failed", reason_code=exc.detail["reason_code"])
        session.commit()
        raise
    event(session, p, "mcp.completed", trace_id, status=result["status"])
    session.commit()
    return {**result, "trace_id": trace_id}


@app.get("/api/mcp/tools", response_model=list[ObjectOut])
async def mcp_tools(p: Identity):
    return await mcp_discover()


@app.get("/api/workflows", response_model=list[ObjectOut])
def workflows(p: Identity, session: Database):
    return [serialize(r) for r in records(session, p, "workflow")]


@app.post("/api/workflows", response_model=ObjectOut, status_code=201)
async def start_workflow(body: WorkflowCreate, p: Identity, session: Database):
    id = (digest({"operation": "workflow-start-v1", "principal": p.id, "tenant": p.tenant,
                  "key": body.idempotency_key})[:32] if body.idempotency_key else identifier())
    prior = session.get(Record, id)
    if prior is not None:
        return await retry_workflow(prior, body, p, session)
    # A connection failure precedes dispatch, so no uncertain operation is created.
    client = await temporal_client()
    try:
        record = put(session, p, "workflow", {"status": "needs_reconciliation", "workflow_id": id,
            "reason_code": "OUTCOME_UNKNOWN",
            "task_queue": os.getenv("TEMPORAL_TASK_QUEUE", "intelligence-workbench"),
            "objective": body.objective, "principal_role": p.role, "max_steps": 8,
            "workflow_version": "capstone-v1", "trace_id": trace_identifier()}, id=id)
        session.commit()
    except IntegrityError:
        session.rollback()
        return await retry_workflow(get(session, p, "workflow", id), body, p, session)
    try:
        await asyncio.wait_for(client.start_workflow(IntelligenceWorkflow.run,
            {"workflow_record_id": id},
            id=id, task_queue=record.data["task_queue"],
            id_reuse_policy=WorkflowIDReusePolicy.REJECT_DUPLICATE), timeout=5)
    except Exception as exc:
        diagnostic(exc, operation="workflow_start", run_id=id, trace_id=record.data["trace_id"])
        # Only explicit server rejections prove the start was not accepted.
        rejected = isinstance(exc, RPCError) and exc.status in {
            RPCStatusCode.INVALID_ARGUMENT, RPCStatusCode.PERMISSION_DENIED,
            RPCStatusCode.UNAUTHENTICATED, RPCStatusCode.FAILED_PRECONDITION,
            RPCStatusCode.UNIMPLEMENTED,
        }
        if not rejected:
            return await reconcile_workflow(record, session, client)
        session.refresh(record)
        record.data = {**record.data, "status": "failed", "reason_code": "DEPENDENCY_UNAVAILABLE"}
        session.commit()
        return serialize(record)
    session.refresh(record)
    if record.data["status"] == "needs_reconciliation":
        record.data = {**record.data, "status": "queued", "reason_code": None}
        session.commit()
    return serialize(record)


async def retry_workflow(record, body, p, session):
    if (record.kind != "workflow" or record.owner != p.id or record.tenant != p.tenant
            or record.data["objective"] != body.objective):
        fail("CONFLICT", 409)
    if record.data["status"] == "needs_reconciliation":
        return await reconcile_workflow(record, session)
    return serialize(record)


async def reconcile_workflow(record, session, client=None):
    try:
        client = client or await temporal_client()
        handle = client.get_workflow_handle(record.id)
        description = await asyncio.wait_for(handle.describe(), 5)
        status = description.status.name.lower()
        output = await asyncio.wait_for(handle.result(), 2) if status == "completed" else None
    except Exception as exc:
        diagnostic(exc, operation="workflow_reconcile", run_id=record.id,
                   trace_id=record.data.get("trace_id"))
        # NOT_FOUND is not proof of rejection: a timed-out start can still arrive.
        session.refresh(record)
        return serialize(record)
    session.refresh(record)
    record.data = {**record.data, "status": status, "result": output, "reason_code": None}
    session.commit()
    return serialize(record)


@app.get("/api/workflows/{id}", response_model=ObjectOut)
async def workflow_status(id: str, p: Identity, session: Database):
    record = get(session, p, "workflow", id)
    if record.data["status"] == "failed" and record.data.get("reason_code") == "DEPENDENCY_UNAVAILABLE":
        return serialize(record)
    return await reconcile_workflow(record, session)


@app.post("/api/graph/relations", response_model=ObjectOut, status_code=201)
def relation(body: RelationCreate, p: Identity, session: Database):
    result = add_relation(session, p, **body.model_dump())
    session.commit()
    return serialize(result)


@app.get("/api/graph", response_model=ObjectOut)
def graph(p: Identity, session: Database, start: str = Query(min_length=1, max_length=100),
          max_hops: int = Query(default=3, ge=1, le=6), max_nodes: int = Query(default=12, ge=1, le=50)):
    return traverse(session, p, start, max_hops, max_nodes)


@app.post("/api/context", response_model=ObjectOut)
def context(body: ContextRequest, p: Identity, session: Database):
    result = retrieve(session, p, body.query, body.top_k)
    return {**pack_context(result["citations"], body.token_budget),
            "status": result["status"], "reason_code": result["reason_code"]}


@app.get("/api/architecture-decisions", response_model=list[ObjectOut])
def decisions(p: Identity, session: Database):
    return [serialize(r) for r in records(session, p, "adr")]


@app.get("/api/audit-events", response_model=list[ObjectOut])
def audit_events(p: Identity, session: Database):
    if not p.admin:
        fail("UNAUTHORIZED", 403)
    return [serialize(r) for r in records(session, p, "audit")]
