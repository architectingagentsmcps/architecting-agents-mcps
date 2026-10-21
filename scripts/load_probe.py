"""Bounded closed-loop HTTP measurements for a synthetic restored rehearsal only."""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import platform
import re
import statistics
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

MAX_RESPONSE_BYTES = 1_048_576


class ProbeFailure(RuntimeError):
    pass


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def validate_options(base_url, requests, concurrency, timeout, max_p95_ms):
    url = urllib.parse.urlsplit(base_url)
    if (url.scheme != "http" or url.hostname not in {"127.0.0.1", "::1"}
            or url.username or url.password or url.path not in {"", "/"}
            or url.query or url.fragment or url.port is None):
        raise ValueError("An explicit HTTP port on a numeric loopback address is required")
    if type(requests) is not int or not 1 <= requests <= 200:
        raise ValueError("requests must be between 1 and 200")
    if type(concurrency) is not int or not 1 <= concurrency <= min(requests, 8):
        raise ValueError("concurrency must be between 1 and min(requests, 8)")
    if not math.isfinite(timeout) or not 0.1 <= timeout <= 10:
        raise ValueError("timeout must be between 0.1 and 10 seconds")
    if max_p95_ms is not None and (not math.isfinite(max_p95_ms) or max_p95_ms <= 0):
        raise ValueError("p95 threshold must be finite and positive")


def validate_fixture(fixture):
    if not isinstance(fixture, dict):
        raise ValueError("A synthetic recovery fixture object is required")
    run_id = fixture.get("run_id")
    ids = fixture.get("public_document_ids")
    if (not isinstance(run_id, str) or not re.fullmatch(r"[a-f0-9]{32}", run_id)
            or not isinstance(ids, list) or len(ids) != 2
            or any(not isinstance(i, str) or not re.fullmatch(r"[a-f0-9]{32}", i) for i in ids)
            or len(set(ids)) != 2 or fixture.get("latest_document_id") not in ids
            or fixture.get("source_id") != f"recovery-policy-{run_id}"
            or not isinstance(fixture.get("content_digest"), str)
            or not re.fullmatch(r"[a-f0-9]{64}", fixture["content_digest"])
            or not isinstance(fixture.get("latest_content"), str)
            or not 1 <= len(fixture["latest_content"]) <= 480):
        raise ValueError("A valid synthetic recovery fixture manifest is required")
    digest = hashlib.sha256(json.dumps(fixture["latest_content"], sort_keys=True, separators=(",", ":")).encode()).hexdigest()
    if digest != fixture["content_digest"]:
        raise ValueError("Fixture content digest does not match its source")


def request_json(base_url, token, path, timeout, body=None):
    data = json.dumps(body).encode() if body is not None else None
    request = urllib.request.Request(base_url.rstrip("/") + path, data=data, headers={
        "Authorization": f"Bearer {token}", "Content-Type": "application/json",
    })
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())
    try:
        with opener.open(request, timeout=timeout) as response:
            if response.status != 200:
                raise ProbeFailure(f"http_{response.status}")
            raw = response.read(MAX_RESPONSE_BYTES + 1)
    except urllib.error.HTTPError as error:
        code = error.code
        error.close()
        raise ProbeFailure(f"http_{code}") from None
    except (urllib.error.URLError, TimeoutError, OSError):
        raise ProbeFailure("transport_or_timeout") from None
    if len(raw) > MAX_RESPONSE_BYTES:
        raise ProbeFailure("response_too_large")
    try:
        return json.loads(raw)
    except (json.JSONDecodeError, UnicodeDecodeError):
        raise ProbeFailure("invalid_json") from None


def valid_answer(answer, fixture):
    if not isinstance(answer, dict):
        return False
    citations = answer.get("citations")
    return (answer.get("status") == "completed" and answer.get("reason_code") is None
            and isinstance(answer.get("answer"), str) and "expense_limit=500" in answer["answer"]
            and isinstance(citations, list) and bool(citations)
            and all(isinstance(c, dict) and c.get("document_id") == fixture["latest_document_id"]
                    and c.get("version") == 2 and c.get("source_id") == fixture["source_id"]
                    and c.get("content_digest") == fixture["content_digest"]
                    and type(c.get("start")) is int and type(c.get("end")) is int
                    and 0 <= c["start"] < c["end"] <= len(fixture["latest_content"])
                    and c.get("text") == fixture["latest_content"][c["start"]:c["end"]]
                    for c in citations))


def nearest_rank(values, quantile):
    if not values or not 0 < quantile <= 1:
        raise ValueError("A nonempty sample and quantile in (0, 1] are required")
    return sorted(values)[math.ceil(quantile * len(values)) - 1]


