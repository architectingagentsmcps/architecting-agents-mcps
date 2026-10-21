from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

AgentRole = Literal["planner", "executor", "verifier", "router", "supervisor", "finance", "engineering"]
ROLES: tuple[AgentRole, ...] = (
    "planner", "executor", "verifier", "router", "supervisor", "finance", "engineering",
)


class EvidenceCheck(BaseModel):
    model_config = ConfigDict(extra="forbid")
    document_id: str = Field(min_length=1, max_length=64)
    text: str = Field(max_length=100000)
    source_span: str = Field(max_length=100000)
    content_digest: str = Field(min_length=64, max_length=64)
    source_digest: str = Field(min_length=64, max_length=64)


class AgentTask(BaseModel):
    model_config = ConfigDict(extra="forbid")
    objective: str = Field(min_length=1, max_length=4000)
    evidence: list[EvidenceCheck] = Field(default_factory=list, max_length=20)


class AgentRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    contract_version: Literal["1.0"] = "1.0"
    trace_id: str = Field(min_length=1, max_length=64)
    deadline_at: float = Field(gt=0, allow_inf_nan=False)
    task: AgentTask


class Step(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: int
    goal: str = Field(max_length=4000)
    depends_on: list[int]
    tool: Literal["safe_search"] | None = None
    operator: Literal["source_span_verifier"] | None = None


class Proposal(BaseModel):
    model_config = ConfigDict(extra="forbid")
    plan: list[Step] | None = None
    tool: Literal["safe_search"] | None = None
    query: str | None = Field(default=None, max_length=4000)
    top_k: int | None = Field(default=None, ge=1, le=20)
    passed: bool | None = None
    checks_executed: int | None = Field(default=None, ge=0, le=20)
    rule: str | None = None
    route: Literal["finance", "engineering"] | None = None
    specialists: list[Literal["finance", "engineering"]] | None = Field(default=None, max_length=2)
    allowed_tools: list[Literal["safe_search"]] | None = Field(default=None, max_length=1)
    authority_expanded: Literal[False] = False
    status: Literal["completed", "partial"] = "completed"
    reason_code: Literal["EVIDENCE_INSUFFICIENT"] | None = None


class AgentResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")
    contract_version: Literal["1.0"] = "1.0"
    agent: AgentRole
    trace_id: str
    proposal: Proposal
