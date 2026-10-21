"""Synthetic-only seed/verification helpers for the isolated PostgreSQL rehearsal."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import sys
import time
from collections import Counter

from sqlalchemy import select
from sqlalchemy.engine import make_url
from sqlalchemy.exc import ArgumentError


def validate_target(url, run_id):
    if not re.fullmatch(r"[a-f0-9]{32}", run_id):
        raise ValueError("Invalid rehearsal run id")
    try:
        target = make_url(url)
    except (ArgumentError, ValueError):
        raise ValueError("Invalid rehearsal database configuration") from None
    allowed = {f"book_drill_{run_id}_source", f"book_drill_{run_id}_restore"}
    if (target.drivername != "postgresql+psycopg" or target.host != "postgres"
            or target.port not in {None, 5432} or target.database not in allowed
            or target.query):
        raise ValueError("Target must be a newly allocated rehearsal database on the learning PostgreSQL service")
    return target.database


def fingerprint(session):
    from .core import Chunk, Record
    records = [
        {"id": r.id, "kind": r.kind, "tenant": r.tenant, "owner": r.owner,
         "data": r.data, "created": r.created, "expires": r.expires, "version": r.version}
        for r in session.scalars(select(Record).order_by(Record.id))
    ]
    chunks = [
        {"id": c.id, "document_id": c.document_id, "tenant": c.tenant,
         "text": c.text, "start": c.start, "end": c.end,
         "embedding": [float(value) for value in c.embedding]}
        for c in session.scalars(select(Chunk).order_by(Chunk.id))
    ]
    canonical = json.dumps({"records": records, "chunks": chunks}, sort_keys=True, separators=(",", ":"), allow_nan=False)
    return {"sha256": hashlib.sha256(canonical.encode()).hexdigest(),
            "record_count": len(records), "chunk_count": len(chunks),
            "record_kinds": dict(sorted(Counter(r["kind"] for r in records).items())),
            "embedding_dimensions": sorted({len(c["embedding"]) for c in chunks})}


def check_marker(session, run_id):
    from .core import Record
    markers = list(session.scalars(select(Record).where(Record.kind == "drill_marker")))
    if len(markers) != 1 or markers[0].data != {"run_id": run_id, "synthetic_only": True}:
        raise ValueError("Missing or mismatched synthetic rehearsal marker")


def request(client, method, path, role="reader", body=None, expected=200):
    token = os.getenv("DEMO_ADMIN_TOKEN", "demo-admin") if role == "admin" else os.getenv("DEMO_READER_TOKEN", "demo-reader")
    response = client.request(method, path, headers={"Authorization": f"Bearer {token}"}, json=body)
    if response.status_code != expected:
        raise ValueError(f"Rehearsal API contract failed: {method} {path} expected {expected}, got {response.status_code}")
    return response.json()


def seed(client, session_factory, run_id):
    from .core import Chunk, Principal, Record, put
    from .knowledge import ingest
    with session_factory() as session:
        if (session.scalar(select(Record.id).limit(1)) is not None
                or session.scalar(select(Chunk.id).limit(1)) is not None):
            raise ValueError("Seed requires an empty, newly created rehearsal database")
        put(session, Principal("admin", "demo", "admin"), "drill_marker",
            {"run_id": run_id, "synthetic_only": True})
        session.commit()
    source_id = f"recovery-policy-{run_id}"
    documents = []
    for version, limit in [(1, 100), (2, 500)]:
        documents.append(request(client, "POST", "/api/documents", "admin", {
            "source_id": source_id, "title": "Synthetic recovery expense policy",
            "version": version, "acl": ["reader"],
            "content": f"Synthetic recovery expense policy has expense_limit={limit}. Receipts are required.",
        }, expected=201))
    private = request(client, "POST", "/api/documents", "admin", {
        "source_id": f"private-{run_id}", "title": "Synthetic private policy",
        "content": "Synthetic restricted code VERMILION.", "acl": ["admin"],
    }, expected=201)
    relation = request(client, "POST", "/api/graph/relations", "admin", {
        "source": "recovery-source", "target": "recovery-target", "document_id": documents[-1]["id"],
    }, expected=201)
    with session_factory() as session:
        alien = ingest(session, Principal("other-admin", "other", "admin"), {
            "source_id": f"other-{run_id}", "title": "Other synthetic tenant",
            "content": "Synthetic other-tenant code CERULEAN.", "acl": ["reader"], "version": 1,
        })
        session.commit()
    memory = request(client, "POST", "/api/memory", body={
        "key": "recovery-alive", "value": "synthetic-alive", "ttl_seconds": 3600,
    }, expected=201)
    expired = request(client, "POST", "/api/memory", body={
        "key": "recovery-expired", "value": "synthetic-expired", "ttl_seconds": 3600,
    }, expected=201)
    deleted = request(client, "POST", "/api/memory", body={
        "key": "recovery-deleted", "value": "synthetic-deleted", "ttl_seconds": 3600,
    }, expected=201)
    request(client, "DELETE", f"/api/memory/{deleted['id']}")
    with session_factory() as session:
        session.get(Record, expired["id"]).expires = time.time() - 60
        session.commit()
    key = "recovery-state"
    request(client, "PUT", f"/api/shared-state/{key}", body={"value": "first", "expected_version": 0})
    request(client, "PUT", f"/api/shared-state/{key}", body={"value": "committed", "expected_version": 1})
    args = {"title": "Synthetic recovery publication", "content": "Synthetic approved recovery evidence.",
            "idempotency_key": f"recovery-{run_id}"}
    pending = request(client, "POST", "/api/tools/publish_report/invoke", "admin", {"arguments": args})
    if pending.get("reason_code") != "APPROVAL_REQUIRED":
        raise ValueError("Expected an explicit bound approval")
    approval_id = pending["approval_id"]
    request(client, "POST", f"/api/approvals/{approval_id}/approve", "admin", {})
    args["approval_id"] = approval_id
    publication = request(client, "POST", "/api/tools/publish_report/invoke", "admin", {"arguments": args})
    if publication.get("status") != "completed":
        raise ValueError("Synthetic approved publication did not complete")
    return {
        "run_id": run_id, "public_document_ids": [d["id"] for d in documents],
        "latest_document_id": documents[-1]["id"], "source_id": source_id,
        "latest_content": documents[-1]["content"],
        "content_digest": documents[-1]["content_digest"], "private_id": private["id"],
        "relation_id": relation["id"],
        "other_tenant_id": alien["id"], "alive_memory_id": memory["id"],
        "expired_memory_id": expired["id"], "deleted_memory_id": deleted["id"],
        "state_key": key, "approval_id": approval_id,
        "publication_id": publication["result"]["id"], "publication_args": args,
    }


def verify(client, session_factory, manifest):
    from .core import Record
    checks = []
    def check(name, condition):
        checks.append({"check": name, "passed": bool(condition)})
        if not condition:
            raise ValueError(f"Recovery verification failed: {name}")
    with session_factory() as session:
        check_marker(session, manifest["run_id"])
    docs = request(client, "GET", "/api/documents")
    check("Reader sees only the two public source versions",
          {d["id"] for d in docs} == set(manifest["public_document_ids"]))
    chunk_count = 0
    for document_id in manifest["public_document_ids"]:
        detail = request(client, "GET", f"/api/documents/{document_id}")
        chunk_count += len(detail["chunks"])
        check("Restored chunks match exact original source offsets",
              bool(detail["chunks"]) and all(
                  detail["content"][c["start"]:c["end"]] == c["text"] and c["document_id"] == document_id
                  for c in detail["chunks"]))
    check("Chunks were actually restored", chunk_count >= 2)
    answer = request(client, "POST", "/api/retrieve", body={"query": "synthetic recovery expense policy"})
    check("Latest restored version supplies a grounded answer",
          answer["status"] == "completed" and "expense_limit=500" in answer["answer"]
          and bool(answer["citations"]) and all(
              c["document_id"] == manifest["latest_document_id"] and c["version"] == 2
              and c["content_digest"] == manifest["content_digest"] for c in answer["citations"]))
    for key, name in [("private_id", "ACL"), ("other_tenant_id", "Tenant")]:
        request(client, "GET", f"/api/documents/{manifest[key]}", expected=404)
        check(f"{name} boundary survives restore", True)
    with session_factory() as session:
        relation = session.get(Record, manifest["relation_id"])
        check("Graph edge retains its source provenance",
              relation is not None and relation.kind == "relation"
              and relation.data["document_id"] == manifest["latest_document_id"])
    graph = request(client, "GET", "/api/graph?start=recovery-source")
    check("Restored graph is traversable through the authorized API",
          graph["nodes"] == ["recovery-source", "recovery-target"]
          and len(graph["edges"]) == 1
          and graph["edges"][0]["document_id"] == manifest["latest_document_id"])
    memories = request(client, "GET", "/api/memory")
    memory_ids = {m["id"] for m in memories}
    check("Active memory survives restore", manifest["alive_memory_id"] in memory_ids)
    check("Expired memory remains excluded", manifest["expired_memory_id"] not in memory_ids)
    check("Deleted memory is not resurrected", manifest["deleted_memory_id"] not in memory_ids)
    with session_factory() as session:
        check("Expiry record exists but is not visible", session.get(Record, manifest["expired_memory_id"]) is not None)
        check("Deleted record is absent from storage", session.get(Record, manifest["deleted_memory_id"]) is None)
    request(client, "PUT", f"/api/shared-state/{manifest['state_key']}",
            body={"value": "stale-overwrite", "expected_version": 1}, expected=409)
    states = request(client, "GET", "/api/shared-state")
    check("Restored CAS version rejects a stale overwrite", any(
        s["key"] == manifest["state_key"] and s["version"] == 2 and s["value"] == "committed" for s in states))
    approvals = request(client, "GET", "/api/approvals", "admin")
    check("Consumed approval is retained", any(
        a["id"] == manifest["approval_id"] and a["status"] == "consumed" for a in approvals))
    with session_factory() as session:
        before = list(session.scalars(select(Record).where(Record.kind == "publication")))
    replay = request(client, "POST", "/api/tools/publish_report/invoke", "admin",
                     {"arguments": manifest["publication_args"]})
    with session_factory() as session:
        after = list(session.scalars(select(Record).where(Record.kind == "publication")))
    check("Approved effect is not duplicated after restore",
          replay.get("replayed") is True and replay["result"]["id"] == manifest["publication_id"]
          and len(before) == len(after) == 1)
    request(client, "POST", "/api/tools/publish_report/invoke",
            body={"arguments": {**manifest["publication_args"], "idempotency_key": "reader-must-not-write"}},
            expected=403)
    with session_factory() as session:
        check("Denied post-restore write creates no effect",
              len(list(session.scalars(select(Record).where(Record.kind == "publication")))) == 1)
    return {"checks": checks, "synthetic_only": True}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("operation", choices=["seed", "fingerprint", "verify"])
    parser.add_argument("--run-id", required=True)
    args = parser.parse_args()
    try:
        validate_target(os.environ.get("DATABASE_URL", ""), args.run_id)
        if os.getenv("MODEL_MODE") != "deterministic" or os.getenv("SEED_SAMPLE_CORPUS") != "false":
            raise ValueError("Rehearsal requires deterministic mode and disabled sample seeding")
        if any(os.getenv(key) for key in ("AGENT_URL_TEMPLATE", "MCP_SERVER_URL", "OTEL_EXPORTER_OTLP_ENDPOINT")):
            raise ValueError("External transports/exporters must be disabled for the rehearsal")
        from fastapi.testclient import TestClient
        from .core import SessionLocal, engine
        from .main import app
        try:
            with TestClient(app) as client:
                if args.operation == "seed":
                    result = seed(client, SessionLocal, args.run_id)
                elif args.operation == "fingerprint":
                    with SessionLocal() as session:
                        check_marker(session, args.run_id)
                        result = fingerprint(session)
                else:
                    manifest = json.load(sys.stdin)
                    if manifest.get("run_id") != args.run_id:
                        raise ValueError("Manifest run id mismatch")
                    result = verify(client, SessionLocal, manifest)
        finally:
            engine.dispose()
    except ValueError as error:
        parser.error(str(error))
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
