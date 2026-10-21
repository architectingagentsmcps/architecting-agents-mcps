import hashlib
import json
import threading
import time
import unittest
from contextlib import contextmanager
from copy import deepcopy
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from unittest.mock import MagicMock, patch

import load_probe

CONTENT = "Synthetic recovery expense policy has expense_limit=500. Receipts are required."
FIXTURE = {
    "run_id": "a" * 32, "public_document_ids": ["1" * 32, "2" * 32],
    "latest_document_id": "2" * 32, "source_id": f"recovery-policy-{'a' * 32}",
    "latest_content": CONTENT,
    "content_digest": hashlib.sha256(json.dumps(CONTENT).encode()).hexdigest(),
}
ANSWER = {"status": "completed", "reason_code": None, "answer": CONTENT, "citations": [{
    "document_id": FIXTURE["latest_document_id"], "version": 2, "source_id": FIXTURE["source_id"],
    "content_digest": FIXTURE["content_digest"], "start": 0, "end": len(CONTENT), "text": CONTENT,
}]}
DOCS = [{"id": "1" * 32, "source_id": FIXTURE["source_id"]},
        {"id": "2" * 32, "source_id": FIXTURE["source_id"],
         "version": 2, "content": CONTENT, "content_digest": FIXTURE["content_digest"]}]


@contextmanager
def server(handler):
    http = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=http.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{http.server_port}"
    finally:
        http.shutdown()
        http.server_close()
        thread.join(timeout=2)


