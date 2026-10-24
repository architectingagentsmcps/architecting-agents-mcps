import json

import httpx
from httpx import Client as HTTPClient
import pytest

from app.azure_cli import main
from app.development_lab import ScriptedProvider
from app.provider_evaluation import CASES, FixtureProvider
from test_models import supported_completion


@pytest.fixture
def configured(monkeypatch):
    for name, value in {
        "MODEL_MODE": "deterministic",
        "AZURE_OPENAI_ENDPOINT": "https://example.invalid",
        "AZURE_OPENAI_API_KEY": "synthetic-test-key",
        "AZURE_OPENAI_API_VERSION": "2024-10-21",
        "AZURE_OPENAI_CHAT_DEPLOYMENT": "synthetic-chat",
    }.items():
        monkeypatch.setenv(name, value)


@pytest.mark.parametrize("lab", ["tools", "evaluate", "experiments"])
def test_default_does_not_access_provider(monkeypatch, capsys, lab):
    monkeypatch.setattr("app.development_lab.httpx.Client", lambda **_: pytest.fail("Provider accessed without flag"))
    monkeypatch.setattr("sys.argv", ["azure_cli", lab, *(["--repeats", "1"] if lab == "experiments" else [])])
    assert main() == 0
    report = json.loads(capsys.readouterr().out)
    if lab != "experiments":
        assert report["provider"] in {"scripted", "fixture"}
    else:
        assert report["mode"] == "deterministic"


@pytest.mark.parametrize("lab", ["tools", "evaluate", "experiments"])
def test_no_mock_routes_real_adapter_with_mocked_wire(configured, monkeypatch, capsys, lab):
    requests = []
    def handler(request):
        requests.append(request)
        if lab == "experiments":
            return supported_completion(request)
        body = json.loads(request.content)
        if lab == "evaluate":
            question = json.loads(body["messages"][1]["content"])["question"]
            provider = FixtureProvider(next(case for case in CASES if case["question"] == question))
        else:
            provider = ScriptedProvider()
        message = provider.complete(body["messages"], body["tools"])
        return httpx.Response(200, json={
            "choices": [{"message": message, "finish_reason": "tool_calls" if message.get("tool_calls") else "stop"}],
            "usage": {"prompt_tokens": 10, "completion_tokens": 5}})
    monkeypatch.setattr("app.development_lab.httpx.Client",
                        lambda **kwargs: HTTPClient(transport=httpx.MockTransport(handler), **kwargs))
    monkeypatch.setattr("sys.argv", ["azure_cli", lab, "--no-mock",
                                    *(["--repeats", "1"] if lab == "experiments" else [])])
    assert main() == 0
    report = json.loads(capsys.readouterr().out)
    assert requests and all(request.url.path == "/openai/deployments/synthetic-chat/chat/completions"
                            for request in requests)
    assert report.get("provider", report.get("mode")) == "azure"


@pytest.mark.parametrize("lab,code", [("tools", 2), ("evaluate", 2), ("experiments", 1)])
def test_provider_failure_does_not_return_fixture_success(configured, monkeypatch, capsys, lab, code):
    monkeypatch.setattr("app.development_lab.httpx.Client",
                        lambda **kwargs: HTTPClient(transport=httpx.MockTransport(
                            lambda _: httpx.Response(503)), **kwargs))
    monkeypatch.setattr("sys.argv", ["azure_cli", lab, "--no-mock",
                                    *(["--repeats", "1"] if lab == "experiments" else [])])
    if lab in {"tools", "experiments"}:
        assert main() == code
    else:
        with pytest.raises(SystemExit) as error:
            main()
        assert error.value.code == code
    report = json.loads(capsys.readouterr().out)
    if lab == "experiments":
        assert report["release_gate"] == "blocked"
    else:
        assert report["status"] == "failed"


@pytest.mark.parametrize("selector", [["--provider", "fixture"], ["--mode=deterministic"]])
def test_conflicting_provider_selectors_rejected_before_dispatch(monkeypatch, capsys, selector):
    monkeypatch.setattr("sys.argv", ["azure_cli", "tools", "--no-mock", *selector])
    with pytest.raises(SystemExit) as error:
        main()
    assert error.value.code == 2
    assert "cannot be combined" in capsys.readouterr().err
