"""Exercise the running HTTP deployment without third-party dependencies."""

import argparse
import json
import os
import urllib.error
import urllib.request


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default="http://localhost:8000")
    args = parser.parse_args()
    token = os.environ.get("DEMO_READER_TOKEN", "demo-reader")
    results: list[dict[str, object]] = []

    def call(path: str, body: dict | None = None, authenticated: bool = True):
        headers = {"Content-Type": "application/json"}
        if authenticated:
            headers["Authorization"] = f"Bearer {token}"
        request = urllib.request.Request(
            args.base_url.rstrip("/") + path,
            data=json.dumps(body).encode() if body is not None else None,
            headers=headers,
        )
        with urllib.request.urlopen(request, timeout=30) as response:
            return json.load(response)

    def check(name: str, condition: bool) -> None:
        results.append({"check": name, "passed": bool(condition)})
        if not condition:
            raise AssertionError(name)

    call("/health", authenticated=False)
    check("HTTP health endpoint responds", True)
    schema = call("/openapi.json", authenticated=False)
    check("OpenAPI publishes API operations", "/api/documents" in schema["paths"])
    try:
        call("/api/documents", authenticated=False)
    except urllib.error.HTTPError as error:
        check("Anonymous corpus access rejected", error.code in (401, 403))
    else:
        check("Anonymous corpus access rejected", False)

    chapters = call("/api/chapters")
    check("24 distinct chapter contracts", {c["id"] for c in chapters} == set(range(1, 25)))
    documents = call("/api/documents")
    check("Corpus listing returns a list", isinstance(documents, list))
    for chapter in chapters:
        response = call(
            f"/api/labs/{chapter['id']}/run",
            {
                "objective": "What is the approved expense reimbursement policy?",
                "scenario": "happy",
                "max_steps": 8,
            },
        )
        check(
            f"Chapter {chapter['id']:02d}: canonical result contract",
            {
                "status", "result", "evidence_refs", "actions",
                "reason_code", "trace_id", "version_manifest", "run_id",
            }.issubset(response)
            and response["status"] in {
                "completed", "partial", "denied", "invalid", "failed",
                "cancelled", "needs_reconciliation",
            }
            and isinstance(response["evidence_refs"], list)
            and isinstance(response["actions"], list),
        )
    response = call("/api/retrieve", {"query": "zyzzyva astronomical banana", "top_k": 5})
    check(
        "Unsupported retrieval does not claim completion",
        response["status"] != "completed" and not response["citations"],
    )
    print(json.dumps({"suite": "deployment-smoke-v1", "checks": results}, indent=2))


if __name__ == "__main__":
    main()