def measure(base_url, token, fixture, requests=40, concurrency=2, timeout=5.0, max_p95_ms=None):
    validate_options(base_url, requests, concurrency, timeout, max_p95_ms)
    validate_fixture(fixture)
    if not token or "\n" in token or "\r" in token:
        raise ValueError("A nonempty single-line local token is required")
    ready = request_json(base_url, token, "/ready", timeout)
    models = request_json(base_url, token, "/api/models", timeout)
    docs = request_json(base_url, token, "/api/documents", timeout)
    if (not isinstance(ready, dict) or ready.get("status") != "ready"
            or not isinstance(models, list) or not models
            or not isinstance(models[0], dict) or models[0].get("mode") != "deterministic"):
        raise ProbeFailure("preflight_requires_ready_deterministic_backend")
    if (not isinstance(docs, list)
            or not all(isinstance(d, dict) and isinstance(d.get("id"), str) for d in docs)
            or len(docs) != 2 or {d.get("id") for d in docs} != set(fixture["public_document_ids"])
            or any(d.get("source_id") != fixture["source_id"] for d in docs)):
        raise ProbeFailure("preflight_fixture_mismatch_no_load_sent")
    latest = next(d for d in docs if d["id"] == fixture["latest_document_id"])
    if (latest.get("version") != 2 or latest.get("content_digest") != fixture["content_digest"]
            or latest.get("content") != fixture["latest_content"]):
        raise ProbeFailure("preflight_latest_source_mismatch_no_load_sent")
    lock = threading.Lock()
    active = peak = 0
    def trial(_):
        nonlocal active, peak
        with lock:
            active += 1
            peak = max(peak, active)
        started = time.perf_counter()
        error = None
        try:
            answer = request_json(base_url, token, "/api/retrieve", timeout,
                                  {"query": "synthetic recovery expense policy"})
            if not valid_answer(answer, fixture):
                error = "answer_contract"
        except ProbeFailure as failure:
            error = str(failure)
        finally:
            elapsed_ms = (time.perf_counter() - started) * 1000
            with lock:
                active -= 1
        return {"latency_ms": elapsed_ms, "error": error}
    started = time.perf_counter()
    with ThreadPoolExecutor(max_workers=concurrency) as executor:
        results = list(executor.map(trial, range(requests)))
    duration = time.perf_counter() - started
    latencies = [r["latency_ms"] for r in results]
    successful = [r["latency_ms"] for r in results if r["error"] is None]
    p95 = nearest_rank(latencies, 0.95)
    return {
        "schema_version": 1, "recorded_at": datetime.now(timezone.utc).isoformat(),
        "workload": "synthetic-restored-policy-retrieval-v1", "run_id": fixture["run_id"],
        "scope": "loopback HTTP -> disposable Uvicorn gateway -> synthetic restored PostgreSQL",
        "model_mode": "deterministic", "request_count": requests, "concurrency": concurrency,
        "observed_peak_concurrency": peak, "timeout_seconds": timeout,
        "duration_seconds": duration, "successful_requests": len(successful),
        "errors": dict(sorted(Counter(r["error"] for r in results if r["error"]).items())),
        "contracts_passed": len(successful) == requests,
        "latency_ms": {"samples": len(latencies), "mean": statistics.mean(latencies),
                       "p50": nearest_rank(latencies, 0.50), "p95": p95, "max": max(latencies)},
        "successful_latency_ms": {
            "samples": len(successful), "p95": nearest_rank(successful, 0.95) if successful else None,
        },
        "percentile_method": "nearest-rank: sorted samples[ceil(q * n) - 1]; measured requests include errors",
        "successful_requests_per_second": len(successful) / duration,
        "latency_gate": {"max_p95_ms": max_p95_ms,
                         "status": "not-evaluated" if max_p95_ms is None else "passed" if p95 <= max_p95_ms else "failed"},
        "client": {"python": platform.python_version(), "system": platform.system(), "machine": platform.machine()},
        "limitations": [
            "Small, closed-loop local sample; not a saturation benchmark, production capacity estimate, or SLO certification.",
            "Excludes gateway startup, preflight, proxies, external agents, Temporal, Azure, and paid provider latency.",
            "Latency includes local HTTP/JSON/contract validation; no retries or warm-up requests are hidden.",
            "Any supplied latency threshold is a caller-selected rehearsal gate, not a derived production SLO.",
        ],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", required=True)
    parser.add_argument("--fixture", required=True, type=Path)
    parser.add_argument("--requests", type=int, default=40)
    parser.add_argument("--concurrency", type=int, default=2)
    parser.add_argument("--timeout", type=float, default=5)
    parser.add_argument("--max-p95-ms", type=float)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    try:
        fixture = json.loads(args.fixture.read_text())
        report = measure(args.base_url, os.getenv("WORKBENCH_TOKEN", ""), fixture,
                         args.requests, args.concurrency, args.timeout, args.max_p95_ms)
    except (ValueError, OSError, ProbeFailure) as error:
        parser.error(str(error))
    args.output.write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))
    return 0 if report["contracts_passed"] and report["latency_gate"]["status"] != "failed" else 1


if __name__ == "__main__":
    raise SystemExit(main())
