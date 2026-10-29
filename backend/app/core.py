from __future__ import annotations

import hashlib
import json
import os
import re
import time
import uuid
from dataclasses import dataclass
from typing import Annotated, Any

from fastapi import Depends, Header, HTTPException
from sqlalchemy import JSON, Float, Integer, String, Text, create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, sessionmaker
from sqlalchemy.pool import StaticPool
from pgvector.sqlalchemy import Vector

MANIFEST = {
    "contract": "1.0.0", "model": "offline-extractive-v1",
    "embedding": "sha256-token-hash-64-v1", "policy": "tenant-acl-v1",
    "dataset": "synthetic-enterprise-v1", "runtime": "bounded-langgraph-v1",
    "langchain_core": "0.3.60", "langgraph": "0.4.5", "temporalio": "1.11.1", "mcp": "1.9.0",
}
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./workbench.db")
kwargs: dict[str, Any] = {}
if DATABASE_URL.startswith("sqlite"):
    kwargs["connect_args"] = {"check_same_thread": False}
    if ":memory:" in DATABASE_URL:
        kwargs["poolclass"] = StaticPool
engine = create_engine(DATABASE_URL, **kwargs)
SessionLocal = sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


class Record(Base):
    __tablename__ = "records"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    kind: Mapped[str] = mapped_column(String(40), index=True)
    tenant: Mapped[str] = mapped_column(String(100), index=True)
    owner: Mapped[str] = mapped_column(String(100), index=True)
    data: Mapped[dict] = mapped_column(JSON)
    created: Mapped[float] = mapped_column(Float, default=time.time)
    expires: Mapped[float | None] = mapped_column(Float, nullable=True)
    version: Mapped[int] = mapped_column(Integer, default=1)


class Chunk(Base):
    __tablename__ = "chunks"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    document_id: Mapped[str] = mapped_column(String(64), index=True)
    tenant: Mapped[str] = mapped_column(String(100), index=True)
    text: Mapped[str] = mapped_column(Text)
    start: Mapped[int] = mapped_column(Integer)
    end: Mapped[int] = mapped_column(Integer)
    embedding: Mapped[list] = mapped_column(JSON().with_variant(Vector(64), "postgresql"))


def initialize():
    from .models import configure_models
    config = configure_models()
    MANIFEST.update(model=config.model, model_mode=config.mode,
                    chat_deployment=config.deployment or "none", role_models="deterministic")
    if engine.dialect.name == "postgresql":
        from sqlalchemy import text
        with engine.begin() as connection:
            connection.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
    Base.metadata.create_all(engine)


@dataclass(frozen=True)
class Principal:
    id: str
    tenant: str
    role: str

    @property
    def admin(self):
        return self.role == "admin"


def fail(code: str, status: int = 400):
    raise HTTPException(status_code=status, detail={"reason_code": code})


def principal(authorization: Annotated[str | None, Header()] = None) -> Principal:
    token = authorization.removeprefix("Bearer ") if authorization else ""
    tokens = {
        os.getenv("DEMO_READER_TOKEN", "demo-reader"): Principal("reader", "demo", "reader"),
        os.getenv("DEMO_ADMIN_TOKEN", "demo-admin"): Principal("admin", "demo", "admin"),
    }
    # Additional tenants exist only through trusted server configuration.
    for key, value in json.loads(os.getenv("AUTH_TOKENS_JSON", "{}")).items():
        tokens[key] = Principal(value["id"], value["tenant"], value["role"])
    if not authorization or not authorization.startswith("Bearer ") or token not in tokens:
        fail("UNAUTHENTICATED", 401)
    identity = tokens[token]
    if os.getenv("REQUEST_RATE_LIMIT_ENABLED", "false").lower() == "true":
        from .admission import AdmissionUnavailable, request_limiter
        try:
            retry_after = request_limiter.admit(identity.tenant)
        except AdmissionUnavailable:
            fail("ADMISSION_UNAVAILABLE", 503)
        if retry_after is not None:
            raise HTTPException(429, detail={"reason_code": "RATE_LIMITED"},
                                headers={"Retry-After": str(retry_after)})
    return identity


Identity = Annotated[Principal, Depends(principal)]


def db():
    with SessionLocal() as session:
        yield session


Database = Annotated[Session, Depends(db)]


def identifier():
    return uuid.uuid4().hex


def trace_identifier():
    from opentelemetry import trace
    context = trace.get_current_span().get_span_context()
    return f"{context.trace_id:032x}" if context.is_valid else identifier()


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(",", ":")).encode()).hexdigest()


def put(session, p, kind, data, *, expires=None, id=None):
    record = Record(id=id or identifier(), kind=kind, tenant=p.tenant, owner=p.id,
                    data=data, expires=expires, created=time.time(), version=1)
    session.add(record)
    session.flush()
    return record


PRIVATE_KINDS = {"memory", "run", "approval", "workflow", "evaluation", "event"}


def visible(record, p):
    if record.tenant != p.tenant:
        return False
    if record.kind in PRIVATE_KINDS and not p.admin and record.owner != p.id:
        return False
    if record.kind == "document" and not p.admin and p.role not in record.data.get("acl", []):
        return False
    if record.kind == "document" and record.data.get("scope") == "lab" and not p.admin and record.owner != p.id:
        return False
    return record.expires is None or record.expires > time.time()


def records(session, p, kind):
    query = select(Record).where(Record.tenant == p.tenant, Record.kind == kind).order_by(Record.created.desc())
    return [r for r in session.scalars(query) if visible(r, p)]


def get(session, p, kind, id):
    record = session.get(Record, id)
    if not record or record.kind != kind or not visible(record, p):
        fail("NOT_FOUND_OR_NOT_VISIBLE", 404)
    return record


def serialize(record):
    return {"id": record.id, **record.data, "created_at": record.created,
            "expires_at": record.expires, "record_version": record.version,
            **({"version": record.version} if record.kind == "shared_state" else {})}


def event(session, p, name, trace_id, **fields):
    # Allowlisted operational metadata only. Never objective, token, content or tool arguments.
    allowed = {"status", "reason_code", "chapter_id", "steps", "duration_ms", "attempts", "resource_id"}
    return put(session, p, "event", {"event": name, "trace_id": trace_id,
        **{k: v for k, v in fields.items() if k in allowed}, "retention": "operational-7-days"},
        expires=time.time() + 7 * 86400)


def audit(session, p, decision, trace_id, resource_id, action_digest=None):
    return put(session, p, "audit", {"decision": decision, "trace_id": trace_id,
        "resource_id": resource_id, "action_digest": action_digest,
        "retention": "audit-365-days"}, expires=time.time()+365*86400)


def words(text):
    return re.findall(r"[a-z0-9]+", text.lower())
