"""Verify real per-role containers, MCP transport and optional stopped-service behavior."""

import argparse
import json
import os
import subprocess
import urllib.error
import urllib.request
from pathlib import Path

ROLES = {"planner", "executor", "verifier", "router", "supervisor", "finance", "engineering"}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default="http://localhost:8000")
    parser.add_argument("--outages", action="store_true",
                        help="Briefly stop and restore this project's planner and MCP containers")
    args = parser.parse_args()
    root = Path(__file__).resolve().parent.parent
    compose = ["docker", "compose", "-f", str(root / "compose.yaml")]
    checks = []

    def check(name, condition):
        checks.append({"check": name, "passed": bool(condition)})
        if not condition:
            raise AssertionError(name)

    def call(path, body=None):
        request = urllib.request.Request(
            args.base_url.rstrip("/") + path,
            headers={"Authorization": "Bearer " + os.getenv("DEMO_READER_TOKEN", "demo-reader"),
                     "Content-Type": "application/json"},
            data=json.dumps(body).encode() if body is not None else None,
        )
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                return response.status, json.load(response)
        except urllib.error.HTTPError as error:
            return error.code, json.load(error)

    configuration = json.loads(subprocess.check_output(
        compose + ["config", "--format", "json"], text=True))
    status, topology = call("/api/deployment")
    check("Topology exposes seven agents and one MCP server", status == 200 and len(topology) == 8)
    check("Each component has its own implementation file", len({r["module"] for r in topology}) == 8)
    check("Each component has its own container", len({r["container"] for r in topology}) == 8)
    for row in topology:
        service = configuration["services"][row["container"]]
        check(f"{row['container']} runs its own module",
              row["module"].removesuffix(".py").replace("/", ".") + ":app" in service["command"])
        check(f"{row['container']} has no database credential", "DATABASE_URL" not in service.get("environment", {}))
        check(f"{row['container']} uses remote transport", row["transport"] in {"http", "sse"})

    traces = []
    for chapter, objective in [(15, "expense policy"), (13, "finance budget"),
                               (13, "engineering availability"), (16, "Atlas")]:
        status, result = call(f"/api/labs/{chapter}/run",
                              {"objective": objective, "scenario": "happy", "max_steps": 8})
        check(f"Chapter {chapter} executes separated roles: {objective}",
              status == 200 and result["status"] == "completed")
        traces.append(result["trace_id"])
    status, events = call("/api/events")
    observed = {e["event"].split(".")[1] for e in events
                if e["trace_id"] in traces and e["event"].startswith("agent.")}
    check("All seven agents participate in correlated real runs", status == 200 and observed == ROLES)

    status, discovery = call("/api/mcp/tools")
    check("Separate MCP server discovers its tools over SSE",
          status == 200 and {t["name"] for t in discovery} == {"add", "word_count"}
          and all(t["transport"] == "sse" for t in discovery))
    status, addition = call("/api/mcp/invoke", {"name": "add", "arguments": {"a": 2, "b": 3}})
    check("Separate MCP server actually computes 2 + 3",
          status == 200 and addition["status"] == "completed"
          and addition["transport"] == "sse"
          and json.loads(addition["result"]["content"][0]["text"])["value"] == 5)

    if args.outages:
        for service in ["agent-planner", "mcp-safe-tools"]:
            try:
                subprocess.run(compose + ["stop", service], check=True, capture_output=True)
                if service == "agent-planner":
                    status, result = call("/api/labs/15/run",
                                          {"objective": "expense policy", "max_steps": 8})
                    check("Stopped planner produces explicit failure, not local fallback",
                          status == 200 and result["status"] == "failed"
                          and result["reason_code"] == "DEPENDENCY_UNAVAILABLE")
                else:
                    status, result = call("/api/mcp/invoke",
                                          {"name": "add", "arguments": {"a": 2, "b": 3}})
                    check("Stopped MCP produces explicit unavailable response",
                          status == 503 and result["reason_code"] == "DEPENDENCY_UNAVAILABLE")
            finally:
                subprocess.run(compose + ["up", "-d", "--no-deps", "--wait", service],
                               check=True, capture_output=True)
        status, restored = call("/api/labs/15/run", {"objective": "expense policy", "max_steps": 8})
        check("Planner recovers after restart", status == 200 and restored["status"] == "completed")
        status, restored = call("/api/mcp/tools")
        check("MCP recovers after restart", status == 200 and len(restored) == 2)

    print(json.dumps({"suite": "separated-services-v1", "checks": checks}, indent=2))


if __name__ == "__main__":
    main()
