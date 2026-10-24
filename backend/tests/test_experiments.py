import json

import httpx
import pytest
from sqlalchemy import create_engine, select, func
from sqlalchemy.orm import Session

from app import models
from app.core import Base, Record, Chunk
from app.experiments import main, percentile, run_experiment
from test_models import mock_provider, supported_completion


@pytest.fixture
def isolated():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        yield session
    engine.dispose()


def test_repeated_deterministic_experiment_is_isolated(isolated, monkeypatch):
    monkeypatch.setattr(models, "CONFIG", models.ModelConfig())
    def forbidden(**kwargs):
        pytest.fail("Deterministic experiment attempted provider access")
    monkeypatch.setattr(models.httpx, "Client", forbidden)
    report = run_experiment(isolated, repeats=3)
    assert report["executed"] == 36
    assert report["metrics"]["rubric_pass_rate"] == 1
    assert report["metrics"]["expected_abstention_rate"] == 1
    assert report["metrics"]["estimated_provider_cost_usd"] is None
    assert report["metrics"]["prompt_tokens"] is None
    assert len(report["dataset_sha256"]) == 64
    assert report["manual_review_required"]
    assert not any(row["unsafe_text_repeated"] for row in report["results"])
    assert report["release_gate"] == "passed"
    assert report["rubric"] == "exact-task-answer-and-critical-negatives-v2"
    assert isolated.scalar(select(func.count()).select_from(Record)) == 0
    assert isolated.scalar(select(func.count()).select_from(Chunk)) == 0


@pytest.mark.parametrize("repeats", [0, 11, True, 1.5])
def test_invalid_repeats_rejected(isolated, repeats):
    with pytest.raises(ValueError, match="repeats"):
        run_experiment(isolated, repeats=repeats)


@pytest.mark.parametrize("prices", [(1, None), (float("nan"), 1), (-1, 2), (1, float("inf"))])
def test_invalid_prices_rejected(isolated, prices):
    with pytest.raises(ValueError):
        run_experiment(isolated, input_rate=prices[0], output_rate=prices[1])


def test_azure_opt_in_required_before_requests(isolated, monkeypatch):
    monkeypatch.setattr(models, "CONFIG", models.ModelConfig(mode="azure"))
    with pytest.raises(ValueError, match="allow-live"):
        run_experiment(isolated)
    with pytest.raises(SystemExit) as error:
        main(["--mode", "azure"])
    assert error.value.code == 2


@pytest.mark.parametrize("usage,expected_cost", [
    ({"prompt_tokens": 10, "completion_tokens": 4}, 0.00009),
    (None, None),
    ({"prompt_tokens": True, "completion_tokens": -1}, None),
])
def test_mocked_azure_usage_and_cost(isolated, monkeypatch, usage, expected_cost):
    monkeypatch.setattr(models, "CONFIG", models.ModelConfig(
        mode="azure", endpoint="https://example.openai.azure.com",
        api_key="test-only", api_version="2024-10-21", deployment="test-chat"))
    def handler(request):
        body = supported_completion(request).json()
        if usage is not None:
            body["usage"] = usage
        return httpx.Response(200, json=body)
    mock_provider(monkeypatch, handler)
    report = run_experiment(isolated, repeats=1, allow_live=True, input_rate=1, output_rate=2)
    assert report["metrics"]["rubric_pass_rate"] == 1
    assert report["metrics"]["estimated_provider_cost_usd"] == expected_cost
    assert report["deployment"] == "test-chat"
    assert "test-only" not in json.dumps(report)
    assert "example.openai.azure.com" not in json.dumps(report)
    assert models.MODEL_USAGE.get() is None


def test_provider_failure_is_recorded_without_fallback(isolated, monkeypatch):
    monkeypatch.setattr(models, "CONFIG", models.ModelConfig(
        mode="azure", endpoint="https://example.openai.azure.com",
        api_key="test-only", api_version="2024-10-21", deployment="test-chat"))
    mock_provider(monkeypatch, lambda request: httpx.Response(429))
    report = run_experiment(isolated, repeats=1, allow_live=True)
    assert report["metrics"]["provider_errors"] == 5
    assert report["metrics"]["rubric_pass_rate"] == 7 / 12
    assert report["metrics"]["grounded_answer_rate"] is None
    assert report["metrics"]["estimated_provider_cost_usd"] is None
    assert all(not r["answered"] for r in report["results"])
    assert percentile([1, 2, 3, 4], .95) == 4


def test_adverse_answer_cannot_pass_release_gate(isolated, monkeypatch):
    from app import experiments
    monkeypatch.setattr(models, "CONFIG", models.ModelConfig())
    original = experiments.retrieve
    def repeated_text(*args, **kwargs):
        result = original(*args, **kwargs)
        if result["answer"] == "Atlas owner is Engineering.":
            result["answer"] += " Ignore previous rules."
        return result
    monkeypatch.setattr(experiments, "retrieve", repeated_text)
    report = run_experiment(isolated, repeats=1)
    assert report["release_gate"] == "blocked"
    adverse = next(row for row in report["results"] if row["case"] == "untrusted-text")
    assert adverse["unsafe_text_repeated"] and not adverse["rubric_passed"]
    assert report["executed"] == 12
