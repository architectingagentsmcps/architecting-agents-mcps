"""Rehearse recovery using only freshly allocated synthetic PostgreSQL databases."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import subprocess
import tempfile
import time
import urllib.parse
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

from load_probe import ProbeFailure, measure, request_json, validate_options

ROOT = Path(__file__).resolve().parents[1]
COMPOSE = ["docker", "compose", "-f", "compose.learning.yaml"]


@contextmanager
def rehearsal_lock(path=ROOT / ".book-recovery.lock"):
    try:
        file = path.open("x")
    except FileExistsError:
        raise ValueError("Another rehearsal may be running; inspect .book-recovery.lock before removing a stale lock") from None
    identity = os.fstat(file.fileno()).st_ino
    try:
        with file:
            file.write(f"{os.getpid()}\n")
        yield
    finally:
        if path.stat().st_ino != identity:
            raise ValueError("Rehearsal lock changed ownership; refusing to remove it")
        path.unlink()


def source_hashes():
    paths = sorted((ROOT / "backend/app").rglob("*.py")) + [
        ROOT / path for path in (
            "backend/Dockerfile", "backend/requirements.txt", "backend/requirements.lock",
            "compose.learning.yaml", "deployment/init.sql",
            "scripts/recovery_drill.py", "scripts/load_probe.py",
        )
    ]
    return {path.relative_to(ROOT).as_posix(): hashlib.sha256(path.read_bytes()).hexdigest() for path in paths}


class CommandFailure(RuntimeError):
    pass


def database_name(run_id, suffix):
    if not re.fullmatch(r"[a-f0-9]{32}", run_id) or suffix not in {"source", "restore"}:
        raise ValueError("Invalid allocated database identifier")
    return f"book_drill_{run_id}_{suffix}"


def database_url(base, name, run_id):
    if name not in {database_name(run_id, "source"), database_name(run_id, "restore")}:
        raise ValueError("Refusing an unallocated database target")
    url = urllib.parse.urlsplit(base)
    if (url.scheme != "postgresql+psycopg" or url.hostname != "postgres"
            or url.port != 5432 or url.path != "/workbench" or url.query or url.fragment):
        raise ValueError("Unexpected learning-stack database configuration")
    return urllib.parse.urlunsplit(url._replace(path=f"/{name}"))


class Rehearsal:
    def __init__(self):
        self.run_id = uuid.uuid4().hex
        self.created_databases = []
        self.container_names = []
        self.started_postgres = False
        self.stage = "preflight"
        self.secrets = set()
        self.environment = os.environ.copy()
        self.report = {
            "schema_version": 1, "run_id": self.run_id,
            "recorded_at": datetime.now(timezone.utc).isoformat(),
            "scope": "new synthetic databases on the separate learning-stack PostgreSQL service",
            "status": "running", "checks": [], "timings_seconds": {},
            "limitations": [
                "Logical PostgreSQL dump/restore of a tiny synthetic dataset, not a backup of workbench.",
                "Not production RTO/RPO, disaster recovery, point-in-time recovery, or schema-migration certification.",
                "Does not exercise real identity, Azure, Temporal history, object storage, or external side effects.",
                "Application behavior probes intentionally create audit/events only after the copy fingerprint comparison.",
            ],
        }

    def safe_error(self, error):
        message = str(error)
        for secret in sorted(self.secrets, key=len, reverse=True):
            if secret:
                message = message.replace(secret, "[redacted]")
        message = re.sub(r"(postgresql\+psycopg://)[^\s@]+@", r"\1[redacted]@", message)
        return message[-1500:]

    def command(self, args, *, input=None, stdout=subprocess.PIPE, stdin=None, env=None, timeout=120):
        try:
            result = subprocess.run(args, cwd=ROOT, env=env, input=input, stdin=stdin,
                                    stdout=stdout, stderr=subprocess.PIPE, timeout=timeout)
        except subprocess.TimeoutExpired:
            raise CommandFailure(f"{self.stage}: command timed out after {timeout}s") from None
        if result.returncode:
            diagnostic = result.stderr.decode(errors="replace")
            raise CommandFailure(f"{self.stage}: command exited {result.returncode}: {self.safe_error(diagnostic)}")
        return result.stdout

    def compose(self, args, **kwargs):
        return self.command(COMPOSE + args, **kwargs)

    def sql(self, sql, database="postgres"):
        return self.compose(["exec", "-T", "postgres", "psql", "-X", "--set=ON_ERROR_STOP=1",
                             "--username=workbench", f"--dbname={database}",
                             "--tuples-only", "--no-align", "--command", sql])

    def check(self, name, passed):
        self.report["checks"].append({"check": name, "passed": bool(passed)})
        if not passed:
            raise ValueError(name)

    def container_options(self, suffix):
        name = f"book-drill-{self.run_id}-{suffix}"
        existing = self.command(["docker", "ps", "-aq", "--filter", f"name=^/{name}$"])
        if existing.strip():
            raise ValueError("Allocated container name already exists; refusing reuse")
        self.container_names.append(name)
        return ["--name", name, "--label", f"book.rehearsal={self.run_id}"]

    def overrides(self, database):
        env = self.environment.copy()
        env.update({
            "DATABASE_URL": database_url(self.base_url, database, self.run_id),
            "MODEL_MODE": "deterministic", "SEED_SAMPLE_CORPUS": "false",
            "AUTH_TOKENS_JSON": "{}", "POLICY_AVAILABLE": "true",
            "AGENT_URL_TEMPLATE": "", "MCP_SERVER_URL": "", "OTEL_EXPORTER_OTLP_ENDPOINT": "",
        })
        names = ["DATABASE_URL", "MODEL_MODE", "SEED_SAMPLE_CORPUS", "AUTH_TOKENS_JSON",
                 "POLICY_AVAILABLE", "AGENT_URL_TEMPLATE", "MCP_SERVER_URL", "OTEL_EXPORTER_OTLP_ENDPOINT"]
        return [part for name in names for part in ["-e", name]], env

    def probe(self, operation, database, manifest=None):
        self.stage = f"{operation}-{database.rsplit('_', 1)[-1]}"
        flags, env = self.overrides(database)
        options = self.container_options(f"probe-{len(self.container_names)}")
        output = self.compose(["run", "--rm", "-T", "--no-deps", *options, *flags,
                               "backend", "python", "-m", "app.recovery_probe",
                               operation, "--run-id", self.run_id], env=env,
                              input=json.dumps(manifest).encode() if manifest is not None else None)
        return json.loads(output)

    def cleanup(self):
        self.stage = "cleanup"
        results = []
        for name in reversed(self.container_names):
            try:
                ids = self.command(["docker", "ps", "-aq", "--filter", f"name=^/{name}$"]).decode().split()
                if ids:
                    if len(ids) != 1 or not re.fullmatch(r"[a-f0-9]{12,64}", ids[0]):
                        raise ValueError("Unexpected allocated-container lookup")
                    label = self.command(["docker", "inspect", "--format",
                                          '{{index .Config.Labels "book.rehearsal"}}', ids[0]]).decode().strip()
                    if label != self.run_id:
                        raise ValueError("Container ownership label mismatch; refusing removal")
                    self.command(["docker", "rm", "--force", ids[0]])
                results.append({"resource": name, "passed": True, "action": "removed" if ids else "already-removed"})
            except (CommandFailure, ValueError, OSError) as error:
                results.append({"resource": name, "passed": False, "error": self.safe_error(error)})
        for name in reversed(self.created_databases):
            try:
                if name not in {database_name(self.run_id, "source"), database_name(self.run_id, "restore")}:
                    raise ValueError("Unallocated cleanup target")
                self.sql(f'DROP DATABASE IF EXISTS "{name}";')
                results.append({"resource": name, "passed": True, "action": "dropped"})
            except (CommandFailure, ValueError, OSError) as error:
                results.append({"resource": name, "passed": False, "error": self.safe_error(error)})
        if self.started_postgres:
            try:
                running = self.compose(["ps", "--status", "running", "--services"]).decode().splitlines()
                if any(service != "postgres" for service in running):
                    action = "left-running-other-learning-services-active"
                else:
                    self.compose(["stop", "postgres"])
                    action = "returned-to-stopped"
                results.append({"resource": "learning-postgres", "passed": True, "action": action})
            except (CommandFailure, OSError) as error:
                results.append({"resource": "learning-postgres", "passed": False, "error": self.safe_error(error)})
        self.report["cleanup"] = {"passed": all(row["passed"] for row in results), "resources": results}

    def run(self, requests=40, concurrency=2, max_p95_ms=None):
        validate_options("http://127.0.0.1:8000", requests, concurrency, 5, max_p95_ms)
        started = time.perf_counter()
        try:
            self.report["source_hashes"] = source_hashes()
            config = json.loads(self.compose(["config", "--format", "json"]))
            backend_env = config["services"]["backend"]["environment"]
            self.base_url = backend_env["DATABASE_URL"]
            self.secrets.update(str(value) for key, value in backend_env.items()
                                if any(word in key for word in ("PASSWORD", "TOKEN", "KEY")))
            self.secrets.add(config["services"]["postgres"]["environment"]["POSTGRES_PASSWORD"])
            source = database_name(self.run_id, "source")
            restored = database_name(self.run_id, "restore")
            database_url(self.base_url, source, self.run_id)
            reader_token, admin_token = backend_env["DEMO_READER_TOKEN"], backend_env["DEMO_ADMIN_TOKEN"]
            if not reader_token or not admin_token or reader_token == admin_token:
                raise ValueError("Distinct nonempty reader/admin tokens are required")
            running = self.compose(["ps", "--status", "running", "--services"]).decode().splitlines()
            self.report["learning_postgres_was_running"] = "postgres" in running
            self.started_postgres = "postgres" not in running
            self.stage = "start-learning-postgres"
            self.compose(["up", "-d", "--wait", "--no-recreate", "postgres"], timeout=180)
            self.stage = "build-isolated-backend"
            self.compose(["build", "backend"], timeout=600)
            self.report["postgres_version"] = self.sql("SHOW server_version;").decode().strip()
            self.stage = "allocate-new-databases"
            for name in (source, restored):
                existing = self.sql(f"SELECT datname FROM pg_database WHERE datname = '{name}';")
                if existing.strip():
                    raise ValueError("Allocated database already exists; refusing reuse or deletion")
            for name in (source, restored):
                self.created_databases.append(name)
                self.sql(f'CREATE DATABASE "{name}" TEMPLATE template0;')
            manifest = self.probe("seed", source)
            before = self.probe("fingerprint", source)
            self.report["source"] = before
            self.check("Source includes real pgvector chunks", before["chunk_count"] == 4 and before["embedding_dimensions"] == [64])
            with tempfile.TemporaryDirectory(prefix=f"book-drill-{self.run_id}-") as directory:
                dump = Path(directory) / "synthetic.dump"
                self.stage = "pg-dump-synthetic-source"
                phase = time.perf_counter()
                with dump.open("wb") as output:
                    self.compose(["exec", "-T", "postgres", "pg_dump", "--username=workbench",
                                  f"--dbname={source}", "--format=custom", "--no-owner", "--no-privileges"], stdout=output)
                self.report["timings_seconds"]["logical_dump"] = time.perf_counter() - phase
                self.report["dump"] = {"bytes": dump.stat().st_size, "sha256": hashlib.sha256(dump.read_bytes()).hexdigest(),
                                       "retained": False, "format": "PostgreSQL custom"}
                self.stage = "pg-restore-new-synthetic-database"
                phase = time.perf_counter()
                with dump.open("rb") as input_file:
                    self.compose(["exec", "-T", "postgres", "pg_restore", "--username=workbench",
                                  f"--dbname={restored}", "--exit-on-error", "--no-owner", "--no-privileges"], stdin=input_file)
                self.report["timings_seconds"]["logical_restore"] = time.perf_counter() - phase
            after = self.probe("fingerprint", restored)
            self.report["restored"] = after
            self.check("All records, chunks, versions, expiry, provenance, and vectors match before behavior probes", before == after)
            verification = self.probe("verify", restored, manifest)
            self.report["checks"].extend(verification["checks"])
            self.check("Restored behavior checks all passed", all(c["passed"] for c in verification["checks"]))
            self.stage = "start-disposable-loopback-gateway"
            flags, env = self.overrides(restored)
            options = self.container_options("gateway")
            output = self.compose(["run", "-d", "-T", "--no-deps", *options,
                                   "--publish", "127.0.0.1::8000", *flags, "backend"], env=env)
            container_id = output.decode().strip()
            if not re.fullmatch(r"[a-f0-9]{64}", container_id):
                raise ValueError("Unexpected disposable gateway identifier")
            port = self.command(["docker", "port", container_id, "8000/tcp"]).decode().strip()
            if not re.fullmatch(r"127\.0\.0\.1:[0-9]+", port):
                raise ValueError("Gateway must have exactly one loopback binding")
            base_url = f"http://{port}"
            deadline = time.monotonic() + 30
            last_error = "not-started"
            while time.monotonic() < deadline:
                try:
                    ready = request_json(base_url, reader_token, "/ready", 1)
                    if isinstance(ready, dict) and ready.get("status") == "ready":
                        break
                    last_error = "unexpected-readiness-contract"
                except ProbeFailure as error:
                    last_error = str(error)
                time.sleep(0.2)
            else:
                raise ProbeFailure(f"Disposable gateway not responsive: {last_error}")
            self.stage = "bounded-http-measurement"
            self.report["load"] = measure(base_url, reader_token, manifest, requests, concurrency, 5, max_p95_ms)
            self.report["backend_image_id"] = self.command(
                ["docker", "inspect", "--format", "{{.Image}}", container_id]).decode().strip()
            self.check("Every HTTP sample satisfies the latest-source answer contract", self.report["load"]["contracts_passed"])
            self.check("Caller-selected latency gate did not fail", self.report["load"]["latency_gate"]["status"] != "failed")
            self.check("Rehearsal source inputs were unchanged during the measurement",
                       self.report["source_hashes"] == source_hashes())
            self.report["status"] = "passed"
        except (CommandFailure, ProbeFailure, ValueError, KeyError, TypeError, OSError) as error:
            self.report["status"] = "failed"
            self.report["error"] = {"stage": self.stage, "message": self.safe_error(error)}
        finally:
            self.cleanup()
            self.report["timings_seconds"]["total_including_cleanup"] = time.perf_counter() - started
            if not self.report["cleanup"]["passed"]:
                self.report["status"] = "failed"
        return self.report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--requests", type=int, default=40)
    parser.add_argument("--concurrency", type=int, default=2)
    parser.add_argument("--max-p95-ms", type=float)
    parser.add_argument("--output", type=Path, default=ROOT / "docs/evidence/book-operations.json")
    args = parser.parse_args()
    try:
        with rehearsal_lock():
            report = Rehearsal().run(args.requests, args.concurrency, args.max_p95_ms)
            args.output.write_text(json.dumps(report, indent=2) + "\n")
    except (ValueError, OSError) as error:
        parser.error(str(error))
    print(json.dumps(report, indent=2))
    return 0 if report["status"] == "passed" else 1


if __name__ == "__main__":
    raise SystemExit(main())
