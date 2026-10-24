# Build, version and test a prompt

A prompt expresses the requested behavior; the application still owns permission,
tool admission and completion. This Workbench development lab runs separately from
the existing extractive HTTP handler. It does not replace that handler's answer policy.

## Run the offline comparison

From the bundled Workbench root, use Python 3.12+ and the existing dependency lock:

```bash
python3.12 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.lock
cd backend
../.venv/bin/python -m app.development_lab prompts
```

On Windows, use the virtual environment's `Scripts/python.exe` instead. The lab
uses its own in-memory SQLite database, not the running Workbench's database.
Initial package installation needs internet; the default lab makes no provider call.

Both `calculator-v1` and `calculator-v2` should complete with answer `13`.
Their prompt hashes differ: v2 adds a worked final-answer example. The proposer is
scripted, so equal outcomes do **not** establish equal prompt quality or an
improvement from few-shot prompting.

## Follow the implementation

Read `backend/app/development_lab.py`: `PROMPTS` is the versioned template
catalog; `prompt_messages` separates fixed system instructions from JSON-encoded
user data. An approved presentation preference enters the user-data object, not
the permission boundary. Arbitrary memory text is not pasted into the system role.

The prompt requests native calculator calls and an exact final JSON object:
`answer` and `tool_call_id`. The program independently validates both. A provider
can ignore instructions, but it cannot register another tool or complete with an
unmatched result. Structured output is a parsing contract, not truth by itself.

## Make and evaluate a change

Keep v1/v2 immutable when comparing observations. Add a new version rather than
silently changing an evaluated template. Run the same questions, model/deployment,
tool schemas, generation settings and budgets for both candidates. Predeclare
correct answers and critical negative cases; retain failed and assisted attempts.
Report unsupported completion, malformed arguments, unauthorized calls, work and
latency separately from answer quality.

The offline suite checks message roles, template identity and adverse output
handling. For real prompt-quality comparison, use an explicitly approved live
provider workload and repeat trials. Do not call a mocked wire test a live
evaluation. Record prompt version/hash, source revision, deployment/API version,
dataset identity and observed usage. Unreported usage is unavailable, not zero.
Do not publish API keys, full sensitive prompts or retrieved private content.

## Verify and explain

From the backend directory:

```bash
../.venv/bin/python -m pytest -q tests/test_development_lab.py
```

Explain why adding “never publish” to a prompt is weaker than the application's
calculator-only allowlist. Write an ADR describing the prompt change, observed
evidence and conditions that would make you revisit it.
