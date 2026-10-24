# One explicit Azure opt-in across the existing learning paths

`--no-mock` is a **model-provider selector and consent for potentially paid
calls**, not a switch that disables sandboxing or makes synthetic business
effects real. These front doors reuse the original Azure adapters, argument
validation, budget checks and result gates. Their original commands remain
available, and deterministic paths stay deterministic without the flag.

## Workbench commands

After installing the Workbench dependency lock, enter `backend`. Rehearse each
command without `--no-mock` first:

```bash
../.venv/bin/python -m app.azure_cli tools
../.venv/bin/python -m app.azure_cli evaluate
../.venv/bin/python -m app.azure_cli experiments --repeats 1
```

For authorized hosted calls, configure private process environment variables
`AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_CHAT_DEPLOYMENT`,
`AZURE_OPENAI_API_VERSION` and `AZURE_OPENAI_API_KEY`, then run:

```bash
../.venv/bin/python -m app.azure_cli tools --no-mock
../.venv/bin/python -m app.azure_cli evaluate --no-mock --max-requests 36
../.venv/bin/python -m app.azure_cli experiments --no-mock --repeats 1
```

The front door selects `MODEL_MODE=azure` and passes the original consent
arguments to the corresponding runtime. Do not combine `--no-mock` with another
`--provider` or `--mode` selector. Other options are validated by the original
runtime. Tools use native tool calls; experiments use the separate extractive
answer adapter. The existing prompt-only, preference-memory, MCP and recovery
fixtures are not secretly converted into paid inference.

The tools command retains its native Azure happy-scenario restriction.
Evaluation and experiments retain their explicit failed/not-run rows and
nonzero exit codes for failed gates. Missing configuration or provider errors
never produce fixture answers. Existing service configuration via `MODEL_MODE`
is unchanged; a CLI flag is not a Docker Compose option.

## Chapter repositories

Every chapter repository includes an `AZURE.md` guide and the same entry point:

```bash
.venv/bin/python -m pilot.azure_cli --no-mock
```

This uses the chapter's existing `AzureProposer`, configured with
`AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_DEPLOYMENT`, `AZURE_OPENAI_API_KEY` and
its supported API version. Only the observation-driven comparison candidate
uses Azure. Baselines, local tools and the chapter-specific algorithms remain
deterministic. Inspect every result; a comparison process returning zero is
not a promise that every candidate succeeded.

Chapter 7's separate memory command remains
`python -m pilot.memory_context --no-mock`, with the embedding deployment,
revision and dimension configuration described in its advanced-memory guide.
Chapter 22's original evaluation launcher can still use its original
`--provider azure --allow-provider` options; this front door is the uniform
alternative using the same evaluator, not a second implementation.

## Opening lab and verification

The book's optional opening-lab front door is
`python labs/azure_first_agent.py --no-mock`. It reuses the existing Azure
policy and Workbench configuration validation; it requires the documented
Workbench backend Python environment. Omitting the flag preserves the
standard-library offline route. Deterministic forbidden-action injection
cannot be combined with a live flag.

All verification here uses synthetic local inputs and mocked HTTP responses.
Normal runtime code does not install HTTP mocks. No paid inference, model
quality or provider-equivalence measurement is implied. Review the selected
deployment, data permissions, quotas, existing per-path limits and token prices
before running. Never commit keys or infer zero cost from unavailable usage.
