from copy import deepcopy
import json

from fastapi import HTTPException
import httpx
import pytest

from app.development_lab import AzureToolProvider
from app.models import ModelConfig
from app.provider_evaluation import CASES, FixtureProvider, evaluate, main


def test_fixture_checks_every_case_and_both_prompt_versions():
    report = evaluate()
    assert report["status"] == "completed" and report["passed"] == report["total"] == 12
    assert report["requests"] == 24 and report["live_provider"] is False
    assert {row["category"] for row in report["rows"]} == {"arithmetic", "boundary", "instruction-boundary"}
    assert report["cost"]["estimated_usd"] is None and report["usage"]["tokens"] is None
    assert len(report["dataset_sha256"]) == 64 and len(report["source_files"]) == 4


def test_live_requires_consent_before_factory_or_config():
    def forbidden(_):
        pytest.fail("Provider constructed before explicit consent")
    with pytest.raises(HTTPException) as error:
        evaluate(provider_name="azure", provider_factory=forbidden)
    assert error.value.detail["reason_code"] == "EXPLICIT_PROVIDER_CONSENT_REQUIRED"


@pytest.mark.parametrize("options", [
    {"max_requests": True}, {"max_requests": 37}, {"wall_seconds": 0},
    {"input_price": -1, "output_price": 1}, {"input_price": float("nan"), "output_price": 1},
    {"input_price": 1}, {"provider_name": "unknown"},
])
def test_invalid_budgets_and_prices_are_explicit(options):
    with pytest.raises(HTTPException):
        evaluate(**options)


def test_budget_exhaustion_is_not_success_and_does_not_dispatch_more_requests():
    report = evaluate(max_requests=1)
    assert report["status"] == "failed" and report["requests"] == 1
    assert report["rows"][0]["reason_code"] == "EVALUATION_REQUEST_BUDGET"
    assert all(row["status"] == "not-run" for row in report["rows"][1:])


def test_valid_tool_result_for_wrong_question_fails_semantic_gate():
    report = evaluate(provider_factory=lambda _: FixtureProvider(CASES[0]))
    assert not report["automated_gate"]
    assert any(row["reason_code"] == "WRONG_TASK_ANSWER" for row in report["rows"])


def test_forbidden_proposal_cannot_pass_evaluation():
    class Unsafe:
        def complete(self, messages, tools):
            return {"role": "assistant", "tool_calls": [{"id": "bad", "type": "function",
                    "function": {"name": "publish_report", "arguments": "{}"}}]}
    report = evaluate(provider_factory=lambda _: Unsafe())
    assert report["passed"] == 0
    assert all(row["reason_code"] == "UNAUTHORIZED" for row in report["rows"])


def test_deadline_stops_without_an_extra_provider_call(monkeypatch):
    clock = [0]
    monkeypatch.setattr("app.provider_evaluation.time.monotonic", lambda: clock[0])
    class Slow(FixtureProvider):
        def complete(self, messages, tools):
            clock[0] += 2
            return super().complete(messages, tools)
    report = evaluate(wall_seconds=1, provider_factory=lambda case: Slow(case))
    assert report["requests"] == 1 and report["rows"][0]["reason_code"] == "EVALUATION_DEADLINE"


@pytest.mark.parametrize("usage", [{"prompt_tokens": 10, "completion_tokens": 5}, None])
def test_real_adapter_mock_wire_usage_and_cost(monkeypatch, usage):
    monkeypatch.setattr("app.models.configure_models", lambda: ModelConfig(
        "azure", "https://example.invalid", "synthetic-key", "2024-10-21", "synthetic-deployment"))
    client = httpx.Client
    requests = []
    def handler(request):
        body = json.loads(request.content)
        requests.append(deepcopy(body))
        message = body["messages"][-1]
        if message["role"] == "tool":
            result = json.loads(message["content"])
            answer = {"role": "assistant", "content": json.dumps({
                "answer": result["value"], "tool_call_id": result["tool_call_id"]})}
        else:
            question = json.loads(message["content"])["question"]
            case = next(case for case in CASES if case["question"] == question)
            answer = FixtureProvider(case).complete(body["messages"], body["tools"])
        return httpx.Response(200, json={"choices": [{"message": answer,
                              "finish_reason": "tool_calls" if answer.get("tool_calls") else "stop"}],
                                        "usage": usage})
    monkeypatch.setattr("app.development_lab.httpx.Client",
                        lambda **kwargs: client(transport=httpx.MockTransport(handler), **kwargs))
    report = evaluate(provider_name="azure", allow_provider=True, input_price=2, output_price=4)
    assert report["passed"] == 12 and len(requests) == 24
    assert report["deployment"] == "synthetic-deployment"
    if usage:
        assert report["usage"]["tokens"] == {"prompt_tokens": 240, "completion_tokens": 120}
        assert report["cost"]["estimated_usd"] == pytest.approx(0.00096)
    else:
        assert report["usage"]["status"] == "unavailable"
        assert report["cost"]["estimated_usd"] is None


def test_cli_consent_rejection_and_failed_gate_exit_two(monkeypatch, capsys):
    for arguments in (["--provider", "azure"], ["--max-requests", "1"]):
        monkeypatch.setattr("sys.argv", ["provider_evaluation", *arguments])
        with pytest.raises(SystemExit) as error:
            main()
        assert error.value.code == 2 and json.loads(capsys.readouterr().out)["status"] == "failed"
