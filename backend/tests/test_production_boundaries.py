import asyncio
from types import SimpleNamespace

import pytest
from temporalio.common import WorkflowIDReusePolicy
from temporalio.service import RPCError, RPCStatusCode

from app import main, runtime
from app.core import Principal, SessionLocal, put
from app.schemas import WorkflowCreate


class Temporal:
    def __init__(self, start_error=None, describe_error=None):
        self.start_error = start_error
        self.describe_error = describe_error
        self.starts = []
        self.describes = []
        self.status = "RUNNING"

    async def start_workflow(self, *args, **kwargs):
        self.starts.append(kwargs)
        if self.start_error:
            raise self.start_error

    def get_workflow_handle(self, id):
        self.describes.append(id)
        return self

    async def describe(self):
        if self.describe_error:
            raise self.describe_error
        return SimpleNamespace(status=SimpleNamespace(name=self.status))

    async def result(self):
        return {"status": "completed", "run_id": "persisted-run"}


def install(monkeypatch, temporal):
    async def connect():
        return temporal
    monkeypatch.setattr(main, "temporal_client", connect)
    return temporal


def start(client, key="operation-one", objective="Atlas"):
    body = {"objective": objective}
    if key is not None:
        body["idempotency_key"] = key
    return client.post("/api/workflows", json=body)


@pytest.mark.parametrize("error", [
    TimeoutError("credential-private"),
    ConnectionError("credential-private"),
    RPCError("credential-private", RPCStatusCode.UNAVAILABLE, b""),
])
def test_ambiguous_start_preserves_identity_and_never_redispatches(client, monkeypatch, error):
    temporal = install(monkeypatch, Temporal(error,
        RPCError("not found", RPCStatusCode.NOT_FOUND, b"")))
    first = start(client)
    assert first.status_code == 201
    record = first.json()
    assert record["status"] == "needs_reconciliation"
    assert record["reason_code"] == "OUTCOME_UNKNOWN"
    assert record["id"] == record["workflow_id"]
    for response in [start(client), client.get("/api/workflows/"+record["id"])]:
        assert response.json()["id"] == record["id"]
        assert response.json()["status"] == "needs_reconciliation"
    assert len(temporal.starts) == 1
    assert temporal.starts[0]["id_reuse_policy"] == WorkflowIDReusePolicy.REJECT_DUPLICATE
    assert start(client, objective="changed payload").status_code == 409
    temporal.describe_error = None
    assert start(client).json()["status"] == "running"
    temporal.status = "COMPLETED"
    completed = client.get("/api/workflows/"+record["id"]).json()
    assert completed["status"] == "completed"
    assert completed["reason_code"] is None
    assert completed["result"]["run_id"] == "persisted-run"
    assert len(temporal.starts) == 1


def test_start_response_lost_after_acceptance_reconciles_immediately(client, monkeypatch):
    temporal = install(monkeypatch, Temporal(TimeoutError()))
    record = start(client).json()
    assert record["status"] == "running"
    assert record["reason_code"] is None
    assert start(client).json()["id"] == record["id"]
    assert len(temporal.starts) == 1


def test_unknown_start_survives_reconciliation_connection_outage(client, monkeypatch):
    temporal = install(monkeypatch, Temporal(TimeoutError(), TimeoutError()))
    first = start(client).json()

    async def disconnected():
        raise ConnectionError("private-connection-detail")

    monkeypatch.setattr(main, "temporal_client", disconnected)
    for response in [start(client), client.get("/api/workflows/"+first["id"])]:
        assert response.status_code in {200, 201}
        assert response.json()["status"] == "needs_reconciliation"
        assert response.json()["reason_code"] == "OUTCOME_UNKNOWN"
        assert response.json()["id"] == first["id"]
    assert len(temporal.starts) == 1


@pytest.mark.parametrize("key", ["", "x"*161])
def test_workflow_key_validation_happens_before_dispatch(client, monkeypatch, key):
    temporal = install(monkeypatch, Temporal())
    assert start(client, key=key).status_code == 422
    assert temporal.starts == []


def test_request_keys_are_principal_and_tenant_scoped_and_optional(client, monkeypatch):
    temporal = install(monkeypatch, Temporal())
    first = start(client).json()
    assert start(client).json()["id"] == first["id"]
    assert start(client, objective="different").status_code == 409
    ids = {first["id"]}
    for token in ["second-reader", "other-reader"]:
        response = client.post("/api/workflows", json={"objective": "Atlas",
            "idempotency_key": "operation-one"}, headers={"Authorization": "Bearer "+token})
        assert response.status_code == 201
        ids.add(response.json()["id"])
    assert len(ids) == 3
    assert start(client, key=None).json()["id"] != start(client, key=None).json()["id"]
    assert len(temporal.starts) == 5


@pytest.mark.parametrize("status", [
    RPCStatusCode.INVALID_ARGUMENT, RPCStatusCode.PERMISSION_DENIED,
    RPCStatusCode.UNAUTHENTICATED, RPCStatusCode.FAILED_PRECONDITION,
])
def test_explicit_rejection_is_not_unknown_or_retried(client, monkeypatch, status):
    temporal = install(monkeypatch, Temporal(RPCError("private", status, b"")))
    first = start(client).json()
    assert first["status"] == "failed"
    assert first["reason_code"] == "DEPENDENCY_UNAVAILABLE"
    assert start(client).json()["id"] == first["id"]
    assert client.get("/api/workflows/"+first["id"]).json()["status"] == "failed"
    assert len(temporal.starts) == 1
    assert temporal.describes == []


