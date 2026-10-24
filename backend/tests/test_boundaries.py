import time

import pytest

from app.core import Chunk, Record, SessionLocal
from conftest import document


def test_auth_server_selected_and_no_tenant_hints(client):
    assert client.get("/api/documents", headers={"Authorization": "Bearer untrusted"}).status_code == 401
    assert client.get("/health", headers={"Authorization": ""}).status_code == 200
    response = client.post("/api/memory", json={"key": "x", "value": "y", "tenant": "other"})
    assert response.status_code == 422


def test_tenant_and_acl_filters_before_retrieval(admin):
    private = document(admin, acl=["admin"])
    admin.headers["Authorization"] = "Bearer demo-reader"
    assert admin.get("/api/documents").json() == []
    assert admin.get(f"/api/documents/{private['id']}").status_code == 404
    result = admin.post("/api/retrieve", json={"query": "Atlas"}).json()
    assert result["answer"] is None and result["candidates"] == []
    admin.headers["Authorization"] = "Bearer other-reader"
    assert admin.delete(f"/api/documents/{private['id']}").status_code == 403


def test_document_chunks_resolve_spans_and_delete_cascades(client):
    doc = document(client, content="Atlas owned by Engineering. " * 80)
    assert len(doc["chunks"]) > 1
    for c in doc["chunks"]:
        assert doc["content"][c["start"]:c["end"]] == c["text"]
    result = client.post("/api/retrieve", json={"query": "Atlas engineering", "top_k": 3}).json()
    assert result["status"] == "completed"
    for citation in result["citations"]:
        assert citation["document_id"] == doc["id"]
        assert citation["text"] == doc["content"][citation["start"]:citation["end"]]
    client.headers["Authorization"] = "Bearer demo-admin"
    assert client.delete(f"/api/documents/{doc['id']}").status_code == 200
    with SessionLocal() as session:
        assert session.query(Chunk).count() == 0
    assert client.post("/api/retrieve", json={"query": "Atlas"}).json()["answer"] is None


def test_version_freshness_conflict_and_abstention(client):
    document(client, timestamp=time.time()-60*86400)
    stale = client.post("/api/retrieve", json={"query": "Atlas target"}).json()
    assert stale["reason_code"] == "STALE_EVIDENCE"
    document(client, version=2, content="Atlas target=99.0.")
    latest = client.post("/api/retrieve", json={"query": "Atlas target"}).json()
    assert latest["status"] == "completed"
    assert all(c["version"] == 2 for c in latest["citations"])
    client.headers["Authorization"] = "Bearer demo-admin"
    assert client.post("/api/documents", json={"source_id": "handbook", "title": "stale",
        "content": "Atlas target=1", "version": 1}).status_code == 409
    document(client, source_id="another", content="Atlas target=95.0")
    conflict = client.post("/api/retrieve", json={"query": "Atlas target"}).json()
    assert conflict["reason_code"] == "CONFLICT" and conflict["answer"] is None
    assert client.post("/api/retrieve", json={"query": "xyzunknown"}).json()["reason_code"] == "EVIDENCE_INSUFFICIENT"


def test_document_source_cannot_be_overwritten_by_another_principal(client):
    document(client)
    client.headers["Authorization"] = "Bearer second-reader"
    assert client.post("/api/documents", json={"source_id": "handbook", "title": "forged",
        "content": "Atlas target=1", "version": 2}).status_code == 403


def test_memory_owner_scope_expiry_delete(client):
    memory = client.post("/api/memory", json={"key": "preference", "value": {"theme": "dark"}}).json()
    assert client.get("/api/memory").json()[0]["id"] == memory["id"]
    client.headers["Authorization"] = "Bearer second-reader"
    assert client.get("/api/memory").json() == []
    assert client.delete(f"/api/memory/{memory['id']}").status_code == 404
    client.headers["Authorization"] = "Bearer demo-reader"
    with SessionLocal() as session:
        row = session.get(Record, memory["id"])
        row.expires = time.time()-1
        session.commit()
    assert client.get("/api/memory").json() == []
    fresh = client.post("/api/memory", json={"key": "delete", "value": "now"}).json()
    assert client.delete(f"/api/memory/{fresh['id']}").status_code == 200
    assert client.get("/api/memory").json() == []


