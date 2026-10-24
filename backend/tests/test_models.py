import json
import time

import httpx
import pytest
from fastapi.testclient import TestClient

from app import models
from app.answer_policy import accepted_spans
from app.main import app
from conftest import document


@pytest.fixture
def azure_env(monkeypatch):
    for key, value in {
        "MODEL_MODE": "azure", "AZURE_OPENAI_ENDPOINT": "https://example.openai.azure.com",
        "AZURE_OPENAI_API_KEY": "test-secret-never-return",
        "AZURE_OPENAI_API_VERSION": "2024-10-21",
        "AZURE_OPENAI_CHAT_DEPLOYMENT": "grounded-chat-prod",
    }.items():
        monkeypatch.setenv(key, value)


@pytest.fixture
def azure_client(azure_env, client):
    return client


def mock_provider(monkeypatch, handler):
    original = httpx.Client

    def factory(**kwargs):
        assert kwargs["trust_env"] is False
        assert kwargs["follow_redirects"] is False
        assert 0 < kwargs["timeout"].read <= 5
        return original(transport=httpx.MockTransport(handler), **kwargs)

    monkeypatch.setattr(models.httpx, "Client", factory)


def completion(claims, **message):
    return httpx.Response(200, json={"choices": [{"finish_reason": "stop",
        "message": {"content": json.dumps({"claims": claims}), **message}}]})


def supported_completion(request):
    data = json.loads(json.loads(request.content)["messages"][1]["content"])
    chunk = data["evidence"][0]
    start, end = accepted_spans(data["question"], chunk["text"])[0]
    return completion([{"chunk_id": chunk["chunk_id"], "quote": chunk["text"][start:end]}])


def test_default_is_offline_and_safe_metadata(client, monkeypatch):
    def forbidden(**kwargs):
        pytest.fail("Default mode attempted network")
    monkeypatch.setattr(models.httpx, "Client", forbidden)
    document(client)
    result = client.post("/api/retrieve", json={"query": "Atlas"}).json()
    assert result["status"] == "completed"
    assert result["model"] == "offline-extractive-v1"
    assert client.get("/api/models").json()[0]["mode"] == "deterministic"
    report = client.post("/api/evaluations/run").json()
    assert report["evaluation_kind"] == "deterministic-synthetic-fixture"
    assert report["release_gate"] == "passed"


def test_azure_request_and_exact_citations(azure_client, monkeypatch):
    client = azure_client
    source = document(client)
    calls = []

    def handler(request):
        calls.append(request)
        assert request.url.path == "/openai/deployments/grounded-chat-prod/chat/completions"
        assert request.url.params["api-version"] == "2024-10-21"
        assert request.headers["api-key"] == "test-secret-never-return"
        payload = json.loads(request.content)
        schema = payload["response_format"]["json_schema"]
        assert schema["strict"] is True
        assert schema["schema"]["additionalProperties"] is False
        assert schema["schema"]["properties"]["claims"]["items"]["additionalProperties"] is False
        assert "tools" not in payload
        evidence = json.loads(payload["messages"][1]["content"])["evidence"]
        assert len(evidence) == 1
        return completion([{"chunk_id": evidence[0]["chunk_id"],
                            "quote": "Atlas owned by Engineering."}])

    mock_provider(monkeypatch, handler)
    result = client.post("/api/retrieve", json={"query": "Atlas"}).json()
    assert len(calls) == 1
    assert result["answer"] == "Atlas owned by Engineering."
    assert result["model"] == "grounded-chat-prod"
    citation = result["citations"][0]
    assert source["content"][citation["start"]:citation["end"]] == citation["text"]
    assert citation["chunk_id"] == source["chunks"][0]["chunk_id"]
    metadata = client.get("/api/models").json()
    assert metadata[0]["mode"] == "azure"
    assert metadata[0]["deployment"] == "grounded-chat-prod"
    assert metadata[1]["dimensions"] == 64
    overview = client.get("/api/overview").json()
    assert overview["models"] == metadata
    assert overview["version_manifest"]["model"] == "grounded-chat-prod"
    assert overview["version_manifest"]["model_mode"] == "azure"
    assert "test-secret" not in json.dumps(overview)
    assert "example.openai" not in json.dumps(overview)


@pytest.mark.parametrize("variable", ["AZURE_OPENAI_ENDPOINT", "AZURE_OPENAI_API_KEY",
    "AZURE_OPENAI_API_VERSION", "AZURE_OPENAI_CHAT_DEPLOYMENT"])
def test_missing_azure_config_fails_startup(azure_env, monkeypatch, variable):
    monkeypatch.delenv(variable)
    with pytest.raises(ValueError, match=variable):
        with TestClient(app):
            pass


