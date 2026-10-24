# Chapter 21: Resilience and Recovery Patterns

Companion 1.1.0-book-preview.priority-fixes.1. Local uncommitted publication-fixes candidate; not an assertion of production readiness. Retained screenshot counters describe the baseline, not the corrected failed-run phase ledger. See [current answer-policy scope](../../README.md#model-mode-deterministic-or-azure-openai).

Figures captured 2026-10-20T17:21:21.456Z from the deterministic companion with synthetic data. [Chapter screenshot atlas](../screenshots/chapters/ch21-resilience-patterns/index.md). Stable figure IDs are not final print numbering.

## Prerequisites and learning outcomes

Prerequisites: CH04, CH14, CH16.

- Recover from transient faults while avoiding unbounded retries, duplicate side effects, and false success.
- Define retries, circuit breakers, idempotency, compensation, reconciliation, and failure domains based on operation semantics.
- Demonstrate the milestone and explain the trade-off against the simpler baseline.

## Incident and mental model

A tool times out after committing an action. The agent retries and creates a duplicate ticket.

Predict the failed assumption before running the lab. Draw the components: Deadline manager -> Retry policy -> Circuit breaker -> Idempotency store -> Compensation/reconciliation -> Health signals.

![Chapter 21: Incident and chapter orientation for Resilience and Recovery Patterns](../screenshots/chapters/ch21-resilience-patterns/01-overview.png)

**Figure CH21-overview - Incident and chapter orientation.** Chapter 21: Resilience patterns. The incident and mental model introduce honest recovery.

**What to notice:** Start with the incident and learning outcome. Explain why the simpler baseline (A bounded retry for an idempotent read) is worth considering before running the lab.

## Architectural decision: why not the simpler solution?

| Decision field | Chapter-specific reasoning |
|---|---|
| Simpler baseline | A bounded retry for an idempotent read |
| Increment justified when | Retry transient read failures; reconcile unknown side-effect outcomes instead of replaying blindly. |
| Cost / trade-off | Retries increase load and latency; unknown outcomes require operator/application state reconciliation. |
| Revisit trigger | An external dependency introduces real throttling, retry-after, or non-idempotent effects. |

![Chapter 21: Learning contract and architectural decision for Resilience and Recovery Patterns](../screenshots/chapters/ch21-resilience-patterns/07-learning-contract.png)

**Figure CH21-learning-contract - Learning contract and architectural decision.** Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.

**What to notice:** Compare the decision and acceptance criteria with the running implementation. In particular: Backoff values are recorded, not slept; no shared production circuit breaker is implemented.

## Implementation disclosure

**Runs today:** A deterministic virtual-clock fault lab records bounded retries, planned backoff, and an unknown-outcome path.

**Not established:** Backoff values are recorded, not slept; no shared production circuit breaker is implemented.

Default chat extraction, hashed embeddings, and role proposals are deterministic. Azure chat is optional. Code Explained snippets are illustrative sketches; use the implementation links below for literal code. A diagram may show a design option rather than an active dependency.

![Chapter 21: Components, algorithm, and implementation boundary for Resilience and Recovery Patterns](../screenshots/chapters/ch21-resilience-patterns/02-implementation.png)

**Figure CH21-implementation - Components, algorithm, and implementation boundary.** Components, implementation slices, formula, and practical example. Algorithm: classified fault → retry or reconcile. Invariant: attempts ≤ 3.

**What to notice:** Follow the component responsibilities (Deadline manager -> Retry policy -> Circuit breaker -> Idempotency store -> Compensation/reconciliation -> Health signals), then inspect the displayed algorithm and invariant. Illustrative designs are not proof that every pictured dependency is active.

## Runnable milestone

Compare happy, timeout, and conflict scenarios; identify which one must not be replayed.

Start the full stack using the [quickstart](quickstart.md), then open [chapter 21](http://localhost:8080/#/chapters/21). The UI defaults to the synthetic objective `expense policy`.

```bash
curl --fail-with-body http://localhost:8080/api/labs/21/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"expense policy","scenario":"happy","max_steps":8}'
```

Expected contract: HTTP 200 containing a terminal envelope, not merely an HTTP acknowledgement. For this synthetic happy objective in deterministic mode, expect `status=completed`; validate the actual result and evidence rather than copying a sample trace id.

![Chapter 21: Successful execution and evidence for Resilience and Recovery Patterns](../screenshots/chapters/ch21-resilience-patterns/03-happy-path.png)

**Figure CH21-happy - Successful execution and evidence.** Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Inspect the input objective (`expense policy`), completed envelope, outputs, and any original citations. A successful synthetic execution is not proof of the entire PRD or live-model quality.

[Captured execution envelope](../screenshots/chapters/ch21-resilience-patterns/03-happy-path.json) (trace `bf87483e4fcaeaae45b874fd18b0a45d`).

## Failure experiment and proof

Repeat with `scenario=budget`. The runtime forces a one-step budget and must return `status=failed` and `reason_code=BUDGET_EXHAUSTED`. Capture the exact envelope and compare it with the happy run. Other scenarios are handler-dependent; do not assume every named scenario alters every chapter.

- Permanent failure is bounded to three attempts.
- Unknown outcome returns needs_reconciliation with replayed=false.

![Chapter 21: Budget exhaustion and explicit failure for Resilience and Recovery Patterns](../screenshots/chapters/ch21-resilience-patterns/04-budget-boundary.png)

**Figure CH21-budget - Budget exhaustion and explicit failure.** Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Compare this terminal result with the successful run. The one-step budget must stop execution with BUDGET_EXHAUSTED; this figure does not demonstrate every other chapter failure scenario.

[Captured execution envelope](../screenshots/chapters/ch21-resilience-patterns/04-budget-boundary.json) (trace `7298de68c42eab8c9091c66efbd3aaec`).

Required PRD proof: Fault-injection tests demonstrate bounded recovery and duplicate protection under the documented idempotency contract.

## Transfer and exit checklist

Select recovery strategy for read-only, idempotent write, and non-idempotent action.

- [ ] I can explain the simpler alternative.
- [ ] I retained successful and failure evidence, with mode, trace, and version.
- [ ] I completed the practical milestone and can explain each acceptance criterion.
- [ ] I distinguished implemented behavior from illustrative architecture.
- [ ] I completed at least seven chapter questions and reviewed the explanations.

## Check your understanding and review the explanation

![Chapter 21: Check your understanding for Resilience and Recovery Patterns](../screenshots/chapters/ch21-resilience-patterns/05-understanding.png)

**Figure CH21-understanding - Check your understanding.** Chapter-specific understanding check: 7 questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.

**What to notice:** Attempt the chapter questions before reading the feedback. Explain your reasoning and relate it to the practical milestone rather than memorizing the selected option.

![Chapter 21: Answer feedback and explanation for Resilience and Recovery Patterns](../screenshots/chapters/ch21-resilience-patterns/06-answer-explanation.png)

**Figure CH21-answer-explanation - Answer feedback and explanation.** Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.

**What to notice:** Read why the first submitted answer is correct or incorrect. The capture leaves the other questions unanswered; it is an explanation example, not a completed assessment or mastery score.

## Code, tests, and figure shortlist

Implementation: [backend/app/runtime.py](../../backend/app/runtime.py).

Regression surface: [backend/tests/test_chapters.py](../../backend/tests/test_chapters.py). Test presence is traceability, not proof that the current checkout passed. Run tests as described in the [quickstart](quickstart.md).

- [implementation](../screenshots/chapters/ch21-resilience-patterns/02-implementation.png): Components, implementation slices, formula, and practical example. Algorithm: classified fault → retry or reconcile. Invariant: attempts ≤ 3.
- [happy](../screenshots/chapters/ch21-resilience-patterns/03-happy-path.png): Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.
- [budget](../screenshots/chapters/ch21-resilience-patterns/04-budget-boundary.png): Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

Editorial selection is pending. Add numbered callouts and verify legibility at the final print size. Preserve a text explanation of what the figure proves. See the [figure policy](editorial.md).