def test_concurrent_request_key_claim_dispatches_only_once(client, monkeypatch):
    temporal = Temporal()

    async def exercise():
        ready = asyncio.Event()
        connections = 0

        async def connect():
            nonlocal connections
            connections += 1
            if connections == 2:
                ready.set()
            await ready.wait()
            return temporal

        monkeypatch.setattr(main, "temporal_client", connect)
        with SessionLocal() as one, SessionLocal() as two:
            body = WorkflowCreate(objective="Atlas", idempotency_key="concurrent")
            p = Principal("reader", "demo", "reader")
            return await asyncio.gather(main.start_workflow(body, p, one),
                                        main.start_workflow(body, p, two))

    first, second = asyncio.run(exercise())
    assert first["id"] == second["id"]
    assert len(temporal.starts) == 1


@pytest.mark.parametrize("budget,completed,blocked", [
    (1, ["plan"], "execute"), (2, ["plan", "execute"], "verify"),
])
def test_budget_metadata_survives_effect_rollback(client, monkeypatch, budget, completed, blocked):
    def effect(c):
        put(c["session"], c["p"], "memory", {"key": "rollback-only"})
        return {"answer": "must not escape rollback"}
    monkeypatch.setitem(runtime.HANDLERS, 1, effect)
    result = client.post("/api/labs/1/run", json={
        "objective": "Atlas", "max_steps": budget}).json()
    assert result["result"] is None
    assert result["steps"] == budget
    assert result["actions"] == [
        *[{"phase": phase, "status": "completed"} for phase in completed],
        {"phase": blocked, "status": "failed", "admitted": False,
         "reason_code": "BUDGET_EXHAUSTED"},
    ]
    assert client.get("/api/memory").json() == []
    assert client.get("/api/runs/"+result["run_id"]).json() == result
    event = next(e for e in client.get("/api/events").json() if e["trace_id"] == result["trace_id"])
    assert event["steps"] == budget


def test_unexpected_failure_has_redacted_correlated_stack_and_admitted_phase(client, monkeypatch, caplog):
    secret = "private-objective credential=secret-key"

    def exploding_handler(c):
        put(c["session"], c["p"], "memory", {"key": secret})
        raise RuntimeError(secret)

    monkeypatch.setitem(runtime.HANDLERS, 1, exploding_handler)
    result = client.post("/api/labs/1/run", json={"objective": secret}).json()
    assert result["reason_code"] == "INTERNAL"
    assert result["result"] is None
    assert result["steps"] == 2
    assert result["actions"] == [
        {"phase": "plan", "status": "completed"},
        {"phase": "execute", "status": "failed", "reason_code": "INTERNAL"},
    ]
    assert client.get("/api/memory").json() == []
    logs = [r for r in caplog.records if r.name == "workbench.failures"]
    assert len(logs) == 1
    assert logs[0].exc_info is None
    message = logs[0].getMessage()
    for value in ["RuntimeError", "exploding_handler", result["run_id"], result["trace_id"]]:
        assert value in message
    assert secret not in message
    assert "raise RuntimeError" not in message
    assert "secret-key" not in str(result)


def test_timeout_before_admission_reports_zero_steps(client):
    result = client.post("/api/labs/1/run", json={
        "objective": "Atlas", "scenario": "timeout"}).json()
    assert result["steps"] == 0
    assert result["result"] is None
    assert result["actions"] == [{"phase": "plan", "status": "failed",
                                 "admitted": False, "reason_code": "DEPENDENCY_TIMEOUT"}]


def test_verification_failure_retains_admitted_execution_metadata(client, monkeypatch):
    def invalid(c):
        put(c["session"], c["p"], "memory", {"key": "must-roll-back"})
        return ["not a dictionary"]
    monkeypatch.setitem(runtime.HANDLERS, 1, invalid)
    result = client.post("/api/labs/1/run", json={"objective": "Atlas"}).json()
    assert result["result"] is None
    assert result["steps"] == 3
    assert result["actions"] == [
        {"phase": "plan", "status": "completed"},
        {"phase": "execute", "status": "completed"},
        {"phase": "verify", "status": "failed", "reason_code": "SCHEMA_INCOMPATIBLE"},
    ]
    assert client.get("/api/memory").json() == []


def test_workflow_diagnostics_omit_transport_message(client, monkeypatch, caplog):
    install(monkeypatch, Temporal(ConnectionError("credential-never-log"),
                                  RuntimeError("payload-never-log")))
    result = start(client).json()
    assert result["status"] == "needs_reconciliation"
    assert result["id"] in caplog.text
    assert result["trace_id"] in caplog.text
    assert "ConnectionError" in caplog.text and "RuntimeError" in caplog.text
    assert "credential-never-log" not in caplog.text
    assert "payload-never-log" not in caplog.text


def test_happy_graph_keeps_action_shape(client):
    result = client.post("/api/labs/1/run", json={"objective": "Atlas"}).json()
    assert result["steps"] == 3
    assert result["actions"] == [{"phase": phase, "status": "completed"}
                                 for phase in ["plan", "execute", "verify"]]
