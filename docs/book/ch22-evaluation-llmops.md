# Chapter 22: Evaluation, Quality Gates, and LLMOps

Companion 1.1.0-book-preview.priority-fixes.1. Local uncommitted publication-fixes candidate; not an assertion of production readiness. Retained screenshot counters describe the baseline, not the corrected failed-run phase ledger. See [current answer-policy scope](../../README.md#model-mode-deterministic-or-azure-openai).

Figures captured 2026-10-20T17:21:21.456Z from the deterministic companion with synthetic data. [Chapter screenshot atlas](../screenshots/chapters/ch22-evaluation-and-llmops/index.md). Stable figure IDs are not final print numbering.

## Prerequisites and learning outcomes

Prerequisites: CH06, CH08, CH13, CH18.

- Build an evaluation lifecycle for agent task success, evidence quality, tool use, safety, regressions, and release decisions.
- Make prompt, model, tool, retrieval, and policy changes pass versioned release gates with severity-aware evidence.
- Demonstrate the milestone and explain the trade-off against the simpler baseline.

## Incident and mental model

A model update improves fluency but lowers task correctness and increases unnecessary tool calls.

Predict the failed assumption before running the lab. Draw the components: Dataset registry -> Evaluation runner -> Rubric/judge adapter -> Human review queue -> Release gate -> Rollback controller.

![Chapter 22: Incident and chapter orientation for Evaluation, Quality Gates, and LLMOps](../screenshots/chapters/ch22-evaluation-and-llmops/01-overview.png)

**Figure CH22-overview - Incident and chapter orientation.** Chapter 22: Evaluation and LLMOps. The incident and mental model introduce critical release gate.

**What to notice:** Start with the incident and learning outcome. Explain why the simpler baseline (Versioned fixtures with explicit critical gates) is worth considering before running the lab.

## Architectural decision: why not the simpler solution?

| Decision field | Chapter-specific reasoning |
|---|---|
| Simpler baseline | Versioned fixtures with explicit critical gates |
| Increment justified when | Treat critical authorization/grounding failures as release blockers, not average them away. |
| Cost / trade-off | Automated exact-match rubrics are reproducible but do not establish general semantic correctness. |
| Revisit trigger | A representative live-model dataset and human review are available. |

![Chapter 22: Learning contract and architectural decision for Evaluation, Quality Gates, and LLMOps](../screenshots/chapters/ch22-evaluation-and-llmops/07-learning-contract.png)

**Figure CH22-learning-contract - Learning contract and architectural decision.** Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.

**What to notice:** Compare the decision and acceptance criteria with the running implementation. In particular: Model quality, live cost, and nondeterminism remain unproven until live experiments run.

## Implementation disclosure

**Runs today:** Synthetic regression cases produce measured pass/gate results; the separate experiment runner supports repeated provider comparisons.

**Not established:** Model quality, live cost, and nondeterminism remain unproven until live experiments run.

Default chat extraction, hashed embeddings, and role proposals are deterministic. Azure chat is optional. Code Explained snippets are illustrative sketches; use the implementation links below for literal code. A diagram may show a design option rather than an active dependency.

![Chapter 22: Components, algorithm, and implementation boundary for Evaluation, Quality Gates, and LLMOps](../screenshots/chapters/ch22-evaluation-and-llmops/02-implementation.png)

**Figure CH22-implementation - Components, algorithm, and implementation boundary.** Components, implementation slices, formula, and practical example. Algorithm: actual outcomes → metrics → gate. Invariant: release = critical_failures == 0.

**What to notice:** Follow the component responsibilities (Dataset registry -> Evaluation runner -> Rubric/judge adapter -> Human review queue -> Release gate -> Rollback controller), then inspect the displayed algorithm and invariant. Illustrative designs are not proof that every pictured dependency is active.

## Runnable milestone

Run repeated deterministic experiments, inspect each case, then use the same dataset for an explicitly opted-in Azure run.

Start the full stack using the [quickstart](quickstart.md), then open [chapter 22](http://localhost:8080/#/chapters/22). The UI defaults to the synthetic objective `expense policy`.

```bash
curl --fail-with-body http://localhost:8080/api/labs/22/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"expense policy","scenario":"happy","max_steps":8}'
```

Expected contract: HTTP 200 containing a terminal envelope, not merely an HTTP acknowledgement. For this synthetic happy objective in deterministic mode, expect `status=completed`; validate the actual result and evidence rather than copying a sample trace id.

![Chapter 22: Successful execution and evidence for Evaluation, Quality Gates, and LLMOps](../screenshots/chapters/ch22-evaluation-and-llmops/03-happy-path.png)

**Figure CH22-happy - Successful execution and evidence.** Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Inspect the input objective (`expense policy`), completed envelope, outputs, and any original citations. A successful synthetic execution is not proof of the entire PRD or live-model quality.

[Captured execution envelope](../screenshots/chapters/ch22-evaluation-and-llmops/03-happy-path.json) (trace `cf761d532231df4948a606728c2f24d4`).

## Failure experiment and proof

Repeat with `scenario=budget`. The runtime forces a one-step budget and must return `status=failed` and `reason_code=BUDGET_EXHAUSTED`. Capture the exact envelope and compare it with the happy run. Other scenarios are handler-dependent; do not assume every named scenario alters every chapter.

- Report mode, deployment, dataset hash, repeats, latency distribution, and failed cases.
- Keep unavailable usage/cost as null; never label exact spans alone as semantic correctness.

![Chapter 22: Budget exhaustion and explicit failure for Evaluation, Quality Gates, and LLMOps](../screenshots/chapters/ch22-evaluation-and-llmops/04-budget-boundary.png)

**Figure CH22-budget - Budget exhaustion and explicit failure.** Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Compare this terminal result with the successful run. The one-step budget must stop execution with BUDGET_EXHAUSTED; this figure does not demonstrate every other chapter failure scenario.

[Captured execution envelope](../screenshots/chapters/ch22-evaluation-and-llmops/04-budget-boundary.json) (trace `9550f93f2a294b70c8c9f7a02b28bfb1`).

Required PRD proof: A known regression blocks release. Report methodology, thresholds, sample limitations, and false-positive/false-negative risks.

## Transfer and exit checklist

Design release gates for a domain where failures have different severity.

- [ ] I can explain the simpler alternative.
- [ ] I retained successful and failure evidence, with mode, trace, and version.
- [ ] I completed the practical milestone and can explain each acceptance criterion.
- [ ] I distinguished implemented behavior from illustrative architecture.
- [ ] I completed at least seven chapter questions and reviewed the explanations.

## Check your understanding and review the explanation

![Chapter 22: Check your understanding for Evaluation, Quality Gates, and LLMOps](../screenshots/chapters/ch22-evaluation-and-llmops/05-understanding.png)

**Figure CH22-understanding - Check your understanding.** Chapter-specific understanding check: 7 questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.

**What to notice:** Attempt the chapter questions before reading the feedback. Explain your reasoning and relate it to the practical milestone rather than memorizing the selected option.

![Chapter 22: Answer feedback and explanation for Evaluation, Quality Gates, and LLMOps](../screenshots/chapters/ch22-evaluation-and-llmops/06-answer-explanation.png)

**Figure CH22-answer-explanation - Answer feedback and explanation.** Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.

**What to notice:** Read why the first submitted answer is correct or incorrect. The capture leaves the other questions unanswered; it is an explanation example, not a completed assessment or mastery score.

## Code, tests, and figure shortlist

Implementation: [backend/app/runtime.py](../../backend/app/runtime.py), [backend/app/experiments.py](../../backend/app/experiments.py).

Regression surface: [backend/tests/test_experiments.py](../../backend/tests/test_experiments.py). Test presence is traceability, not proof that the current checkout passed. Run tests as described in the [quickstart](quickstart.md).

- [implementation](../screenshots/chapters/ch22-evaluation-and-llmops/02-implementation.png): Components, implementation slices, formula, and practical example. Algorithm: actual outcomes → metrics → gate. Invariant: release = critical_failures == 0.
- [happy](../screenshots/chapters/ch22-evaluation-and-llmops/03-happy-path.png): Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.
- [budget](../screenshots/chapters/ch22-evaluation-and-llmops/04-budget-boundary.png): Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

Editorial selection is pending. Add numbered callouts and verify legibility at the final print size. Preserve a text explanation of what the figure proves. See the [figure policy](editorial.md).
