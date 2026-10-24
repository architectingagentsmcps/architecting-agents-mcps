# Chapter 6: Testing the First Agent

Companion 1.1.0-book-preview.priority-fixes.1. Local uncommitted publication-fixes candidate; not an assertion of production readiness. Retained screenshot counters describe the baseline, not the corrected failed-run phase ledger. See [current answer-policy scope](../../README.md#model-mode-deterministic-or-azure-openai).

Figures captured 2026-10-20T17:21:21.456Z from the deterministic companion with synthetic data. [Chapter screenshot atlas](../screenshots/chapters/ch06-agent-test-harness/index.md). Stable figure IDs are not final print numbering.

## Prerequisites and learning outcomes

Prerequisites: CH01, CH02, CH03, CH04, CH05.

- Build a layered test strategy for agent logic, tool contracts, model behavior, and end-to-end outcomes.
- Build a reproducible evaluation workflow separating deterministic tests from provider-backed quality evaluations.
- Demonstrate the milestone and explain the trade-off against the simpler baseline.

## Incident and mental model

A demo passes manually but silently regresses after a prompt, model, or tool schema changes.

Predict the failed assumption before running the lab. Draw the components: Fixture registry -> Test runner -> Tool fake -> Rubric/evaluator -> Report generator.

![Chapter 6: Incident and chapter orientation for Testing the First Agent](../screenshots/chapters/ch06-agent-test-harness/01-overview.png)

**Figure CH06-overview - Incident and chapter orientation.** Chapter 6: Agent test harness. The incident and mental model introduce layered verification.

**What to notice:** Start with the incident and learning outcome. Explain why the simpler baseline (Deterministic contract and invariant tests) is worth considering before running the lab.

## Architectural decision: why not the simpler solution?

| Decision field | Chapter-specific reasoning |
|---|---|
| Simpler baseline | Deterministic contract and invariant tests |
| Increment justified when | Test application boundaries independently from language-model quality. |
| Cost / trade-off | Fast deterministic tests improve reproducibility but cannot establish semantic answer quality. |
| Revisit trigger | A live provider, learned retrieval model, or new user population changes the evaluation distribution. |

![Chapter 6: Learning contract and architectural decision for Testing the First Agent](../screenshots/chapters/ch06-agent-test-harness/07-learning-contract.png)

**Figure CH06-learning-contract - Learning contract and architectural decision.** Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.

**What to notice:** Compare the decision and acceptance criteria with the running implementation. In particular: The suite is a small regression fixture, not a representative enterprise benchmark.

## Implementation disclosure

**Runs today:** A synthetic suite executes retrieval, grounding, abstention, isolation, denial, routing, and bounded recovery checks.

**Not established:** The suite is a small regression fixture, not a representative enterprise benchmark.

Default chat extraction, hashed embeddings, and role proposals are deterministic. Azure chat is optional. Code Explained snippets are illustrative sketches; use the implementation links below for literal code. A diagram may show a design option rather than an active dependency.

![Chapter 6: Components, algorithm, and implementation boundary for Testing the First Agent](../screenshots/chapters/ch06-agent-test-harness/02-implementation.png)

**Figure CH06-implementation - Components, algorithm, and implementation boundary.** Components, implementation slices, formula, and practical example. Algorithm: fixture → actual result → assertion. Invariant: pass_rate = passed / executed.

**What to notice:** Follow the component responsibilities (Fixture registry -> Test runner -> Tool fake -> Rubric/evaluator -> Report generator), then inspect the displayed algorithm and invariant. Illustrative designs are not proof that every pictured dependency is active.

## Runnable milestone

Run the suite, inspect every case, then propose one adversarial case the fixture does not cover.

Start the full stack using the [quickstart](quickstart.md), then open [chapter 6](http://localhost:8080/#/chapters/6). The UI defaults to the synthetic objective `expense policy`.

```bash
curl --fail-with-body http://localhost:8080/api/labs/6/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"expense policy","scenario":"happy","max_steps":8}'
```

Expected contract: HTTP 200 containing a terminal envelope, not merely an HTTP acknowledgement. For this synthetic happy objective in deterministic mode, expect `status=completed`; validate the actual result and evidence rather than copying a sample trace id.

![Chapter 6: Successful execution and evidence for Testing the First Agent](../screenshots/chapters/ch06-agent-test-harness/03-happy-path.png)

**Figure CH06-happy - Successful execution and evidence.** Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Inspect the input objective (`expense policy`), completed envelope, outputs, and any original citations. A successful synthetic execution is not proof of the entire PRD or live-model quality.

[Captured execution envelope](../screenshots/chapters/ch06-agent-test-harness/03-happy-path.json) (trace `a62f9b78f1c1f86a48b09a61b6ba5c92`).

## Failure experiment and proof

Repeat with `scenario=budget`. The runtime forces a one-step budget and must return `status=failed` and `reason_code=BUDGET_EXHAUSTED`. Capture the exact envelope and compare it with the happy run. Other scenarios are handler-dependent; do not assume every named scenario alters every chapter.

- Record executed/skipped counts and critical failures rather than pass rate alone.
- Distinguish mocked provider contracts from repeated live-model experiments.

![Chapter 6: Budget exhaustion and explicit failure for Testing the First Agent](../screenshots/chapters/ch06-agent-test-harness/04-budget-boundary.png)

**Figure CH06-budget - Budget exhaustion and explicit failure.** Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Compare this terminal result with the successful run. The one-step budget must stop execution with BUDGET_EXHAUSTED; this figure does not demonstrate every other chapter failure scenario.

[Captured execution envelope](../screenshots/chapters/ch06-agent-test-harness/04-budget-boundary.json) (trace `890a704c0428747bdc3f1b65962b23e7`).

Required PRD proof: Tests catch seeded defects; live-model evaluation reports sampling and nondeterminism limitations.

## Transfer and exit checklist

Create a minimum regression suite and identify what it can and cannot prove.

- [ ] I can explain the simpler alternative.
- [ ] I retained successful and failure evidence, with mode, trace, and version.
- [ ] I completed the practical milestone and can explain each acceptance criterion.
- [ ] I distinguished implemented behavior from illustrative architecture.
- [ ] I completed at least seven chapter questions and reviewed the explanations.

## Check your understanding and review the explanation

![Chapter 6: Check your understanding for Testing the First Agent](../screenshots/chapters/ch06-agent-test-harness/05-understanding.png)

**Figure CH06-understanding - Check your understanding.** Chapter-specific understanding check: 7 questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.

**What to notice:** Attempt the chapter questions before reading the feedback. Explain your reasoning and relate it to the practical milestone rather than memorizing the selected option.

![Chapter 6: Answer feedback and explanation for Testing the First Agent](../screenshots/chapters/ch06-agent-test-harness/06-answer-explanation.png)

**Figure CH06-answer-explanation - Answer feedback and explanation.** Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.

**What to notice:** Read why the first submitted answer is correct or incorrect. The capture leaves the other questions unanswered; it is an explanation example, not a completed assessment or mastery score.

## Code, tests, and figure shortlist

Implementation: [backend/app/runtime.py](../../backend/app/runtime.py).

Regression surface: [backend/tests/test_boundaries.py](../../backend/tests/test_boundaries.py). Test presence is traceability, not proof that the current checkout passed. Run tests as described in the [quickstart](quickstart.md).

- [implementation](../screenshots/chapters/ch06-agent-test-harness/02-implementation.png): Components, implementation slices, formula, and practical example. Algorithm: fixture → actual result → assertion. Invariant: pass_rate = passed / executed.
- [happy](../screenshots/chapters/ch06-agent-test-harness/03-happy-path.png): Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.
- [budget](../screenshots/chapters/ch06-agent-test-harness/04-budget-boundary.png): Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

Editorial selection is pending. Add numbered callouts and verify legibility at the final print size. Preserve a text explanation of what the figure proves. See the [figure policy](editorial.md).