@pytest.mark.parametrize("variable,value", [
    ("MODEL_MODE", "typo"),
    ("AZURE_OPENAI_ENDPOINT", "http://example.com"),
    ("AZURE_OPENAI_ENDPOINT", "https://user:password@example.com"),
    ("AZURE_OPENAI_ENDPOINT", "https://example.com/path?secret=value"),
    ("AZURE_OPENAI_API_VERSION", "invalid"),
    ("AZURE_OPENAI_CHAT_DEPLOYMENT", "../other"),
])
def test_invalid_configuration_fails_startup(azure_env, monkeypatch, variable, value):
    monkeypatch.setenv(variable, value)
    with pytest.raises(ValueError):
        with TestClient(app):
            pass


def test_deterministic_ignores_unused_azure_config(monkeypatch):
    monkeypatch.setenv("MODEL_MODE", "deterministic")
    monkeypatch.setenv("AZURE_OPENAI_ENDPOINT", "invalid")
    assert models.configure_models().mode == "deterministic"


@pytest.mark.parametrize("status", [401, 403, 429, 500, 302])
def test_provider_failure_is_explicit_redacted(azure_client, monkeypatch, status):
    document(azure_client)
    mock_provider(monkeypatch, lambda request: httpx.Response(status, text="test-secret-never-return"))
    response = azure_client.post("/api/retrieve", json={"query": "Atlas"})
    assert response.status_code == 503
    assert response.json()["reason_code"] == "MODEL_PROVIDER_UNAVAILABLE"
    assert "test-secret" not in response.text


@pytest.mark.parametrize("error,code,status", [
    (httpx.ReadTimeout, "MODEL_TIMEOUT", 504),
    (httpx.ConnectError, "MODEL_PROVIDER_UNAVAILABLE", 503),
])
def test_transport_failures(azure_client, monkeypatch, error, code, status):
    document(azure_client)
    def handler(request):
        raise error("secret provider details", request=request)
    mock_provider(monkeypatch, handler)
    response = azure_client.post("/api/retrieve", json={"query": "Atlas"})
    assert response.status_code == status
    assert response.json()["reason_code"] == code
    assert "secret" not in response.text


@pytest.mark.parametrize("attack", [
    "unknown-chunk", "fabricated-quote", "extra-authority", "empty", "malformed",
    "refusal", "tool-call", "truncated", "oversized", "non-json",
])
def test_invalid_or_unsupported_output_has_no_fallback(azure_client, monkeypatch, attack):
    source = document(azure_client)
    def handler(request):
        claim = {"chunk_id": source["chunks"][0]["chunk_id"], "quote": "Atlas"}
        if attack == "unknown-chunk":
            claim["chunk_id"] = "not-allowed"
        if attack == "fabricated-quote":
            claim["quote"] = "Atlas owned by Finance."
        if attack == "extra-authority":
            claim["role"] = "admin"
        if attack == "empty":
            return completion([])
        if attack == "malformed":
            return httpx.Response(200, json={"choices": []})
        if attack == "refusal":
            return completion([claim], refusal="denied")
        if attack == "tool-call":
            return completion([claim], tool_calls=[{"name": "publish_report"}])
        if attack == "truncated":
            response = completion([claim]).json()
            response["choices"][0]["finish_reason"] = "length"
            return httpx.Response(200, json=response)
        if attack == "oversized":
            return httpx.Response(200, text="x" * 65537)
        if attack == "non-json":
            return httpx.Response(200, text="not json")
        return completion([claim])
    mock_provider(monkeypatch, handler)
    response = azure_client.post("/api/retrieve", json={"query": "Atlas"})
    assert response.status_code == 502
    assert response.json()["reason_code"] == "MODEL_OUTPUT_INVALID"
    assert "answer" not in response.json()


@pytest.mark.parametrize("boundary", ["acl", "tenant", "stale", "conflict", "lab", "none"])
def test_evidence_boundaries_prevent_provider_calls(azure_client, monkeypatch, boundary):
    client = azure_client
    if boundary == "acl":
        document(client, acl=["admin"])
    elif boundary == "stale":
        document(client, timestamp=time.time() - 86400 * 60)
    elif boundary == "conflict":
        document(client)
        document(client, source_id="other", content="Atlas availability target=95.0.")
    elif boundary == "tenant":
        document(client)
        client.headers["Authorization"] = "Bearer other-reader"
    elif boundary == "lab":
        from app.core import Principal, SessionLocal
        from app.runtime import seed
        with SessionLocal() as session:
            seed(session, Principal("reader", "demo", "reader"), "isolated-fixture")
            session.commit()
    def forbidden(**kwargs):
        pytest.fail("Ineligible evidence reached provider")
    monkeypatch.setattr(models.httpx, "Client", forbidden)
    result = client.post("/api/retrieve", json={"query": "Atlas"}).json()
    assert result["answer"] is None
    assert not result["citations"]
    assert result["status"] == "partial"


