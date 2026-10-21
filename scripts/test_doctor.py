import json
import unittest
import urllib.error
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import doctor


class DoctorTests(unittest.TestCase):
    def run_doctor(self, bodies):
        def respond(request, timeout):
            path = request.full_url.removeprefix("http://localhost:8080")
            value = bodies[path]
            if isinstance(value, Exception):
                raise value
            response = MagicMock()
            response.status = 200
            response.url = request.full_url
            response.read.return_value = value if isinstance(value, bytes) else json.dumps(value).encode()
            response.__enter__.return_value = response
            return response
        opener = SimpleNamespace(open=respond)
        with patch.object(doctor.shutil, "which", return_value="/usr/bin/docker"), \
             patch.object(doctor.subprocess, "run", return_value=SimpleNamespace(returncode=0)), \
             patch.object(doctor.urllib.request, "build_opener", return_value=opener), \
             patch.dict(doctor.os.environ, {"WORKBENCH_TOKEN": "never-include-this-token"}):
            return doctor.inspect("http://localhost:8080", "compose.yaml")

    def bodies(self):
        return {
            "/health": {"status": "ok"}, "/ready": {"status": "ready"},
            "/api/models": [{"mode": "deterministic"}],
            "/api/deployment": [{"transport": "in-process"}] * 7 + [{"transport": "stdio"}],
            "/openapi.json": {"paths": {"/api/models": {}}},
            "/docs/": b"<script>SwaggerUIBundle({})</script>",
        }

    def test_valid_contracts_and_no_token_output(self):
        report = self.run_doctor(self.bodies())
        self.assertTrue(all(row["passed"] for row in report["checks"]))
        self.assertNotIn("never-include-this-token", json.dumps(report))

    def test_http_failures_are_not_success(self):
        bodies = self.bodies()
        bodies["/api/models"] = urllib.error.HTTPError("http://localhost:8080/api/models", 401, "Denied", {}, None)
        report = self.run_doctor(bodies)
        self.assertFalse(next(row["passed"] for row in report["checks"] if row["check"] == "/api/models"))

    def test_html_fallback_and_unexpected_schema_fail(self):
        bodies = self.bodies()
        bodies["/docs/"] = b"<html>React SPA fallback</html>"
        bodies["/ready"] = {"status": "not-ready"}
        bodies["/api/models"] = {"not": "an array"}
        report = self.run_doctor(bodies)
        for path in ["/docs/", "/ready", "/api/models"]:
            self.assertFalse(next(row["passed"] for row in report["checks"] if row["check"] == path))

    def test_redirects_are_rejected(self):
        handler = doctor.NoRedirect()
        self.assertIsNone(handler.redirect_request(None, None, 307, "", {}, "http://different-origin/"))


if __name__ == "__main__":
    unittest.main()