class LoadProbeTests(unittest.TestCase):
    def response(self, base_url, token, path, timeout, body=None):
        if path == "/ready":
            return {"status": "ready"}
        if path == "/api/models":
            return [{"mode": "deterministic"}]
        if path == "/api/documents":
            return deepcopy(DOCS)
        time.sleep(0.003)
        return deepcopy(ANSWER)

    def test_limits_and_non_loopback_targets_fail_before_requests(self):
        cases = [
            ("https://127.0.0.1:8000", 40, 2, 5, None),
            ("http://example.com:8000", 40, 2, 5, None),
            ("http://127.0.0.1", 40, 2, 5, None),
            ("http://127.0.0.1:8000/path", 40, 2, 5, None),
            ("http://user:password@127.0.0.1:8000", 40, 2, 5, None),
            ("http://127.0.0.1:8000", 201, 2, 5, None),
            ("http://127.0.0.1:8000", 2, 3, 5, None),
            ("http://127.0.0.1:8000", 40, 9, 5, None),
            ("http://127.0.0.1:8000", 0, 1, 5, None),
            ("http://127.0.0.1:8000", 40, 2, 11, None),
            ("http://127.0.0.1:8000", 40, 2, float("nan"), None),
            ("http://127.0.0.1:8000", 40, 2, 5, float("inf")),
        ]
        for args in cases:
            with self.subTest(args=args), self.assertRaises(ValueError):
                load_probe.validate_options(*args)

    def test_quantiles_use_actual_nearest_rank_not_interpolation(self):
        self.assertEqual(load_probe.nearest_rank(list(range(1, 21)), 0.95), 19)
        self.assertEqual(load_probe.nearest_rank([1, 4, 2, 3], 0.5), 2)
        with self.assertRaises(ValueError):
            load_probe.nearest_rank([], 0.95)

    def test_sample_counts_bounds_metrics_and_no_credentials(self):
        with patch.object(load_probe, "request_json", side_effect=self.response):
            report = load_probe.measure("http://127.0.0.1:8000", "never-print-me", FIXTURE, 12, 3)
        self.assertEqual(report["successful_requests"], 12)
        self.assertEqual(report["latency_ms"]["samples"], 12)
        self.assertTrue(report["contracts_passed"])
        self.assertLessEqual(report["observed_peak_concurrency"], 3)
        self.assertGreater(report["observed_peak_concurrency"], 1)
        self.assertEqual(report["latency_gate"]["status"], "not-evaluated")
        self.assertNotIn("never-print-me", json.dumps(report))
        self.assertNotIn(CONTENT, json.dumps(report))
        self.assertGreater(report["successful_requests_per_second"], 0)

    def test_wrong_fixture_or_azure_prevents_any_load(self):
        for bad_path in ["/api/documents", "/api/models"]:
            paths = []
            def respond(base, token, path, timeout, body=None):
                paths.append(path)
                if path == bad_path:
                    return [{"mode": "azure"}] if path == "/api/models" else []
                return self.response(base, token, path, timeout, body)
            with self.subTest(path=bad_path), patch.object(load_probe, "request_json", side_effect=respond):
                with self.assertRaises(load_probe.ProbeFailure):
                    load_probe.measure("http://127.0.0.1:8000", "token", FIXTURE, 2, 1)
            self.assertNotIn("/api/retrieve", paths)

    def test_timeouts_and_invalid_answers_remain_failed_samples(self):
        calls = 0
        def respond(base, token, path, timeout, body=None):
            nonlocal calls
            if path != "/api/retrieve":
                return self.response(base, token, path, timeout, body)
            calls += 1
            if calls % 2:
                raise load_probe.ProbeFailure("transport_or_timeout")
            return {"status": "completed", "answer": "ungrounded", "citations": []}
        with patch.object(load_probe, "request_json", side_effect=respond):
            report = load_probe.measure("http://127.0.0.1:8000", "token", FIXTURE, 4, 1)
        self.assertFalse(report["contracts_passed"])
        self.assertEqual(report["errors"], {"answer_contract": 2, "transport_or_timeout": 2})
        self.assertEqual(report["latency_ms"]["samples"], 4)
        self.assertIsNone(report["successful_latency_ms"]["p95"])
        self.assertEqual(report["successful_requests_per_second"], 0)

    def test_threshold_is_explicit_and_failures_are_not_hidden(self):
        with patch.object(load_probe, "request_json", side_effect=self.response):
            report = load_probe.measure("http://127.0.0.1:8000", "token", FIXTURE, 2, 1, max_p95_ms=0.0001)
        self.assertTrue(report["contracts_passed"])
        self.assertEqual(report["latency_gate"]["status"], "failed")

    def test_exact_span_digest_and_version_are_required(self):
        for field, value in [("version", 1), ("text", "invented"), ("end", 9999), ("content_digest", "wrong")]:
            answer = deepcopy(ANSWER)
            answer["citations"][0][field] = value
            with self.subTest(field=field):
                self.assertFalse(load_probe.valid_answer(answer, FIXTURE))
        fixture = {**FIXTURE, "latest_content": "modified"}
        with self.assertRaises(ValueError):
            load_probe.validate_fixture(fixture)

    def test_malformed_fixture_documents_and_response_bodies_fail_explicitly(self):
        with self.assertRaisesRegex(ValueError, "fixture object"):
            load_probe.validate_fixture([])
        def respond(base, token, path, timeout, body=None):
            return [{"id": []}] if path == "/api/documents" else self.response(base, token, path, timeout, body)
        with patch.object(load_probe, "request_json", side_effect=respond), \
             self.assertRaisesRegex(load_probe.ProbeFailure, "fixture_mismatch"):
            load_probe.measure("http://127.0.0.1:8000", "token", FIXTURE, 2, 1)
        for raw, expected in [(b"{invalid", "invalid_json"),
                              (b"x" * (load_probe.MAX_RESPONSE_BYTES + 1), "response_too_large")]:
            response = MagicMock()
            response.status = 200
            response.read.return_value = raw
            response.__enter__.return_value = response
            opener = MagicMock()
            opener.open.return_value = response
            with self.subTest(error=expected), \
                 patch.object(load_probe.urllib.request, "build_opener", return_value=opener), \
                 self.assertRaisesRegex(load_probe.ProbeFailure, expected):
                load_probe.request_json("http://127.0.0.1:8000", "token", "/ready", 1)
            response.read.assert_called_once_with(load_probe.MAX_RESPONSE_BYTES + 1)

    def test_real_http_path_and_redirect_refusal(self):
        seen = []
        class Handler(BaseHTTPRequestHandler):
            def log_message(self, *_):
                pass
            def do_GET(self):
                seen.append(self.path)
                bodies = {"/ready": {"status": "ready"}, "/api/models": [{"mode": "deterministic"}],
                          "/api/documents": DOCS}
                self.send_response(200)
                self.end_headers()
                self.wfile.write(json.dumps(bodies[self.path]).encode())
            def do_POST(self):
                seen.append(self.path)
                self.rfile.read(int(self.headers["Content-Length"]))
                self.send_response(200)
                self.end_headers()
                self.wfile.write(json.dumps(ANSWER).encode())
        with server(Handler) as base:
            report = load_probe.measure(base, "local-test-token", FIXTURE, 4, 2)
        self.assertTrue(report["contracts_passed"])
        self.assertEqual(seen.count("/api/retrieve"), 4)
        destination_requests = []
        class Destination(BaseHTTPRequestHandler):
            def log_message(self, *_):
                pass
            def do_GET(self):
                destination_requests.append(self.path)
                self.send_response(200)
                self.end_headers()
        with server(Destination) as destination:
            class Redirect(BaseHTTPRequestHandler):
                def log_message(self, *_):
                    pass
                def do_GET(self):
                    self.send_response(307)
                    self.send_header("Location", destination)
                    self.end_headers()
            with server(Redirect) as base, self.assertRaisesRegex(load_probe.ProbeFailure, "http_307"):
                load_probe.request_json(base, "must-not-forward", "/ready", 1)
        self.assertEqual(destination_requests, [])


if __name__ == "__main__":
    unittest.main()
