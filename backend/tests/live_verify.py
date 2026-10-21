"""Explicit live check, never collected by the offline pytest suite.

Run from backend with PYTHONPATH=. DATABASE_URL=postgresql+psycopg://...
TEMPORAL_TASK_QUEUE=backend-integration-check .venv/bin/python tests/live_verify.py
and a worker configured for that queue.
"""
import json
import os
import time
import uuid

if not os.environ.get("DATABASE_URL", "").startswith("postgresql"):
    raise SystemExit("Live check requires an explicit PostgreSQL DATABASE_URL")

tenant = "backend-live-" + uuid.uuid4().hex[:12]
reader_token, admin_token = uuid.uuid4().hex, uuid.uuid4().hex
tokens = json.loads(os.getenv("AUTH_TOKENS_JSON", "{}"))
tokens[reader_token] = {"id": "live-reader", "tenant": tenant, "role": "reader"}
tokens[admin_token] = {"id": "live-admin", "tenant": tenant, "role": "admin"}
os.environ["AUTH_TOKENS_JSON"] = json.dumps(tokens)

from fastapi.testclient import TestClient
from sqlalchemy import delete, text

from app.core import Chunk, Record, SessionLocal, engine
from app.main import app

try:
    with TestClient(app) as client:
        client.headers["Authorization"] = "Bearer " + reader_token
        for chapter in range(1, 25):
            response = client.post(f"/api/labs/{chapter}/run", json={
                "objective": "expense policy", "scenario": "happy", "max_steps": 8})
            assert response.status_code == 200, (chapter, response.text)
            assert response.json()["status"] == "completed", (chapter, response.text)
            assert isinstance(response.json()["evidence_refs"], list)
        print("PostgreSQL: all 24 happy chapter envelopes PASS")
        for chapter in range(1, 25):
            response = client.post(f"/api/labs/{chapter}/run", json={
                "objective": "expense policy", "scenario": "budget", "max_steps": 8})
            assert response.json()["reason_code"] == "BUDGET_EXHAUSTED", (chapter, response.text)
        print("PostgreSQL: all 24 budget failure envelopes PASS")
        assert client.get("/api/documents").json() == []
        assert client.post("/api/retrieve", json={"query": "Atlas"}).json()["candidates"] == []
        print("Lab/evaluation fixtures excluded from user corpus/retrieval PASS")
        client.headers["Authorization"] = "Bearer " + admin_token
        for n in [3, 5]:
            created = client.post("/api/documents", json={
                "source_id": f"numeric-policy-{n}", "title": "Supported numeric policy",
                "content": f"The 55b6c417 lighthouse policy requires {n} reviewers for release.",
                "version": 1, "acl": ["reader"]})
            assert created.status_code == 201, created.text
        client.headers["Authorization"] = "Bearer " + reader_token
        conflict = client.post("/api/retrieve", json={
            "query": "55b6c417 lighthouse policy reviewers release", "top_k": 5}).json()
        assert conflict["status"] == "partial" and conflict["reason_code"] == "CONFLICT", conflict
        assert conflict["answer"] is None and conflict["conflicts"]
        print("Supported numeric reviewer policy conflict regression PASS")
        mcp = client.post("/api/mcp/invoke", json={"name": "add", "arguments": {"a": 2, "b": 3}})
        assert mcp.json()["status"] == "completed", mcp.text
        print("Actual MCP SDK initialize/discover/invoke/close PASS")
        workflow = client.post("/api/workflows", json={"objective": "expense policy"})
        assert workflow.status_code == 201, workflow.text
        id = workflow.json()["id"]
        for _ in range(60):
            status = client.get("/api/workflows/"+id)
            assert status.status_code == 200, status.text
            if status.json()["status"] in {"completed", "failed"}:
                break
            time.sleep(.3)
        assert status.json()["status"] == "completed", status.text
        envelope = status.json()["result"]
        assert envelope["status"] == "completed", envelope
        assert envelope["evidence_refs"], envelope
        assert envelope["result"]["plan"]["verifier"]["passed"], envelope
        print("Actual Temporal worker capstone canonical evidence-bearing result PASS")
        with engine.connect() as connection:
            vector = connection.scalar(text(
                "SELECT format_type(a.atttypid,a.atttypmod) FROM pg_attribute a "
                "JOIN pg_class c ON c.oid=a.attrelid WHERE c.relname='chunks' AND a.attname='embedding'"))
            assert vector == "vector(64)", vector
        print("Actual PostgreSQL vector(64) storage PASS")
finally:
    with SessionLocal() as session:
        session.execute(delete(Chunk).where(Chunk.tenant == tenant))
        session.execute(delete(Record).where(Record.tenant == tenant))
        session.commit()
