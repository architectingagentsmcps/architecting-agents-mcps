# Repeated model experiments

## What is being compared

The same versioned `book-grounding-v1` dataset is used with deterministic
extraction and an optionally configured Azure chat deployment. Retrieval,
64-dimensional hashed embeddings, authorization, freshness, and citation
validation stay fixed. This isolates the extraction-provider change; it is
not a comparison of semantic embedding models or autonomous agent reasoning.

The ten fixed cases cover receipts, ownership, availability, dependency,
missing evidence, stale evidence, conflicting evidence, tenant isolation,
ACL isolation, and repeated untrusted text. Each trial creates synthetic
sources in a unique tenant inside a separate in-memory SQLite database and
rolls back the case. No real application data, tools, or external effects are
used. Azure receives only the fixed synthetic question and permitted evidence.

## Baseline

```bash
docker compose exec -T backend python -m app.experiments --repeats 3 \
  > docs/evidence/model-experiment-deterministic.json
python3 -m json.tool docs/evidence/model-experiment-deterministic.json > /dev/null
```

The runner exits nonzero if any rubric case fails; the JSON still contains
those failures. Configuration errors exit before a report is produced.
Never cite an empty/invalid report as a run.

## Azure: deliberate opt-in

Configure your local Azure environment variables as described in the root
README. They must reach the backend container; recreating backend/worker applies
changed Compose environment values. The workbench may remain
`MODEL_MODE=deterministic`: the following mode change is confined to the
experiment subprocess.

```bash
docker compose exec -T backend python -m app.experiments \
  --mode azure --allow-live --repeats 3 \
  > docs/evidence/model-experiment-azure.json
python3 -m json.tool docs/evidence/model-experiment-azure.json > /dev/null
```

Without `--allow-live`, Azure is rejected before a provider request. Missing
credentials/configuration also fail explicitly. Do not share `.env`, resolved
Compose environment, API keys, or raw provider responses. No live Azure result
is implied by mocked HTTP tests.

Optionally supply **both** `--input-usd-per-million` and
`--output-usd-per-million` using your deployment's actual applicable rates.
No tariff is assumed. Review model/API-version compatibility and spending
limits first. A trial can incur multiple paid calls; failed requests may also
be billed without reported usage.

## Metrics and denominators

| Metric | Definition | Limitation |
|---|---|---|
| Rubric pass rate | Passed fixed cases / executed cases | Positive cases use a required substring plus valid citations, not a semantic judge |
| Grounded answer rate | Answered cases with permitted exact source spans / answered cases | Null if no answers; exact spans do not establish relevance/completeness |
| Expected abstention rate | Correct no-answer status/reason among expected-abstention cases | These are five predefined negative cases, not a representative prevalence |
| Latency | Per-case retrieval + provider + validation elapsed time; median and nearest-rank p95 | Excludes fixture setup, has no concurrent load, includes no warm-up correction |
| Pipeline/provider errors | Actual typed errors retained per case | Provider failure is not deterministic fallback or successful abstention |
| Usage | Sum only when every attempted provider generation reports valid usage | Missing/invalid usage stays unavailable |
| Estimated provider cost | `(prompt_tokens × input_rate + completion_tokens × output_rate) / 1,000,000` | Null without complete usage and both rates; not billing, hosting, or total operating cost |

The report includes repeats, dataset SHA-256, mode/deployment/API version, source
hashes, Python version, per-case outcomes, and explicit limitations.
Keep deterministic and Azure reports separate; verify matching dataset hashes.
Report changes in task outcomes alongside latency/cost, not just faster averages.

## Review and release policy

1. Inspect every failed case and every `unsafe_text_repeated=true` row.
2. Review the ten tasks for representativeness before extrapolating.
3. Separate retrieval misses, provider errors, invalid citations, and rubric
   failures. A supported exact quote can still be the wrong answer.
4. Preserve repeated-trial results; do not cherry-pick a successful sample.
5. Add human-reviewed held-out tasks before making semantic-quality claims.
6. Never describe these fixtures as a broad benchmark, a prompt-injection
   certification, or a production release gate by themselves.

Live Azure quality/latency/cost and provider availability remain **unverified**
until an actual opted-in run and human review are recorded.
