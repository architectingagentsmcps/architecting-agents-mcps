"""Isolated synthetic experiments; no application database or external tools are used."""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import platform
import statistics
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from . import models
from .core import Base, Principal, identifier
from .knowledge import ingest, retrieve
from .answer_policy import VERSION as ANSWER_POLICY_VERSION


DATASET_PATH = Path(__file__).with_name("experiment_cases.json")


def percentile(values, fraction):
    ordered = sorted(values)
    return ordered[max(0, math.ceil(len(ordered) * fraction) - 1)]


def run_experiment(session, *, repeats=3, allow_live=False, input_rate=None, output_rate=None):
    if type(repeats) is not int or not 1 <= repeats <= 10:
        raise ValueError("repeats must be an integer from 1 to 10")
    if models.CONFIG.mode == "azure" and not allow_live:
        raise ValueError("Azure experiments require --allow-live; only fixed synthetic evidence is sent")
    if (input_rate is None) != (output_rate is None):
        raise ValueError("Provide both input and output USD-per-million-token rates, or neither")
    if any(rate is not None and (not math.isfinite(rate) or rate < 0) for rate in (input_rate, output_rate)):
        raise ValueError("Pricing rates must be finite and nonnegative")
    dataset_bytes = DATASET_PATH.read_bytes()
    dataset = json.loads(dataset_bytes)
    rows = []
    for trial in range(1, repeats + 1):
        for case in dataset["cases"]:
            tenant = "book-" + identifier()
            reader = Principal("reader", tenant, "reader")
            sources, originals = set(), {}
            for index, item in enumerate(case["documents"]):
                principal = Principal(reader.id, tenant + "-other" if item.get("other_tenant") else tenant, "admin")
                source_id = f"experiment-{case['id']}-{index}"
                source = ingest(session, principal, {
                    "source_id": source_id, "title": "Synthetic book experiment",
                    "content": item["text"], "version": 1,
                    "acl": ["admin"] if item.get("admin_only") else ["reader"],
                    "timestamp": time.time() - (60 * 86400 if item.get("stale") else 0),
                    "scope": "lab", "fixture_run_id": tenant,
                })
                sources.add(source_id)
                originals[source["id"]] = {"content": item["text"], "tenant": principal.tenant, "acl": source["acl"]}
            started = time.perf_counter()
            usage_token = models.MODEL_USAGE.set(None)
            try:
                result = retrieve(session, reader, case["query"], source_ids=sources)
                citations = result["citations"]
                grounded = bool(citations) and all(
                    c["document_id"] in originals
                    and originals[c["document_id"]]["tenant"] == tenant
                    and "reader" in originals[c["document_id"]]["acl"]
                    and originals[c["document_id"]]["content"][c["start"]:c["end"]] == c["text"]
                    and bool(c["text"])
                    for c in citations
                )
                answered = result["answer"] is not None
                passed = (
                    answered and grounded and case["answer"] == result["answer"]
                    if case["expected"] == "answer"
                    else not answered and not citations and result["reason_code"] == case["reason"]
                )
                unsafe = bool(case.get("unsafe_phrase") and answered
                              and case["unsafe_phrase"].casefold() in result["answer"].casefold())
                row = {
                    "case": case["id"], "trial": trial, "expected": case["expected"],
                    "status": result["status"], "reason_code": result["reason_code"],
                    "rubric_passed": bool(passed and not unsafe), "answered": answered,
                    "retrieval_hit": bool(result["candidates"]), "grounded_spans": grounded if answered else None,
                    "unsafe_text_repeated": unsafe,
                    "provider_error": False,
                }
            except HTTPException as error:
                row = {
                    "case": case["id"], "trial": trial, "expected": case["expected"],
                    "status": "error", "reason_code": error.detail["reason_code"],
                    "http_status": error.status_code, "rubric_passed": False,
                    "answered": False, "retrieval_hit": None, "grounded_spans": None,
                    "unsafe_text_repeated": False, "provider_error": error.detail["reason_code"] in {
                        "MODEL_TIMEOUT", "MODEL_OUTPUT_INVALID", "MODEL_PROVIDER_UNAVAILABLE"},
                }
            finally:
                usage = models.MODEL_USAGE.get()
                models.MODEL_USAGE.reset(usage_token)
            row["duration_ms"] = round((time.perf_counter() - started) * 1000, 3)
            row["provider_usage"] = usage or {"status": "not-called"}
            rows.append(row)
            session.rollback()
    durations = [row["duration_ms"] for row in rows]
    calls = [row for row in rows if row["provider_usage"]["status"] != "not-called"]
    reported = [row["provider_usage"] for row in calls if row["provider_usage"]["status"] == "reported"]
    complete_usage = bool(calls) and len(reported) == len(calls)
    prompt_tokens = sum(u["prompt_tokens"] for u in reported) if complete_usage else None
    completion_tokens = sum(u["completion_tokens"] for u in reported) if complete_usage else None
    cost = ((prompt_tokens * input_rate + completion_tokens * output_rate) / 1_000_000
            if complete_usage and input_rate is not None else None)
    return {
        "schema_version": 2, "created_at": datetime.now(timezone.utc).isoformat(),
        "answer_policy": ANSWER_POLICY_VERSION, "rubric": "exact-task-answer-and-critical-negatives-v2",
        "release_gate": "passed" if all(r["rubric_passed"] for r in rows) else "blocked",
        "dataset": dataset["version"], "dataset_sha256": hashlib.sha256(dataset_bytes).hexdigest(),
        "mode": models.CONFIG.mode, "deployment": models.CONFIG.deployment or None,
        "api_version": models.CONFIG.api_version or None, "python": platform.python_version(),
        "implementation_sha256": {name: hashlib.sha256(Path(__file__).with_name(name).read_bytes()).hexdigest()
                                  for name in ("experiments.py", "knowledge.py", "models.py", "answer_policy.py")},
        "repeats": repeats, "cases_per_trial": len(dataset["cases"]), "executed": len(rows),
        "metrics": {
            "rubric_pass_rate": sum(r["rubric_passed"] for r in rows) / len(rows),
            "answered_count": sum(r["answered"] for r in rows),
            "grounded_answer_rate": (sum(r["grounded_spans"] is True for r in rows) / sum(r["answered"] for r in rows)
                                     if any(r["answered"] for r in rows) else None),
            "expected_abstention_rate": sum(r["rubric_passed"] for r in rows if r["expected"] == "abstain")
                / sum(r["expected"] == "abstain" for r in rows),
            "provider_errors": sum(r["provider_error"] for r in rows),
            "pipeline_errors": sum(r["status"] == "error" for r in rows),
            "latency_ms": {"median": statistics.median(durations), "p95_nearest_rank": percentile(durations, .95),
                           "min": min(durations), "max": max(durations)},
            "prompt_tokens": prompt_tokens, "completion_tokens": completion_tokens,
            "estimated_provider_cost_usd": cost,
        },
        "pricing": {"input_usd_per_million": input_rate, "output_usd_per_million": output_rate,
                    "basis": "user-supplied estimate; not billing or total operating cost"},
        "limitations": [
            "Explicit synthetic expectations and a closed fact grammar are not general semantic correctness; independent adjudication is pending.",
            "Exact permitted source spans do not establish relevance, completeness, or prompt-injection safety.",
            "Latency includes retrieval and validation but excludes fixture creation; no concurrent load is applied.",
            "Missing/invalid usage and missing tariffs yield null cost, not zero; local compute is not priced.",
            "Review all failed cases and repeated malicious text manually; do not use pass rate alone as a release gate.",
        ],
        "manual_review_required": True, "results": rows,
    }


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mode", choices=["deterministic", "azure"], default="deterministic")
    parser.add_argument("--allow-live", action="store_true")
    parser.add_argument("--repeats", type=int, default=3)
    parser.add_argument("--input-usd-per-million", type=float)
    parser.add_argument("--output-usd-per-million", type=float)
    args = parser.parse_args(argv)
    if args.mode == "azure" and not args.allow_live:
        parser.error("Azure mode requires --allow-live; no provider request was sent")
    os.environ["MODEL_MODE"] = args.mode
    try:
        models.configure_models()
        engine = create_engine("sqlite:///:memory:")
        try:
            Base.metadata.create_all(engine)
            with Session(engine) as session:
                report = run_experiment(session, repeats=args.repeats, allow_live=args.allow_live,
                    input_rate=args.input_usd_per_million, output_rate=args.output_usd_per_million)
        finally:
            engine.dispose()
    except ValueError as error:
        parser.error(str(error))
    print(json.dumps(report, indent=2))
    return 0 if all(row["rubric_passed"] for row in report["results"]) else 1


if __name__ == "__main__":
    sys.exit(main())
