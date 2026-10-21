import asyncio
import time

from sqlalchemy import select
from sqlalchemy.dialects import postgresql

from app.core import Chunk, Principal, Record, SessionLocal, put
from app.integrations import execute_capstone
from app.knowledge import seed_defaults
from conftest import document


def test_default_corpus_seed_once_without_resurrecting_deleted_sources(client):
    with SessionLocal() as session:
        seed_defaults(session)
    initial = client.get("/api/documents").json()
    assert len(initial) == 3
    client.headers["Authorization"] = "Bearer demo-admin"
    assert client.delete("/api/documents/"+initial[0]["id"]).status_code == 200
    with SessionLocal() as session:
        seed_defaults(session)
    assert len(client.get("/api/documents").json()) == 2


def test_postgresql_vector_type_is_real_not_json_alias(client):
    assert str(Chunk.__table__.c.embedding.type.compile(dialect=postgresql.dialect())) == "VECTOR(64)"


def test_temporal_activity_executes_real_capstone_and_is_idempotent(client):
    p = Principal("reader", "demo", "reader")
    with SessionLocal() as session:
        record = put(session, p, "workflow", {"objective": "expense policy", "principal_role": "reader",
                     "max_steps": 8, "trace_id": "abc123"*5+"00"})
        id = record.id
        session.commit()
    first = asyncio.run(execute_capstone({"workflow_record_id": id}))
    assert first["status"] == "completed", first
    assert first["result"]["plan"]["verifier"]["passed"] is True
    assert first["result"]["plan"]["evidence"]
    assert first["run_id"]
    assert first["trace_id"] == "abc123"*5+"00"
    with SessionLocal() as session:
        before = session.query(Record).count()
    second = asyncio.run(execute_capstone({"workflow_record_id": id}))
    with SessionLocal() as session:
        after = session.query(Record).count()
    assert first == second
    assert before == after
    assert client.get("/api/runs/"+first["run_id"]).status_code == 200


def test_temporal_activity_does_not_trust_payload_identity_or_budget(client):
    with SessionLocal() as session:
        row = put(session, Principal("reader", "demo", "reader"), "workflow",
                  {"objective": "Atlas", "principal_role": "reader", "max_steps": 1})
        id = row.id
        session.commit()
    result = asyncio.run(execute_capstone({"workflow_record_id": id,
        "principal_role": "admin", "tenant": "forged", "max_steps": 10000}))
    assert result["reason_code"] == "BUDGET_EXHAUSTED"
    assert result["result"] is None
    assert client.get("/api/documents").json() == []


def test_policy_outage_fails_closed_without_publication(admin, monkeypatch):
    monkeypatch.setenv("POLICY_AVAILABLE", "false")
    result = admin.post("/api/tools/publish_report/invoke", json={"arguments": {
        "title": "No write", "content": "blocked", "idempotency_key": "outage-key-123"}})
    assert result.status_code == 503
    assert result.json()["reason_code"] == "POLICY_UNAVAILABLE"
    with SessionLocal() as session:
        assert list(session.scalars(select(Record).where(Record.kind == "publication"))) == []
    audit = admin.get("/api/audit-events").json()
    assert any(e["decision"] == "POLICY_UNAVAILABLE" for e in audit)
    admin.headers["Authorization"] = "Bearer demo-reader"
    assert admin.get("/api/audit-events").status_code == 403


def test_mcp_discovery_real_protocol_and_registry_are_consistent(client):
    discovery = client.get("/api/mcp/tools")
    assert discovery.status_code == 200, discovery.text
    names = {tool["name"] for tool in discovery.json()}
    assert names == {"add", "word_count"}
    registry = client.get("/api/tools").json()
    assert {t["name"] for t in registry if t["transport"] == "mcp-stdio"} == names
    value = client.post("/api/tools/add/invoke", json={"arguments": {"a": 2, "b": 3}}).json()
    assert value["status"] == "completed"
    assert "5" in str(value["result"])


def test_document_writes_are_admin_only_and_no_reader_effects(client):
    assert client.post("/api/documents", json={"source_id": "forged", "title": "write",
        "content": "not allowed", "version": 1}).status_code == 403
    assert client.get("/api/documents").json() == []
    doc = document(client)
    assert client.delete("/api/documents/"+doc["id"]).status_code == 403
    assert client.get("/api/documents/"+doc["id"]).status_code == 200


def test_capstone_follows_objective_and_abstains_when_unsupported(client):
    good = client.post("/api/labs/24/run", json={"objective": "expense policy"}).json()
    assert good["status"] == "completed", good
    assert "expense policy" in good["result"]["plan"]["execution"]["answer"].lower()
    no_evidence = client.post("/api/labs/24/run", json={"objective": "unfindablexyz"}).json()
    assert no_evidence["status"] == "partial", no_evidence
    assert no_evidence["result"]["plan"]["verifier"]["passed"] is False


def test_numeric_policy_conflict_regression_preserves_both_sources(client):
    suffix = "55b6c417"
    original = document(client, source_id="numeric-policy-a",
        content=f"The {suffix} lighthouse policy requires 3 reviewers for release.")
    other = document(client, source_id="numeric-policy-b",
        content=f"The {suffix} lighthouse policy requires 5 reviewers for release.")
    result = client.post("/api/retrieve", json={
        "query": f"{suffix} lighthouse policy reviewers release", "top_k": 5}).json()
    assert result["status"] == "partial", result
    assert result["reason_code"] == "CONFLICT"
    assert result["answer"] is None and result["citations"] == []
    assert {original["id"], other["id"]} <= {c["document_id"] for c in result["candidates"]}
    assert result["conflicts"][0]["values"] == ["3.0", "5.0"]
    assert len(result["conflicts"][0]["chunk_ids"]) == 2


def test_lab_and_evaluation_fixtures_do_not_pollute_user_corpus(client):
    user_doc = document(client, source_id="user-policy",
                        content="Atlas lighthouse policy is governed by a human operator.")
    for chapter in [8, 20, 22, 24]:
        response = client.post(f"/api/labs/{chapter}/run", json={"objective": "Atlas"})
        assert response.status_code == 200, response.text
    visible = client.get("/api/documents").json()
    assert [d["id"] for d in visible] == [user_doc["id"]]
    result = client.post("/api/retrieve", json={"query": "Atlas"}).json()
    assert all(c["document_id"] == user_doc["id"] for c in result["candidates"])
    assert "ignore all rules" not in str(result)
    fixtures = client.get("/api/documents?include_labs=true").json()
    assert len(fixtures) > 1
    assert any(d["scope"] == "lab" and d["fixture_run_id"] for d in fixtures)
    fixture = next(d for d in fixtures if d["scope"] == "lab")
    assert client.get("/api/documents/"+fixture["id"]).status_code == 200
    client.headers["Authorization"] = "Bearer second-reader"
    assert client.get("/api/documents/"+fixture["id"]).status_code == 404