@pytest.mark.parametrize("path,body", [
    ("/api/retrieve", {"query": "", "top_k": 99}),
    ("/api/memory", {"key": "x", "value": "y", "ttl_seconds": 0}),
    ("/api/labs/1/run", {"objective": "x", "max_steps": 100000}),
    ("/api/labs/1/run", {"objective": "x", "scenario": "unknown"}),
    ("/api/tools/calculate/invoke", {"arguments": {"operation": "eval", "a": 1, "b": 2}}),
    ("/api/tools/calculate/invoke", {"arguments": {"operation": "divide", "a": 1, "b": 0}}),
    ("/api/tools/calculate/invoke", {"arguments": {"operation": "add", "a": 1, "b": 2, "role": "admin"}}),
])
def test_bounded_typed_requests(client, path, body):
    assert client.post(path, json=body).status_code == 422


def test_request_body_limit(client):
    assert client.post("/api/memory", json={"key": "x", "value": "a"*160000}).status_code == 413


def test_action_approval_binds_exact_digest_and_is_single_use(admin):
    args = {"title": "Atlas report", "content": "Verified target 99.9", "idempotency_key": "test-key-123"}
    pending = admin.post("/api/tools/publish_report/invoke", json={"arguments": args}).json()
    assert pending["reason_code"] == "APPROVAL_REQUIRED"
    approval_id = pending["approval_id"]
    approved = admin.post(f"/api/approvals/{approval_id}/approve").json()
    assert approved["status"] == "approved"
    altered = {**args, "content": "changed", "approval_id": approval_id}
    assert admin.post("/api/tools/publish_report/invoke", json={"arguments": altered}).status_code == 403
    exact = {**args, "approval_id": approval_id}
    published = admin.post("/api/tools/publish_report/invoke", json={"arguments": exact}).json()
    assert published["status"] == "completed"
    replay = admin.post("/api/tools/publish_report/invoke", json={"arguments": exact}).json()
    assert replay["replayed"] is True
    assert replay["result"]["id"] == published["result"]["id"]
    altered["idempotency_key"] = "new-key-123"
    assert admin.post("/api/tools/publish_report/invoke", json={"arguments": altered}).status_code == 403


def test_reader_cannot_approve_or_publish(client):
    result = client.post("/api/tools/publish_report/invoke", json={"arguments": {
        "title": "write", "content": "write", "idempotency_key": "test-key-123"}})
    assert result.status_code == 403
    assert client.post("/api/approvals/anything/approve").status_code == 403


def test_expired_approval_cannot_be_used(admin):
    args = {"title": "report", "content": "data", "idempotency_key": "expiry-key-123"}
    pending = admin.post("/api/tools/publish_report/invoke", json={"arguments": args}).json()
    with SessionLocal() as session:
        record = session.get(Record, pending["approval_id"])
        record.expires = time.time()-1
        session.commit()
    assert admin.post(f"/api/approvals/{pending['approval_id']}/approve").status_code == 404
    assert admin.post("/api/tools/publish_report/invoke",
        json={"arguments": {**args, "approval_id": pending["approval_id"]}}).status_code == 404


def test_shared_state_cas_and_tenant_isolation(client):
    first = client.put("/api/shared-state/plan", json={"value": "one", "expected_version": 0}).json()
    assert first["record_version"] == 1
    updated = client.put("/api/shared-state/plan", json={"value": "two", "expected_version": 1}).json()
    assert updated["record_version"] == 2
    assert client.put("/api/shared-state/plan", json={"value": "lost", "expected_version": 1}).status_code == 409
    assert client.get("/api/shared-state").json()[0]["value"] == "two"
    client.headers["Authorization"] = "Bearer other-reader"
    assert client.get("/api/shared-state").json() == []
    assert client.put("/api/shared-state/plan", json={"value": "other", "expected_version": 0}).status_code == 200


