# Follow a provider-native tool call

An MCP invocation and a provider-native function-call proposal are different
boundaries. This new opt-in Workbench lab demonstrates the latter without
changing the existing extractive Azure adapter, which still rejects native tool
calls. It also does not give a model the Workbench's publication capability.

## Run without a provider

Install the Workbench dependency lock and enter `backend` as described in the
prompt-development lab. Then run:

```bash
../.venv/bin/python -m app.development_lab tools
../.venv/bin/python -m app.development_lab tools --scenario multiple
```

Expected answers are `13` after one call and `26` after two calls respectively.
These are scripted proposals going through the actual existing calculator and
its event path, not observations of a model choosing tools.

Read `run_tools` in `backend/app/development_lab.py`:

1. Build system/user messages and advertise the existing calculator schema.
2. Obtain an assistant message containing native `tool_calls`.
3. Validate every call's ID, function name and strict argument schema before
   dispatching the batch. Reject unknown fields, booleans posing as numbers,
   duplicate IDs and a batch exceeding the shared call budget.
4. Invoke the existing tool boundary with a server-created lab principal.
5. Append a `role: tool` message correlated by `tool_call_id`.
6. Ask for a final result and independently compare it with the last admitted
   calculation. Stop at the configured model-turn or tool-call budget.

The default limits are three model turns and four total calls. Multiple calls
in one response execute sequentially, not in parallel. Final-result matching
does not prove that the model interpreted an arbitrary natural-language question
correctly; evaluate that separately.

## Exercise the rejection path

```bash
../.venv/bin/python -m app.development_lab tools --scenario malformed
../.venv/bin/python -m app.development_lab tools --scenario denied
```

These intentionally return exit code `2`, with `MODEL_OUTPUT_INVALID` and
`UNAUTHORIZED` respectively. The denied fixture requests `publish_report`, which
is not an admitted tool. There is no automatic approval or deterministic fallback
after a provider error. Tests also exercise result fabrication, unknown call IDs
and budget exhaustion.

## Optional actual Azure calls

Use only approved synthetic data. Configure the four existing Azure settings
privately: `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_KEY`,
`AZURE_OPENAI_API_VERSION`, and `AZURE_OPENAI_CHAT_DEPLOYMENT`. The chosen
deployment/API combination must support tools and JSON-object response mode.
Never put credentials in the command, a screenshot or source.

```bash
MODEL_MODE=azure ../.venv/bin/python -m app.development_lab tools \
  --provider azure --allow-provider
```

This sends only the fixed synthetic calculation and its tool results. It can
incur charges. Consent is required each invocation. The adapter disallows
redirects, inherited proxies and automatic retries, bounds response size and
waiting, and reports unavailable usage honestly. Unsupported provider behavior
fails explicitly rather than switching modes.

Wire-contract tests use a mock HTTP transport; no live-provider result is implied.
The separate authenticated HTTPS MCP rehearsal is also not evidence that this
Azure-native loop was run live.
