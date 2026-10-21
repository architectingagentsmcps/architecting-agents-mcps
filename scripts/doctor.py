"""Non-destructive local setup and runtime checks; never dumps environment values."""
import argparse
import json
import os
import shutil
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, request, file, code, message, headers, new_url):
        return None


def inspect(base_url, compose_file):
    checks = []
    def record(name, passed, detail):
        checks.append({"check": name, "passed": bool(passed), "detail": detail})
    docker = shutil.which("docker")
    record("Docker CLI installed", docker, "Required; install Docker Desktop or Docker Engine with Compose v2")
    if docker:
        for name, args in [
            ("Docker Engine responsive", ["info", "--format", "{{.ServerVersion}}"]),
            ("Compose v2 available", ["compose", "version", "--short"]),
            ("Compose definition valid", ["compose", "-f", compose_file, "config", "--quiet"]),
        ]:
            try:
                result = subprocess.run([docker, *args], cwd=ROOT, capture_output=True, text=True, timeout=30)
                record(name, result.returncode == 0, "Command succeeded" if result.returncode == 0 else
                       f"Command exited {result.returncode}; run the named check locally for diagnostics (environment values are not included here)")
            except subprocess.TimeoutExpired:
                record(name, False, "Command exceeded the 30-second deadline")
    for name, path in [
        ("Backend dependency lock", "backend/requirements.lock"),
        ("Frontend dependency lock", "frontend/package-lock.json"),
        ("Chapter learning contracts", "frontend/src/data/bookGuide.json"),
        ("Book release metadata", "frontend/src/data/bookRelease.json"),
    ]:
        record(name, (ROOT / path).is_file(), path)
    token = os.getenv("WORKBENCH_TOKEN", "demo-reader")
    opener = urllib.request.build_opener(NoRedirect)
    for path in ["/health", "/ready", "/api/models", "/api/deployment", "/openapi.json", "/docs/"]:
        request = urllib.request.Request(base_url.rstrip("/") + path, headers={"Authorization": f"Bearer {token}"})
        try:
            with opener.open(request, timeout=15) as response:
                body = response.read(2_000_000)
                same_origin = urllib.parse.urlsplit(response.url).netloc == urllib.parse.urlsplit(base_url).netloc
                valid = response.status == 200 and same_origin
                detail = f"HTTP {response.status}; same-origin={same_origin}"
                if path == "/api/models" and valid:
                    models = json.loads(body)
                    valid = isinstance(models, list) and bool(models) and isinstance(models[0], dict) and models[0].get("mode") in {"deterministic", "azure"}
                    detail += f"; mode={models[0]['mode'] if valid else 'invalid-or-missing'}"
                elif path == "/api/deployment" and valid:
                    entries = json.loads(body)
                    valid = isinstance(entries, list) and len(entries) == 8 and all(
                        isinstance(item, dict) and item.get("transport") in {"http", "sse", "stdio", "in-process"}
                        for item in entries)
                    transports = sorted({item["transport"] for item in entries}) if valid else []
                    detail += "; configured transports=" + (",".join(transports) if valid else "invalid-or-missing") + "; inventory is not a health report"
                elif path == "/openapi.json" and valid:
                    schema = json.loads(body)
                    valid = isinstance(schema, dict) and isinstance(schema.get("paths"), dict) and "/api/models" in schema["paths"]
                elif path == "/docs/" and valid:
                    valid = b"SwaggerUIBundle" in body
                elif path in {"/health", "/ready"} and valid:
                    state = json.loads(body)
                    valid = isinstance(state, dict) and state.get("status") == ("ok" if path == "/health" else "ready")
                record(path, valid, detail)
        except urllib.error.HTTPError as error:
            record(path, False, f"HTTP {error.code}; check authentication/configuration without sharing tokens")
        except (urllib.error.URLError, TimeoutError, OSError):
            record(path, False, "Connection failed or timed out; start the selected stack and check its local logs")
        except (ValueError, KeyError, TypeError):
            record(path, False, "Response failed the expected contract; inspect the local API/schema")
    return {"suite": "book-doctor-v1", "compose_file": compose_file, "checks": checks,
            "limitations": "No writes, provider calls, Temporal workflow execution, port reservation, restore, load, or clean-machine certification"}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default="http://localhost:8080")
    parser.add_argument("--compose-file", default="compose.yaml")
    args = parser.parse_args()
    url = urllib.parse.urlsplit(args.base_url)
    if url.scheme not in {"http", "https"} or not url.netloc or url.username or url.password or url.query or url.fragment:
        parser.error("base-url must be an HTTP(S) origin without credentials/query/fragment")
    if not (ROOT / args.compose_file).is_file():
        parser.error("compose-file does not exist")
    report = inspect(args.base_url, args.compose_file)
    print(json.dumps(report, indent=2))
    return 0 if all(check["passed"] for check in report["checks"]) else 1


if __name__ == "__main__":
    sys.exit(main())
