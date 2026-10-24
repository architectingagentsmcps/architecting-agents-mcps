from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class LabRequest(StrictModel):
    objective: str = Field(min_length=1, max_length=4000)
    scenario: Literal["happy", "invalid", "timeout", "unauthorized", "conflict", "stale", "budget"] = "happy"
    max_steps: int = Field(default=8, ge=1, le=32)


class Envelope(BaseModel):
    status: Literal["completed", "partial", "denied", "invalid", "failed", "cancelled", "needs_reconciliation"]
    result: Any = None
    evidence_refs: list[Any] = Field(default_factory=list)
    actions: list[dict[str, Any]] = Field(default_factory=list)
    reason_code: str | None = None
    trace_id: str
    version_manifest: dict[str, str]
    run_id: str
    chapter_id: int
    steps: int


class Chapter(BaseModel):
    id: int
    title: str
    summary: str
    concept: str
    example: str
    invariant: str
    algorithm: str
    formula: str
    implementation: str
    limitations: str


class DocumentCreate(StrictModel):
    source_id: str = Field(min_length=1, max_length=160)
    title: str = Field(min_length=1, max_length=200)
    content: str = Field(min_length=1, max_length=100000)
    version: int = Field(default=1, ge=1)
    acl: list[Literal["reader", "admin"]] = Field(default_factory=lambda: ["reader"], min_length=1, max_length=2)
    timestamp: float | None = Field(default=None, ge=0, allow_inf_nan=False)


class ChunkOut(BaseModel):
    id: str
    chunk_id: str
    document_id: str
    text: str
    start: int
    end: int


class DocumentOut(BaseModel):
    id: str
    source_id: str
    title: str
    content: str
    version: int
    acl: list[str]
    timestamp: float
    content_digest: str
    created_at: float
    record_version: int
    expires_at: float | None = None
    chunks: list[ChunkOut] | None = None
    scope: str = "knowledge"
    fixture_run_id: str | None = None


class RetrieveRequest(StrictModel):
    query: str = Field(min_length=1, max_length=2000)
    top_k: int = Field(default=5, ge=1, le=20)


class Citation(BaseModel):
    chunk_id: str
    document_id: str
    source_id: str
    version: int
    start: int
    end: int
    text: str
    score: float
    stale: bool
    content_digest: str
    trust: str


class RetrievalOut(BaseModel):
    status: str
    answer: str | None
    citations: list[Citation]
    candidates: list[Citation]
    reason_code: str | None
    model: str
    conflicts: list[dict[str, Any]] = Field(default_factory=list)


class MemoryCreate(StrictModel):
    key: str = Field(min_length=1, max_length=160)
    value: Any
    ttl_seconds: int = Field(default=3600, ge=1, le=86400*30)


class MemoryOut(BaseModel):
    id: str
    key: str
    value: Any
    scope: str
    expires_at: float
    created_at: float
    record_version: int


class ToolInvoke(StrictModel):
    arguments: dict[str, Any] = Field(default_factory=dict)


class MCPInvoke(ToolInvoke):
    name: str = Field(min_length=1, max_length=80)


class WorkflowCreate(StrictModel):
    objective: str = Field(min_length=1, max_length=4000)
    idempotency_key: str | None = Field(default=None, min_length=1, max_length=160)


class StateUpdate(StrictModel):
    value: Any
    expected_version: int = Field(ge=0)


class RelationCreate(StrictModel):
    source: str = Field(min_length=1, max_length=100)
    target: str = Field(min_length=1, max_length=100)
    document_id: str
    inferred: bool = False


class ContextRequest(RetrieveRequest):
    token_budget: int = Field(default=180, ge=1, le=2000)


class ObjectOut(BaseModel):
    """Extensible versioned record; specialized contracts use dedicated response models."""
    model_config = ConfigDict(extra="allow")
    id: str | None = None


class HealthOut(BaseModel):
    status: str
    service: str


class OverviewOut(BaseModel):
    metrics: dict[str, int | float | str]
    services: list[dict[str, Any]]
    models: list[dict[str, Any]]
    version_manifest: dict[str, str]


class ToolOut(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    name: str
    version: str
    owner: str
    risk: str
    requires_approval: bool
    input_schema: dict[str, Any] = Field(alias="schema")
    deprecation: str | None
    compatibility: str
    transport: str
