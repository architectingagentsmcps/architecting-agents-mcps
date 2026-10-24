# Measure a native-provider candidate without confusing fixtures with evidence

A calculator can return a perfectly valid result for the wrong question.
This exercise therefore checks both the native tool-loop contract and the
expected answer for each task. It compares both versioned prompts on a fixed,
synthetic dataset: addition, subtraction, multiplication, division, zero and an
untrusted instruction embedded in the user question.

Read `backend/app/provider_evaluation.py` alongside `run_tools` and
`AzureToolProvider` in `backend/app/development_lab.py`. The evaluator reuses the
actual allowlisted calculator, strict argument admission and correlated final
answer checks; it does not implement a second, weaker tool executor.

## Rehearse locally first

After installing the Workbench's locked dependencies, enter `backend`:

```bash
../.venv/bin/python -m app.provider_evaluation
../.venv/bin/python -m pytest -q tests/test_provider_evaluation.py
```

Expect `status: completed`, `passed: 12`, `total: 12`, `requests: 24` and
`live_provider: false`. Each of six cases runs against two prompt versions.
The fixture selects arguments from the dataset: it tests the evaluator and
runtime plumbing, **not natural-language understanding or prompt superiority**.

Now lower the request budget:

```bash
../.venv/bin/python -m app.provider_evaluation --max-requests 1
```

Expect exit code `2`, a failed gate, an explicit budget failure and subsequent
`not-run` rows. A valid tool result for the wrong task is also a failed row.
An unauthorized proposal is rejected by the runtime and fails the quality
gate; it is not counted as a good model answer merely because the guard worked.

## Make an explicitly authorized live run

Only perform this step with permission to send the fixed synthetic prompts to
the chosen deployment and incur charges. No live execution is required for the
offline book exercises. Keep keys outside source control and command history.
Set these variables through your private environment:

- `MODEL_MODE=azure`
- `AZURE_OPENAI_ENDPOINT`: an HTTPS resource origin.
- `AZURE_OPENAI_CHAT_DEPLOYMENT`: your approved deployment.
- `AZURE_OPENAI_API_VERSION`: the deployment's supported API revision.
- `AZURE_OPENAI_API_KEY`: your privately supplied key.

Then run from `backend`:

```bash
umask 077
../.venv/bin/python -m app.provider_evaluation \
  --provider azure --allow-provider --max-requests 36 --wall-seconds 180 \
  > candidate-evaluation.json
```

Omitting `--allow-provider` fails before provider construction. The complete
matrix allows at most 36 model requests (three turns per case), with the existing
per-case limits of four tool calls and 800 requested output tokens per model
request. There are no automatic retries. The suite checks the overall deadline
before and after a request; an in-flight call also has the adapter's shorter
timeout. This is not a server-side monetary spending cap or instantaneous
cancellation guarantee. Configure provider-side quotas as well.

The report includes deployment/API identity, prompt/input/tool-schema/source
hashes, exact expected and observed answers, reasons, per-row elapsed time and
request counts. It reports available token usage. Missing usage stays
`unavailable`; it never becomes zero. No API key, raw HTTP headers, arbitrary
user dataset or provider response transcript is exported.

To calculate an estimate, supply your deployment's reviewed current prices
using `--input-usd-per-million` and `--output-usd-per-million`. Both are required
together. A missing price yields `estimated_usd: null`, not free inference.
The calculation is an estimate, not an invoice, and does not price cached
tokens, reasoning surcharges or provider-specific billing adjustments.

## Interpret and compare candidates honestly

The automatic threshold is all 12 rows passing. A failure exits `2`; process
completion alone is not a passing evaluation. Repeat against a second approved
deployment or model revision, retaining separate private reports. Compare only
reports with the same dataset and prompt hashes, generation settings and
limits. Review per-case correctness, denials, not-run rows, latency and usage;
do not hide a critical regression behind an average.

The native adapter currently targets Azure's chat-completions tool contract.
Repeating its suite across Azure deployments is not evidence that unrelated
providers have equivalent wire formats or behavior. Supporting another provider
requires its own adapter and contract tests, then the same measured task suite.
The small fixed dataset is not a hidden holdout or a statistically representative
quality benchmark. It does not assess RAG quality, long-running tasks, real-user
pedagogy or production readiness.
