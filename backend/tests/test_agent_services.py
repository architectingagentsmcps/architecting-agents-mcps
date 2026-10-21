import importlib
import time

import httpx
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.agents.client import dispatch
from app.agents.contracts import AgentRequest, AgentTask, EvidenceCheck, ROLES
from app.agents.verifier import run as verify
from app.mcps.safe_tools import app as mcp_app


@pytest.mark.parametrize("role", ROLES)
def test_each_role_has_independent_authenticated_service(role, monkeypatch):
    monkeypatch.setenv("INTERNAL_SERVICE_KEY", "synthetic-test-key")
    app = importlib.import_module(f"app.agents.{role}").app
    body = AgentRequest(trace_id="test-trace", deadline_at=time.time()+5,
                        task=AgentTask(objective="expense policy")).model_dump()
    with TestClient(app) as service:
        assert service.get("/health").json()["agent"] == role
        assert service.post("/execute", json=body).status_code == 401
        response = service.post("/execute", json=body,
                                headers={"X-Workbench-Service-Key": "synthetic-test-key"})
        assert response.status_code == 200, response.text
        assert response.json()["agent"] == role
        assert response.json()["trace_id"] == "test-trace"
        assert response.json()["proposal"]["authority_expanded"] is False
        assert "DATABASE_URL" not in str(service.get("/health").json())


@pytest.mark.parametrize("role", ROLES)
def test_agent_refuses_missing_service_configuration_and_expired_deadline(role, monkeypatch):
    app = importlib.import_module(f"app.agents.{role}").app
    body = AgentRequest(trace_id="test", deadline_at=time.time()+5,
                        task=AgentTask(objective="Atlas")).model_dump()
    with TestClient(app) as service:
        monkeypatch.delenv("INTERNAL_SERVICE_KEY", raising=False)
        assert service.post("/execute", json=body).status_code == 401
        monkeypatch.setenv("INTERNAL_SERVICE_KEY", "synthetic-test-key")
        body["deadline_at"] = time.time()-1
        response = service.post("/execute", json=body,
                                headers={"X-Workbench-Service-Key": "synthetic-test-key"})
        assert response.status_code == 504
        assert response.json()["detail"]["reason_code"] == "DEPENDENCY_TIMEOUT"


def test_verifier_rejects_empty_tampered_or_wrong_digest_evidence():
    assert verify(AgentTask(objective="Atlas")).passed is False
    snapshot = EvidenceCheck(document_id="source", text="grounded", source_span="grounded",
                             content_digest="a"*64, source_digest="a"*64)
    assert verify(AgentTask(objective="Atlas", evidence=[snapshot])).passed is True
    for change in [{"source_span": "different"}, {"source_digest": "b"*64}]:
        changed = snapshot.model_copy(update=change)
        assert verify(AgentTask(objective="Atlas", evidence=[changed])).passed is False


def test_remote_dispatch_sends_trace_deadline_and_validates_response(monkeypatch):
    monkeypatch.setenv("AGENT_URL_TEMPLATE", "http://agent-{role}:8100")
    monkeypatch.setenv("INTERNAL_SERVICE_KEY", "synthetic-test-key")
    calls = []

    def post(url, **kwargs):
        calls.append((url, kwargs))
        return httpx.Response(200, json={
            "agent": "executor", "trace_id": "correlation",
            "proposal": {"tool": "safe_search", "query": "Atlas", "top_k": 5,
                         "allowed_tools": ["safe_search"]},
        })

    monkeypatch.setattr(httpx, "post", post)
    output = dispatch("executor", AgentTask(objective="Atlas"),
                      trace_id="correlation", deadline=time.monotonic()+3)
    assert output.query == "Atlas"
    url, kwargs = calls[0]
    assert url == "http://agent-executor:8100/execute"
    assert kwargs["headers"]["X-Workbench-Service-Key"] == "synthetic-test-key"
    assert time.time() < kwargs["json"]["deadline_at"] <= time.time()+3
    assert 0 < kwargs["timeout"] <= 3
    assert "tenant" not in kwargs["json"]["task"] and "role" not in kwargs["json"]["task"]


@pytest.mark.parametrize("response", [
    {"agent": "finance", "trace_id": "correlation", "proposal": {}},
    {"agent": "executor", "trace_id": "wrong", "proposal": {}},
    {"agent": "executor", "trace_id": "correlation", "proposal": {"tool": "publish_report"}},
    {"agent": "executor", "trace_id": "correlation", "proposal": {"authority_expanded": True}},
    {"agent": "executor", "trace_id": "correlation", "proposal": {"tool": "safe_search", "query": "Atlas"}},
    {"agent": "executor", "trace_id": "correlation", "proposal": {
        "tool": "safe_search", "query": "different task", "top_k": 5, "allowed_tools": ["safe_search"]}},
])
def test_untrusted_agent_response_cannot_change_contract_or_authority(response, monkeypatch):
    monkeypatch.setenv("AGENT_URL_TEMPLATE", "http://agent-{role}:8100")
    monkeypatch.setenv("INTERNAL_SERVICE_KEY", "synthetic-test-key")
    monkeypatch.setattr(httpx, "post", lambda *args, **kwargs: httpx.Response(200, json=response))
    with pytest.raises(HTTPException) as error:
        dispatch("executor", AgentTask(objective="Atlas"),
                 trace_id="correlation", deadline=time.monotonic()+3)
    assert error.value.detail["reason_code"] == "SCHEMA_INCOMPATIBLE"


@pytest.mark.parametrize("failure,reason", [
    (httpx.ConnectError("offline"), "DEPENDENCY_UNAVAILABLE"),
    (httpx.ReadTimeout("deadline"), "DEPENDENCY_TIMEOUT"),
])
def test_configured_remote_agent_never_silently_falls_back(failure, reason, monkeypatch):
    monkeypatch.setenv("AGENT_URL_TEMPLATE", "http://agent-{role}:8100")
    monkeypatch.setenv("INTERNAL_SERVICE_KEY", "synthetic-test-key")

    def unavailable(*args, **kwargs):
        raise failure

    monkeypatch.setattr(httpx, "post", unavailable)
    with pytest.raises(HTTPException) as error:
        dispatch("planner", AgentTask(objective="Atlas"), trace_id="test",
                 deadline=time.monotonic()+3)
    assert error.value.detail["reason_code"] == reason


def test_mcp_network_server_refuses_anonymous_and_wrong_key(monkeypatch):
    monkeypatch.setenv("INTERNAL_SERVICE_KEY", "synthetic-test-key")
    with TestClient(mcp_app) as service:
        assert service.get("/health").status_code == 200
        assert service.get("/sse").status_code == 401
        assert service.post("/messages/", headers={"X-Workbench-Service-Key": "wrong"}).status_code == 401


def test_deployment_catalog_names_every_independent_source_and_container(client):
    response = client.get("/api/deployment")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 8
    assert {r["role"] for r in data if r["kind"] == "agent"} == set(ROLES)
    assert len({r["module"] for r in data}) == 8
    assert len({r["container"] for r in data}) == 8


def test_verifier_disagreement_has_explicit_non_success_reason(client, monkeypatch):
    import app.runtime as runtime
    original = runtime.call_agent

    def disagree(context, role, **kwargs):
        if role == "verifier":
            return {"passed": False}
        return original(context, role, **kwargs)

    monkeypatch.setattr(runtime, "call_agent", disagree)
    result = client.post("/api/labs/15/run", json={"objective": "expense policy"}).json()
    assert result["status"] == "partial"
    assert result["reason_code"] == "EVIDENCE_INSUFFICIENT"
    assert result["result"]["verifier"]["passed"] is False