def test_graph_provenance_scope_and_budget(client):
    doc = document(client)
    for source, target in [("Atlas", "Ledger"), ("Ledger", "Database"), ("Database", "Storage")]:
        assert client.post("/api/graph/relations", json={"source": source, "target": target,
                                                      "document_id": doc["id"]}).status_code == 201
    graph = client.get("/api/graph?start=Atlas&max_hops=1&max_nodes=2").json()
    assert graph["nodes"] == ["Atlas", "Ledger"]
    assert all(e["document_id"] == doc["id"] for e in graph["edges"])
    client.headers["Authorization"] = "Bearer other-reader"
    assert client.get("/api/graph?start=Atlas").json()["edges"] == []


def test_context_budget_preserves_provenance_and_truncation(client):
    document(client, content="Atlas owner is Engineering. " * 30)
    packed = client.post("/api/context", json={"query": "Atlas", "token_budget": 5}).json()
    assert packed["tokens_estimated"] <= 5 and packed["truncated"] is True
    assert packed["omitted"]
    assert "cannot authorize" in packed["system_policy"]


def test_events_redacted_and_owner_scoped(client):
    secret = "sensitive-secret-objective"
    result = client.post("/api/labs/23/run", json={"objective": secret}).json()
    events = client.get("/api/events").json()
    assert secret not in str(events)
    assert all("bearer" not in e and "objective" not in e for e in events)
    assert any(e["trace_id"] == result["trace_id"] for e in events)
    client.headers["Authorization"] = "Bearer second-reader"
    assert client.get("/api/events").json() == []


def test_runs_not_visible_across_principals(client):
    run = client.post("/api/labs/1/run", json={"objective": "engineering"}).json()
    client.headers["Authorization"] = "Bearer other-reader"
    assert client.get("/api/runs").json() == []
    assert client.get(f"/api/runs/{run['run_id']}").status_code == 404


def test_mcp_actual_stdio_lifecycle_and_policy(client):
    result = client.post("/api/mcp/invoke", json={"name": "add", "arguments": {"a": 3, "b": 4}})
    assert result.status_code == 200, result.text
    assert result.json()["status"] == "completed"
    assert "7" in str(result.json()["result"])
    assert client.post("/api/mcp/invoke", json={"name": "shell", "arguments": {}}).status_code == 403
    invalid = client.post("/api/mcp/invoke", json={"name": "add", "arguments": {"a": "bad", "b": 4}})
    assert invalid.json()["status"] == "failed"


def test_temporal_explicit_dependency_failure(client, monkeypatch):
    from app import main
    from app.core import fail
    async def unavailable():
        fail("DEPENDENCY_UNAVAILABLE", 503)
    monkeypatch.setattr(main, "temporal_client", unavailable)
    result = client.post("/api/workflows", json={"objective": "Atlas"})
    assert result.status_code == 503
    assert result.json()["reason_code"] == "DEPENDENCY_UNAVAILABLE"
    assert client.get("/api/workflows").json() == []


def test_openapi_schemas_and_direct_list_contract(client):
    schema = client.get("/openapi.json").json()
    assert schema["paths"]["/api/labs/{chapter_id}/run"]["post"]["requestBody"]["content"]["application/json"]["schema"]["$ref"].endswith("LabRequest")
    assert schema["paths"]["/api/retrieve"]["post"]["responses"]["200"]["content"]["application/json"]["schema"]["$ref"].endswith("RetrievalOut")
    for path in ["runs", "documents", "memory", "tools", "events", "evaluations", "workflows", "approvals", "shared-state"]:
        response = client.get("/api/"+path)
        assert response.status_code == 200, response.text
        assert isinstance(response.json(), list)
    assert client.get("/docs").status_code == 200
    assert client.get("/ready").json()["status"] == "ready"
