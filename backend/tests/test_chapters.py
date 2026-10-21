import pytest


@pytest.mark.parametrize("chapter", range(1, 25))
def test_each_chapter_executes_distinct_capability(client, chapter):
    response = client.post(f"/api/labs/{chapter}/run",
        json={"objective": "engineering Atlas availability", "scenario": "happy", "max_steps": 8})
    assert response.status_code == 200, response.text
    result = response.json()
    assert result["status"] == "completed", result
    assert result["steps"] == 3
    assert result["reason_code"] is None
    assert [action["phase"] for action in result["actions"]] == ["plan", "execute", "verify"]
    assert result["version_manifest"]["model"] == "offline-extractive-v1"
    assert result["result"]
    assert client.get(f"/api/runs/{result['run_id']}").json() == result
    events = client.get("/api/events").json()
    assert any(e["trace_id"] == result["trace_id"] for e in events)


@pytest.mark.parametrize("chapter", range(1, 25))
@pytest.mark.parametrize("scenario,reason,status", [
    ("budget", "BUDGET_EXHAUSTED", "failed"),
    ("invalid", "INVALID_INPUT", "invalid"),
    ("unauthorized", "UNAUTHORIZED", "denied"),
])
def test_each_chapter_failure_is_persisted_without_protected_effect(client, chapter, scenario, reason, status):
    response = client.post(f"/api/labs/{chapter}/run",
                           json={"objective": "Atlas", "scenario": scenario})
    result = response.json()
    assert response.status_code == 200, response.text
    assert result["status"] == status, result
    assert result["reason_code"] == reason
    assert result["result"] is None
    assert client.get("/api/documents").json() == []
    assert client.get("/api/memory").json() == []
    assert client.get("/api/shared-state").json() == []


@pytest.mark.parametrize("chapter", range(1, 25))
def test_deadline_enforced_every_chapter(client, chapter):
    result = client.post(f"/api/labs/{chapter}/run",
                         json={"objective": "Atlas", "scenario": "timeout"}).json()
    assert result["status"] == "failed", result
    assert result["reason_code"] == "DEPENDENCY_TIMEOUT"


@pytest.mark.parametrize("chapter", [8, 12, 15, 16, 24])
def test_stale_evidence_never_becomes_grounded_success(client, chapter):
    result = client.post(f"/api/labs/{chapter}/run",
                         json={"objective": "Atlas", "scenario": "stale"}).json()
    assert result["status"] == "partial", result
    assert result["reason_code"] in {"STALE_EVIDENCE", "EVIDENCE_INSUFFICIENT"}


@pytest.mark.parametrize("chapter", [8, 12, 15, 17, 21, 24])
def test_conflicts_preserved(client, chapter):
    result = client.post(f"/api/labs/{chapter}/run",
                         json={"objective": "Atlas", "scenario": "conflict"}).json()
    assert result["status"] in {"partial", "needs_reconciliation"}, result
    assert result["reason_code"] in {"CONFLICT", "OUTCOME_UNKNOWN", "EVIDENCE_INSUFFICIENT"}


def test_graph_budget_failure_rolls_back_executed_writes(client):
    result = client.post("/api/labs/7/run",
                         json={"objective": "Atlas", "scenario": "happy", "max_steps": 2}).json()
    assert result["reason_code"] == "BUDGET_EXHAUSTED"
    assert client.get("/api/memory").json() == []


def test_chapter_catalog_has_real_metadata(client):
    chapters = client.get("/api/chapters").json()
    assert [c["id"] for c in chapters] == list(range(1, 25))
    assert len({c["algorithm"] for c in chapters}) == 24
    assert all(set(["concept", "example", "invariant", "formula", "implementation", "limitations"]) <= set(c) for c in chapters)


def test_unknown_route_abstains(client):
    result = client.post("/api/labs/13/run", json={"objective": "unknown unrelated task"}).json()
    assert result["status"] == "partial"
    assert result["reason_code"] == "EVIDENCE_INSUFFICIENT"


def test_real_measurements_and_release_gate(client):
    report = client.post("/api/evaluations/run").json()
    assert report["sample_size"] == report["executed"] == len(report["tests"])
    assert report["skipped"] == 0
    assert all(t["passed"] for t in report["tests"]), report
    assert report["metrics"]["pass_rate"] == 1
    assert report["metrics"]["critical_failures"] == 0
    assert report["release_gate"] == "passed"
    assert client.get("/api/evaluations").json()[0]["id"] == report["id"]
