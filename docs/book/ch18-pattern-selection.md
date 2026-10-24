# Chapter 18: Selecting the Right Multi-Agent Pattern

Companion 1.1.0-book-preview.priority-fixes.1. Local uncommitted publication-fixes candidate; not an assertion of production readiness. Retained screenshot counters describe the baseline, not the corrected failed-run phase ledger. See [current answer-policy scope](../../README.md#model-mode-deterministic-or-azure-openai).

Figures captured 2026-10-20T17:21:21.456Z from the deterministic companion with synthetic data. [Chapter screenshot atlas](../screenshots/chapters/ch18-pattern-selection/index.md). Stable figure IDs are not final print numbering.

## Prerequisites and learning outcomes

Prerequisites: CH13, CH14, CH15, CH16, CH17.

- Compare architecture alternatives with a repeatable methodology and decide when additional agents earn their complexity.
- Compare patterns fairly with identical tasks, predeclared metrics, repeated trials where needed, and transparent operational complexity.
- Demonstrate the milestone and explain the trade-off against the simpler baseline.

## Incident and mental model

A team claims a supervisor architecture is better based on a single polished demo.

Predict the failed assumption before running the lab. Draw the components: Pattern implementations -> Workload suite -> Experiment runner -> Metric normalizer -> Statistical analysis -> Decision scorecard.

![Chapter 18: Incident and chapter orientation for Selecting the Right Multi-Agent Pattern](../screenshots/chapters/ch18-pattern-selection/01-overview.png)

**Figure CH18-overview - Incident and chapter orientation.** Chapter 18: Pattern selection. The incident and mental model introduce measured complexity.

**What to notice:** Start with the incident and learning outcome. Explain why the simpler baseline (A shared held-out task set and a simple router) is worth considering before running the lab.

## Architectural decision: why not the simpler solution?

| Decision field | Chapter-specific reasoning |
|---|---|
| Simpler baseline | A shared held-out task set and a simple router |
| Increment justified when | Select patterns from measured requirements, retaining negative results and assumptions. |
| Cost / trade-off | Small benchmarks are cheap but easy to overfit and cannot justify broad performance claims. |
| Revisit trigger | Task mix, provider, authority boundary, or operational constraints change. |

![Chapter 18: Learning contract and architectural decision for Selecting the Right Multi-Agent Pattern](../screenshots/chapters/ch18-pattern-selection/07-learning-contract.png)

**Figure CH18-learning-contract - Learning contract and architectural decision.** Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.

**What to notice:** Compare the decision and acceptance criteria with the running implementation. In particular: This is not a statistically representative multi-agent architecture comparison.

## Implementation disclosure

**Runs today:** Four fixed routing cases record actual outcomes and durations with a stored ADR.

**Not established:** This is not a statistically representative multi-agent architecture comparison.

Default chat extraction, hashed embeddings, and role proposals are deterministic. Azure chat is optional. Code Explained snippets are illustrative sketches; use the implementation links below for literal code. A diagram may show a design option rather than an active dependency.

![Chapter 18: Components, algorithm, and implementation boundary for Selecting the Right Multi-Agent Pattern](../screenshots/chapters/ch18-pattern-selection/02-implementation.png)

**Figure CH18-implementation - Components, algorithm, and implementation boundary.** Components, implementation slices, formula, and practical example. Algorithm: repeatable comparison + ADR. Invariant: winner requires zero critical failures.

**What to notice:** Follow the component responsibilities (Pattern implementations -> Workload suite -> Experiment runner -> Metric normalizer -> Statistical analysis -> Decision scorecard), then inspect the displayed algorithm and invariant. Illustrative designs are not proof that every pictured dependency is active.

## Runnable milestone

Add a held-out routing example in your own test, predict the route, and record the actual result.

Start the full stack using the [quickstart](quickstart.md), then open [chapter 18](http://localhost:8080/#/chapters/18). The UI defaults to the synthetic objective `expense policy`.

```bash
curl --fail-with-body http://localhost:8080/api/labs/18/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"expense policy","scenario":"happy","max_steps":8}'
```

Expected contract: HTTP 200 containing a terminal envelope, not merely an HTTP acknowledgement. For this synthetic happy objective in deterministic mode, expect `status=completed`; validate the actual result and evidence rather than copying a sample trace id.

![Chapter 18: Successful execution and evidence for Selecting the Right Multi-Agent Pattern](../screenshots/chapters/ch18-pattern-selection/03-happy-path.png)

**Figure CH18-happy - Successful execution and evidence.** Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Inspect the input objective (`expense policy`), completed envelope, outputs, and any original citations. A successful synthetic execution is not proof of the entire PRD or live-model quality.

[Captured execution envelope](../screenshots/chapters/ch18-pattern-selection/03-happy-path.json) (trace `709df0923bdb82d8ebe8b576d319b45e`).

## Failure experiment and proof

Repeat with `scenario=budget`. The runtime forces a one-step budget and must return `status=failed` and `reason_code=BUDGET_EXHAUSTED`. Capture the exact envelope and compare it with the happy run. Other scenarios are handler-dependent; do not assume every named scenario alters every chapter.

- Report sample size, false routes, and abstentions, not only average accuracy.
- Keep failed examples and identify the distribution to which the result applies.

![Chapter 18: Budget exhaustion and explicit failure for Selecting the Right Multi-Agent Pattern](../screenshots/chapters/ch18-pattern-selection/04-budget-boundary.png)

**Figure CH18-budget - Budget exhaustion and explicit failure.** Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Compare this terminal result with the successful run. The one-step budget must stop execution with BUDGET_EXHAUSTED; this figure does not demonstrate every other chapter failure scenario.

[Captured execution envelope](../screenshots/chapters/ch18-pattern-selection/04-budget-boundary.json) (trace `1bb7d19f94deede157b57e9580f4848f`).

Required PRD proof: Publish reproducible methodology, actual results, uncertainty/variance where appropriate, failure cases, and limitations. No winner is preselected.

## Transfer and exit checklist

Complete a pattern scorecard and record conditions that would change the decision.

- [ ] I can explain the simpler alternative.
- [ ] I retained successful and failure evidence, with mode, trace, and version.
- [ ] I completed the practical milestone and can explain each acceptance criterion.
- [ ] I distinguished implemented behavior from illustrative architecture.
- [ ] I completed at least seven chapter questions and reviewed the explanations.

## Check your understanding and review the explanation

![Chapter 18: Check your understanding for Selecting the Right Multi-Agent Pattern](../screenshots/chapters/ch18-pattern-selection/05-understanding.png)

**Figure CH18-understanding - Check your understanding.** Chapter-specific understanding check: 7 questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.

**What to notice:** Attempt the chapter questions before reading the feedback. Explain your reasoning and relate it to the practical milestone rather than memorizing the selected option.

![Chapter 18: Answer feedback and explanation for Selecting the Right Multi-Agent Pattern](../screenshots/chapters/ch18-pattern-selection/06-answer-explanation.png)

**Figure CH18-answer-explanation - Answer feedback and explanation.** Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.

**What to notice:** Read why the first submitted answer is correct or incorrect. The capture leaves the other questions unanswered; it is an explanation example, not a completed assessment or mastery score.

## Code, tests, and figure shortlist

Implementation: [backend/app/runtime.py](../../backend/app/runtime.py).

Regression surface: [backend/tests/test_chapters.py](../../backend/tests/test_chapters.py). Test presence is traceability, not proof that the current checkout passed. Run tests as described in the [quickstart](quickstart.md).

- [implementation](../screenshots/chapters/ch18-pattern-selection/02-implementation.png): Components, implementation slices, formula, and practical example. Algorithm: repeatable comparison + ADR. Invariant: winner requires zero critical failures.
- [happy](../screenshots/chapters/ch18-pattern-selection/03-happy-path.png): Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.
- [budget](../screenshots/chapters/ch18-pattern-selection/04-budget-boundary.png): Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

Editorial selection is pending. Add numbered callouts and verify legibility at the final print size. Preserve a text explanation of what the figure proves. See the [figure policy](editorial.md).
