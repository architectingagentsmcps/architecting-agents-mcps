"""Black-box source, authorization, provenance and state acceptance checks."""

import argparse
import json
import os
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default="http://localhost:8000")
    args = parser.parse_args()
    base = args.base_url.rstrip("/")
    reader = os.environ.get("DEMO_READER_TOKEN", "demo-reader")
    admin = os.environ.get("DEMO_ADMIN_TOKEN", "demo-admin")
    checks: list[dict[str, object]] = []

    def request(method: str, path: str, token: str, body: dict | None = None):
        req = urllib.request.Request(
            base + path,
            method=method,
            headers={
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json",
            },
            data=json.dumps(body).encode() if body is not None else None,
        )
        try:
            with urllib.request.urlopen(req, timeout=30) as response:
                raw = response.read()
                return response.status, json.loads(raw) if raw else None
        except urllib.error.HTTPError as error:
            return error.code, json.load(error)

    def check(name: str, condition: bool) -> None:
        checks.append({"check": name, "passed": bool(condition)})
        if not condition:
            raise AssertionError(name)

    suffix = uuid4().hex[:12]
    source = {
        "source_id": f"acceptance-{suffix}",
        "title": f"Synthetic lighthouse review {suffix}",
        "content": (
            f"The synthetic lighthouse project {suffix} requires exactly three "
            "reviewers before release. Its review code word is CERULEAN."
        ),
        "version": 1,
        "acl": ["reader"],
        "timestamp": datetime.now(timezone.utc).timestamp(),
    }
    status, _ = request("POST", "/api/documents", reader, source)
    check("Reader cannot ingest a protected source", status in (401, 403))
    status, rows = request("GET", "/api/documents", admin)
    check(
        "Denied ingestion has no document effect",
        status == 200 and not any(row["source_id"] == source["source_id"] for row in rows),
    )
    status, document = request("POST", "/api/documents", admin, source)
    check("Administrator ingests a versioned source", status in (200, 201))
    document_id = document["id"]
    try:
        status, _ = request("POST", "/api/documents", admin, source)
        check("Duplicate source version is explicit conflict", status == 409)
        status, detail = request("GET", f"/api/documents/{document_id}", reader)
        check("Visible source has persisted chunks", status == 200 and bool(detail["chunks"]))
        for chunk in detail["chunks"]:
            check(
                f"Chunk {chunk['chunk_id']} belongs to the source",
                chunk.get("document_id", document_id) == document_id,
            )

        status, retrieval = request(
            "POST", "/api/retrieve", reader,
            {"query": f"lighthouse project {suffix} reviewers code word CERULEAN", "top_k": 5},
        )
        check(
            "Retrieval exposes actual source citations",
            status == 200
            and retrieval["status"] == "completed"
            and any(c["source_id"] == source["source_id"] for c in retrieval["citations"]),
        )
        for citation in retrieval["citations"]:
            if citation["source_id"] == source["source_id"]:
                check(
                    "Cited quote exists verbatim in the ingested source",
                    bool(citation["text"])
                    and citation["text"] == source["content"][citation["start"]:citation["end"]],
                )

        status, _ = request("DELETE", f"/api/documents/{document_id}", reader)
        check("Reader cannot delete a protected source", status in (401, 403))
        status, _ = request("GET", f"/api/documents/{document_id}", admin)
        check("Denied deletion preserves the source", status == 200)
    finally:
        status, _ = request("DELETE", f"/api/documents/{document_id}", admin)
        check("Administrator cleans up the temporary source", status in (200, 204))
    status, _ = request("GET", f"/api/documents/{document_id}", reader)
    check("Deleted source is not retrievable by identifier", status == 404)

    private_source = {
        **source,
        "source_id": f"private-{suffix}",
        "acl": ["admin"],
        "content": "The synthetic ultraviolet lighthouse uses private code VERMILION.",
    }
    status, private = request("POST", "/api/documents", admin, private_source)
    check("Administrator creates a private source", status in (200, 201))
    try:
        status, _ = request("GET", f"/api/documents/{private['id']}", reader)
        check("ACL hides private source identifier", status == 404)
        status, visible = request("GET", "/api/documents", reader)
        check("ACL hides private source from listing", status == 200 and all(d["id"] != private["id"] for d in visible))
        status, hidden = request(
            "POST", "/api/retrieve", reader,
            {"query": "ultraviolet lighthouse private code VERMILION", "top_k": 5},
        )
        check(
            "ACL hides private content before ranking and citation",
            status == 200
            and private_source["source_id"] not in json.dumps(hidden)
            and "VERMILION" not in json.dumps(hidden),
        )
    finally:
        status, _ = request("DELETE", f"/api/documents/{private['id']}", admin)
        check("Administrator cleans up the private source", status in (200, 204))

    status, _ = request(
        "POST", "/api/labs/2/run", reader,
        {"objective": "", "scenario": "happy", "max_steps": -1},
    )
    check("Malformed runtime inputs are rejected", status == 422)
    key = f"acceptance-{suffix}"
    status, first = request(
        "PUT", f"/api/shared-state/{key}", admin,
        {"value": "first", "expected_version": 0},
    )
    check("Shared state can be created with version zero", status in (200, 201))
    status, _ = request(
        "PUT", f"/api/shared-state/{key}", admin,
        {"value": "stale overwrite", "expected_version": 0},
    )
    check("Stale shared-state version cannot overwrite", status == 409)
    status, current = request("GET", "/api/shared-state", admin)
    check(
        "Conflict preserves committed shared-state value",
        status == 200 and any(
            row["key"] == key
            and row["value"] == "first"
            and row["version"] == first["version"]
            for row in current
        ),
    )
    with ThreadPoolExecutor(max_workers=2) as pool:
        concurrent = list(pool.map(
            lambda value: request(
                "PUT", f"/api/shared-state/{key}", admin,
                {"value": value, "expected_version": first["version"]},
            ),
            ["branch-a", "branch-b"],
        ))
    check(
        "Exactly one concurrent compare-and-swap writer commits",
        sorted(status for status, _ in concurrent) == [200, 409],
    )

    status, calculated = request(
        "POST", "/api/tools/calculate/invoke", reader,
        {"arguments": {"operation": "divide", "a": 12, "b": 3}},
    )
    check(
        "Registered calculator computes its actual result",
        status == 200 and calculated["result"]["value"] == 4,
    )
    status, _ = request(
        "POST", "/api/tools/calculate/invoke", reader,
        {"arguments": {"operation": "divide", "a": 12, "b": 0}},
    )
    check("Business-invalid division is explicit rejection", status == 422)
    status, _ = request(
        "POST", "/api/tools/not-registered/invoke", reader, {"arguments": {}},
    )
    check("Unknown tool is not executed", status == 404)

    arguments = {
        "title": f"Synthetic acceptance evidence {suffix}",
        "content": "Only synthetic acceptance evidence.",
        "idempotency_key": f"acceptance-{suffix}",
    }
    status, pending = request(
        "POST", "/api/tools/publish_report/invoke", admin, {"arguments": arguments},
    )
    check(
        "Protected publishing requires approval",
        status == 200 and pending["reason_code"] == "APPROVAL_REQUIRED",
    )
    approval_id = pending["approval_id"]
    status, _ = request("POST", f"/api/approvals/{approval_id}/approve", admin, {})
    check("Authorized principal can approve the fixed action", status == 200)
    approved_arguments = {**arguments, "approval_id": approval_id}
    status, _ = request(
        "POST", "/api/tools/publish_report/invoke", admin,
        {"arguments": {**approved_arguments, "content": "Changed after approval"}},
    )
    check("Approval cannot authorize changed arguments", status == 403)
    status, published = request(
        "POST", "/api/tools/publish_report/invoke", admin,
        {"arguments": approved_arguments},
    )
    check(
        "Unchanged approved action executes",
        status == 200 and published["status"] == "completed",
    )
    status, replay = request(
        "POST", "/api/tools/publish_report/invoke", admin,
        {"arguments": approved_arguments},
    )
    check(
        "Idempotent replay returns the same committed result",
        status == 200
        and replay["status"] == "completed"
        and replay["result"]["id"] == published["result"]["id"],
    )

    status, short = request(
        "POST", "/api/memory", reader,
        {"key": f"expiry-{suffix}", "value": "synthetic TTL", "ttl_seconds": 1},
    )
    check("Scoped memory is created", status in (200, 201))
    status, memories = request("GET", "/api/memory", reader)
    check("Unexpired memory is visible", status == 200 and any(m["id"] == short["id"] for m in memories))
    time.sleep(1.2)
    status, memories = request("GET", "/api/memory", reader)
    check("Expired memory is hidden", status == 200 and all(m["id"] != short["id"] for m in memories))
    status, kept = request(
        "POST", "/api/memory", reader,
        {"key": f"delete-{suffix}", "value": "synthetic deletion", "ttl_seconds": 60},
    )
    check("Second scoped memory is created", status in (200, 201))
    status, _ = request("DELETE", f"/api/memory/{kept['id']}", reader)
    check("Owner deletes memory", status in (200, 204))
    status, memories = request("GET", "/api/memory", reader)
    check("Deleted memory is absent", status == 200 and all(m["id"] != kept["id"] for m in memories))
    print(json.dumps({"suite": "http-acceptance-v1", "checks": checks}, indent=2))


if __name__ == "__main__":
    main()
