import importlib
import os
import time

import httpx
from pydantic import ValidationError

from ..core import event, fail
from .contracts import AgentRequest, AgentResponse, AgentRole, AgentTask, Proposal, ROLES


def validate_proposal(role: AgentRole, task: AgentTask, proposal: Proposal) -> Proposal:
    if role == "planner":
        plan = proposal.plan or []
        valid = (len(plan) == 2 and plan[0].id == 1 and plan[0].tool == "safe_search"
                 and plan[0].goal == task.objective and plan[0].depends_on == []
                 and plan[1].id == 2 and plan[1].operator == "source_span_verifier"
                 and plan[1].depends_on == [1])
    elif role in {"executor", "finance", "engineering"}:
        expected = task.objective if role == "executor" else role
        valid = (proposal.tool == "safe_search" and proposal.query == expected
                 and proposal.top_k is not None and proposal.allowed_tools == ["safe_search"])
    elif role == "supervisor":
        valid = (proposal.specialists == ["engineering", "finance"]
                 and proposal.allowed_tools == ["safe_search"])
    elif role == "verifier":
        valid = (proposal.passed is not None and proposal.checks_executed == len(task.evidence)
                 and bool(proposal.rule) and (bool(task.evidence) or proposal.passed is False))
    else:
        valid = ((proposal.status == "completed" and proposal.route is not None and proposal.reason_code is None)
                 or (proposal.status == "partial" and proposal.route is None
                     and proposal.reason_code == "EVIDENCE_INSUFFICIENT"))
    if not valid:
        fail("SCHEMA_INCOMPATIBLE", 502)
    return proposal


def dispatch(role: AgentRole, task: AgentTask, *, trace_id: str, deadline: float) -> Proposal:
    if role not in ROLES:
        fail("SCHEMA_INCOMPATIBLE", 502)
    remaining = deadline - time.monotonic()
    if remaining <= 0:
        fail("DEPENDENCY_TIMEOUT", 504)
    template = os.getenv("AGENT_URL_TEMPLATE")
    if not template:
        return validate_proposal(role, task, importlib.import_module(f"app.agents.{role}").run(task))
    key = os.getenv("INTERNAL_SERVICE_KEY", "")
    if not key:
        fail("DEPENDENCY_UNAVAILABLE", 503)
    request = AgentRequest(trace_id=trace_id, deadline_at=time.time()+remaining, task=task)
    try:
        response = httpx.post(template.format(role=role)+"/execute",
                              json=request.model_dump(),
                              headers={"X-Workbench-Service-Key": key},
                              timeout=min(remaining, 5))
    except httpx.TimeoutException:
        fail("DEPENDENCY_TIMEOUT", 504)
    except httpx.RequestError:
        fail("DEPENDENCY_UNAVAILABLE", 503)
    if response.status_code != 200:
        fail("DEPENDENCY_TIMEOUT" if response.status_code == 504 else "DEPENDENCY_UNAVAILABLE",
             504 if response.status_code == 504 else 503)
    try:
        result = AgentResponse.model_validate(response.json())
    except (ValidationError, ValueError):
        fail("SCHEMA_INCOMPATIBLE", 502)
    if result.agent != role or result.trace_id != trace_id:
        fail("SCHEMA_INCOMPATIBLE", 502)
    if time.monotonic() >= deadline:
        fail("DEPENDENCY_TIMEOUT", 504)
    return validate_proposal(role, task, result.proposal)


def call_agent(context, role: AgentRole, *, objective=None, evidence=None) -> dict:
    proposal = dispatch(role, AgentTask(
        objective=objective if objective is not None else context["objective"],
        evidence=evidence or [],
    ), trace_id=context["trace_id"], deadline=context["deadline"])
    event(context["session"], context["p"], f"agent.{role}.completed", context["trace_id"],
          status="completed" if proposal.status == "completed" else "partial")
    return proposal.model_dump(exclude_none=True)
