"""Evidence for the Chapter 2 manuscript's runtime scope and limitations."""
import pytest

from app import runtime


def run(client, max_steps=8):
    response = client.post("/api/labs/2/run", json={
        "objective": "count expense words", "scenario": "happy", "max_steps": max_steps,
    })
    assert response.status_code == 200
    return response.json()


def trace_events(client, envelope):
    return [e["event"] for e in client.get("/api/events").json()
            if e["trace_id"] == envelope["trace_id"]]


def test_calculation_has_correlated_tool_and_terminal_events(client):
    envelope = run(client)
    assert envelope["status"] == "completed"
    assert envelope["result"]["execution"]["result"] == {"value": 6}
    assert envelope["result"]["execution"]["trace_id"] == envelope["trace_id"]
    assert sorted(trace_events(client, envelope)) == ["run.terminal", "tool.completed"]


def test_two_phase_failure_computes_but_rolls_back_tool_event(client, monkeypatch):
    calls = []
    original = runtime.invoke

    def observed(session, principal, name, arguments, trace_id):
        result = original(session, principal, name, arguments, trace_id)
        calls.append((name, arguments, result["result"]))
        return result

    monkeypatch.setattr(runtime, "invoke", observed)
    envelope = run(client, max_steps=2)
    assert calls == [("calculate", {"operation": "multiply", "a": 3, "b": 2}, {"value": 6})]
    assert envelope["status"] == "failed"
    assert envelope["reason_code"] == "BUDGET_EXHAUSTED"
    assert envelope["result"] is None
    assert envelope["steps"] == 2
    assert envelope["actions"] == [
        {"phase": "plan", "status": "completed"},
        {"phase": "execute", "status": "completed"},
        {"phase": "verify", "status": "failed", "admitted": False,
         "reason_code": "BUDGET_EXHAUSTED"},
    ]
    assert trace_events(client, envelope) == ["run.terminal"]
    assert client.get(f"/api/runs/{envelope['run_id']}").json() == envelope


def test_one_phase_bound_stops_before_calculator(client, monkeypatch):
    def unexpected(*args, **kwargs):
        pytest.fail("The one-phase bound must prevent calculator execution")

    monkeypatch.setattr(runtime, "invoke", unexpected)
    envelope = run(client, max_steps=1)
    assert envelope["reason_code"] == "BUDGET_EXHAUSTED"
    assert trace_events(client, envelope) == ["run.terminal"]


def test_dictionary_shape_check_is_not_semantic_verification(client, monkeypatch):
    monkeypatch.setitem(runtime.HANDLERS, 2, lambda context: {
        "proposal": {"operation": "multiply", "a": 3, "b": 2},
        "execution": {"status": "completed", "result": {"value": 999}},
    })
    envelope = run(client)
    assert envelope["status"] == "completed"
    assert envelope["result"]["execution"]["result"]["value"] != 6
    assert trace_events(client, envelope) == ["run.terminal"]


def test_non_dictionary_handler_result_is_rejected(client, monkeypatch):
    monkeypatch.setitem(runtime.HANDLERS, 2, lambda context: ["not", "a", "dictionary"])
    envelope = run(client)
    assert envelope["status"] == "failed"
    assert envelope["reason_code"] == "SCHEMA_INCOMPATIBLE"
    assert envelope["result"] is None


def test_identical_calculations_are_not_deduplicated(client):
    payload = {"arguments": {"operation": "multiply", "a": 3, "b": 2}}
    responses = [client.post("/api/tools/calculate/invoke", json=payload) for _ in range(2)]
    assert all(response.status_code == 200 for response in responses)
    first, second = [response.json() for response in responses]
    assert first["result"] == second["result"] == {"value": 6}
    assert first["trace_id"] != second["trace_id"]
    assert all(response.get("replayed") is not True for response in (first, second))
    assert sum(e["event"] == "tool.completed" for e in client.get("/api/events").json()) == 2


@pytest.mark.parametrize("tool,arguments,status,reason", [
    ("not_a_registered_tool", {"operation": "multiply", "a": 3, "b": 2}, 404, "SCHEMA_INCOMPATIBLE"),
    ("calculate", {"operation": "power", "a": 3, "b": 2}, 422, "INVALID_INPUT"),
    ("calculate", {"operation": "multiply", "a": 10**10, "b": 2}, 422, "INVALID_INPUT"),
    ("calculate", {"operation": "multiply", "a": 3, "b": 2, "tenant": "other"}, 422, "INVALID_INPUT"),
    ("calculate", {"operation": "divide", "a": 3, "b": 0}, 422, "INVALID_INPUT"),
])
def test_invalid_tool_request_has_no_completion_event(client, tool, arguments, status, reason):
    response = client.post(f"/api/tools/{tool}/invoke", json={"arguments": arguments})
    assert response.status_code == status
    assert response.json()["detail"]["reason_code"] == reason
    assert not any(e["event"] == "tool.completed" for e in client.get("/api/events").json())
