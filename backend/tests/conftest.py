import json
import os

os.environ["DATABASE_URL"] = "sqlite:///:memory:"
os.environ["SEED_SAMPLE_CORPUS"] = "false"
os.environ["MODEL_MODE"] = "deterministic"
os.environ["AUTH_TOKENS_JSON"] = json.dumps({
    "other-reader": {"id": "other", "tenant": "other", "role": "reader"},
    "second-reader": {"id": "second", "tenant": "demo", "role": "reader"},
})
os.environ.pop("OTEL_EXPORTER_OTLP_ENDPOINT", None)
os.environ.pop("AGENT_URL_TEMPLATE", None)
os.environ.pop("MCP_SERVER_URL", None)

import pytest
from fastapi.testclient import TestClient

from app.core import Base, engine
from app.main import app


@pytest.fixture
def client():
    Base.metadata.drop_all(engine)
    with TestClient(app) as client:
        client.headers["Authorization"] = "Bearer demo-reader"
        yield client
    Base.metadata.drop_all(engine)


@pytest.fixture
def admin(client):
    client.headers["Authorization"] = "Bearer demo-admin"
    return client


def document(client, **kwargs):
    body = {"source_id": "handbook", "title": "Atlas handbook",
            "content": "Atlas availability target=99.9. Atlas owned by Engineering.",
            "version": 1, "acl": ["reader"], **kwargs}
    previous = client.headers["Authorization"]
    client.headers["Authorization"] = "Bearer demo-admin"
    response = client.post("/api/documents", json=body)
    client.headers["Authorization"] = previous
    assert response.status_code == 201, response.text
    return response.json()