def test_only_allowed_fresh_evidence_sent_and_hidden_ids_rejected(azure_client, monkeypatch):
    allowed = document(azure_client)
    hidden = document(azure_client, source_id="private", content="Atlas secret.", acl=["admin"])
    document(azure_client, source_id="stale", content="Atlas expired.",
             timestamp=time.time() - 86400 * 60)
    def handler(request):
        evidence = json.loads(json.loads(request.content)["messages"][1]["content"])["evidence"]
        assert [c["chunk_id"] for c in evidence] == [allowed["chunks"][0]["chunk_id"]]
        return completion([{"chunk_id": hidden["chunks"][0]["chunk_id"], "quote": "Atlas secret."}])
    mock_provider(monkeypatch, handler)
    response = azure_client.post("/api/retrieve", json={"query": "Atlas"})
    assert response.status_code == 502


def test_expired_deadline_prevents_network(azure_client, monkeypatch):
    document(azure_client)
    def forbidden(**kwargs):
        pytest.fail("Expired deadline reached provider")
    monkeypatch.setattr(models.httpx, "Client", forbidden)
    from app.core import Principal, SessionLocal
    from app.knowledge import retrieve
    from fastapi import HTTPException
    token = models.MODEL_DEADLINE.set(time.monotonic() - 1)
    try:
        with SessionLocal() as session, pytest.raises(HTTPException) as exc:
            retrieve(session, Principal("reader", "demo", "reader"), "Atlas")
        assert exc.value.detail["reason_code"] == "MODEL_TIMEOUT"
    finally:
        models.MODEL_DEADLINE.reset(token)


def test_azure_lab_failure_preserves_canonical_envelope(azure_client, monkeypatch):
    mock_provider(monkeypatch, lambda request: httpx.Response(503))
    result = azure_client.post("/api/labs/8/run", json={"objective": "Atlas"}).json()
    assert result["status"] == "failed"
    assert result["reason_code"] == "MODEL_PROVIDER_UNAVAILABLE"
    assert result["result"] is None
    assert result["version_manifest"]["model"] == "grounded-chat-prod"
    assert azure_client.get(f"/api/runs/{result['run_id']}").json() == result


def test_azure_successful_lab_and_fixture_evaluation(azure_client, monkeypatch):
    def handler(request):
        return supported_completion(request)
    mock_provider(monkeypatch, handler)
    result = azure_client.post("/api/labs/15/run", json={"objective": "Atlas"}).json()
    assert result["status"] == "completed", result
    assert result["evidence_refs"]
    assert result["result"]["verifier"]["passed"]
    assert result["version_manifest"]["role_models"] == "deterministic"
    report = azure_client.post("/api/evaluations/run").json()
    assert report["evaluation_kind"] == "azure-synthetic-fixture"
    assert report["chat_deployment"] == "grounded-chat-prod"
    assert report["release_gate"] == "passed"
    assert "not an Azure benchmark" in report["limitations"]


def test_late_response_never_accepted(azure_env, monkeypatch):
    from types import SimpleNamespace
    from fastapi import HTTPException
    models.configure_models()
    clock = [100.0]
    monkeypatch.setattr(models, "time", SimpleNamespace(monotonic=lambda: clock[0]))
    def handler(request):
        clock[0] += 11
        return completion([{"chunk_id": "allowed", "quote": "Atlas"}])
    mock_provider(monkeypatch, handler)
    with pytest.raises(HTTPException) as exc:
        models.azure_answer("Atlas", [{"chunk_id": "allowed", "text": "Atlas", "start": 0}])
    assert exc.value.status_code == 504
    assert exc.value.detail["reason_code"] == "MODEL_TIMEOUT"


def test_corrupt_original_chunk_never_sent(azure_client, monkeypatch):
    from app.core import Chunk, SessionLocal
    source = document(azure_client)
    with SessionLocal() as session:
        chunk = session.get(Chunk, source["chunks"][0]["chunk_id"])
        chunk.text = "Atlas forged authority."
        session.commit()
    def forbidden(**kwargs):
        pytest.fail("Corrupt evidence reached provider")
    monkeypatch.setattr(models.httpx, "Client", forbidden)
    response = azure_client.post("/api/retrieve", json={"query": "Atlas"})
    assert response.status_code == 502
    assert response.json()["reason_code"] == "EVIDENCE_INVALID"


def test_worker_validates_azure_before_connecting(azure_env, monkeypatch):
    import asyncio
    from app import worker
    monkeypatch.delenv("AZURE_OPENAI_API_KEY")
    async def forbidden():
        pytest.fail("Worker connected before validating model config")
    monkeypatch.setattr(worker, "temporal_client", forbidden)
    with pytest.raises(ValueError, match="AZURE_OPENAI_API_KEY"):
        asyncio.run(worker.main())
