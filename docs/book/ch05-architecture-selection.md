# Chapter 5: Choosing an Architecture Before Choosing a Framework

Companion 1.1.0-book-preview.priority-fixes.1. Local uncommitted publication-fixes candidate; not an assertion of production readiness. Retained screenshot counters describe the baseline, not the corrected failed-run phase ledger. See [current answer-policy scope](../../README.md#model-mode-deterministic-or-azure-openai).

Figures captured 2026-10-20T17:21:21.456Z from the deterministic companion with synthetic data. [Chapter screenshot atlas](../screenshots/chapters/ch05-architecture-selection/index.md). Stable figure IDs are not final print numbering.

## Prerequisites and learning outcomes

Prerequisites: CH01, CH02, CH03, CH04.

- Make architecture selection traceable to requirements, constraints, and evidence before adopting a framework.
- Provide a repeatable decision method that connects requirements to patterns, constraints, and review triggers.
- Demonstrate the milestone and explain the trade-off against the simpler baseline.

## Incident and mental model

A team selects a popular agent framework first and later discovers that the workflow requires deterministic approvals and strict latency.

Predict the failed assumption before running the lab. Draw the components: Requirements ledger -> Constraint register -> Pattern catalog -> ADR -> Prototype/evaluation harness.

![Chapter 5: Incident and chapter orientation for Choosing an Architecture Before Choosing a Framework](../screenshots/chapters/ch05-architecture-selection/01-overview.png)

**Figure CH05-overview - Incident and chapter orientation.** Chapter 5: Architecture selection. The incident and mental model introduce evidence-led design.

**What to notice:** Start with the incident and learning outcome. Explain why the simpler baseline (A short architecture decision record) is worth considering before running the lab.

## Architectural decision: why not the simpler solution?

| Decision field | Chapter-specific reasoning |
|---|---|
| Simpler baseline | A short architecture decision record |
| Increment justified when | Use a shared contract before abstracting multiple agent frameworks. |
| Cost / trade-off | An adapter isolates framework churn, but speculative abstraction hides useful differences. |
| Revisit trigger | A second real implementation cannot satisfy the existing contract without branching. |

![Chapter 5: Learning contract and architectural decision for Choosing an Architecture Before Choosing a Framework](../screenshots/chapters/ch05-architecture-selection/07-learning-contract.png)

**Figure CH05-learning-contract - Learning contract and architectural decision.** Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.

**What to notice:** Compare the decision and acceptance criteria with the running implementation. In particular: Scores are illustrative rules, not measured performance or a framework benchmark.

## Implementation disclosure

**Runs today:** The selector decision, assumptions, simple scores, and revisit triggers are stored in an ADR.

**Not established:** Scores are illustrative rules, not measured performance or a framework benchmark.

Default chat extraction, hashed embeddings, and role proposals are deterministic. Azure chat is optional. Code Explained snippets are illustrative sketches; use the implementation links below for literal code. A diagram may show a design option rather than an active dependency.

![Chapter 5: Components, algorithm, and implementation boundary for Choosing an Architecture Before Choosing a Framework](../screenshots/chapters/ch05-architecture-selection/02-implementation.png)

**Figure CH05-implementation - Components, algorithm, and implementation boundary.** Components, implementation slices, formula, and practical example. Algorithm: weighted decision matrix. Invariant: score = Σ weight × fitness.

**What to notice:** Follow the component responsibilities (Requirements ledger -> Constraint register -> Pattern catalog -> ADR -> Prototype/evaluation harness), then inspect the displayed algorithm and invariant. Illustrative designs are not proof that every pictured dependency is active.

## Runnable milestone

Create ADRs for a fixed lookup and an investigation. Add a measurable revisit trigger to your own ADR.

Start the full stack using the [quickstart](quickstart.md), then open [chapter 5](http://localhost:8080/#/chapters/5). The UI defaults to the synthetic objective `research expense policy`.

```bash
curl --fail-with-body http://localhost:8080/api/labs/5/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"research expense policy","scenario":"happy","max_steps":8}'
```

Expected contract: HTTP 200 containing a terminal envelope, not merely an HTTP acknowledgement. For this synthetic happy objective in deterministic mode, expect `status=completed`; validate the actual result and evidence rather than copying a sample trace id.

![Chapter 5: Successful execution and evidence for Choosing an Architecture Before Choosing a Framework](../screenshots/chapters/ch05-architecture-selection/03-happy-path.png)

**Figure CH05-happy - Successful execution and evidence.** Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Inspect the input objective (`research expense policy`), completed envelope, outputs, and any original citations. A successful synthetic execution is not proof of the entire PRD or live-model quality.

[Captured execution envelope](../screenshots/chapters/ch05-architecture-selection/03-happy-path.json) (trace `e39273e17e3e19462c375f40440db40f`).

## Failure experiment and proof

Repeat with `scenario=budget`. The runtime forces a one-step budget and must return `status=failed` and `reason_code=BUDGET_EXHAUSTED`. Capture the exact envelope and compare it with the happy run. Other scenarios are handler-dependent; do not assume every named scenario alters every chapter.

- Separate assumptions, decision, evidence, and revisit trigger.
- Do not present the rule-based score as a measured improvement.

![Chapter 5: Budget exhaustion and explicit failure for Choosing an Architecture Before Choosing a Framework](../screenshots/chapters/ch05-architecture-selection/04-budget-boundary.png)

**Figure CH05-budget - Budget exhaustion and explicit failure.** Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Compare this terminal result with the successful run. The one-step budget must stop execution with BUDGET_EXHAUSTED; this figure does not demonstrate every other chapter failure scenario.

[Captured execution envelope](../screenshots/chapters/ch05-architecture-selection/04-budget-boundary.json) (trace `6bd720495b77d8619089ac9d285fc465`).

Required PRD proof: Reviewers can trace each decision to constraints, alternatives, consequences, and measured evidence where available.

## Transfer and exit checklist

Complete an ADR for a reader's system and state what evidence would change the decision.

- [ ] I can explain the simpler alternative.
- [ ] I retained successful and failure evidence, with mode, trace, and version.
- [ ] I completed the practical milestone and can explain each acceptance criterion.
- [ ] I distinguished implemented behavior from illustrative architecture.
- [ ] I completed at least seven chapter questions and reviewed the explanations.

## Check your understanding and review the explanation

![Chapter 5: Check your understanding for Choosing an Architecture Before Choosing a Framework](../screenshots/chapters/ch05-architecture-selection/05-understanding.png)

**Figure CH05-understanding - Check your understanding.** Chapter-specific understanding check: 7 questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.

**What to notice:** Attempt the chapter questions before reading the feedback. Explain your reasoning and relate it to the practical milestone rather than memorizing the selected option.

![Chapter 5: Answer feedback and explanation for Choosing an Architecture Before Choosing a Framework](../screenshots/chapters/ch05-architecture-selection/06-answer-explanation.png)

**Figure CH05-answer-explanation - Answer feedback and explanation.** Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.

**What to notice:** Read why the first submitted answer is correct or incorrect. The capture leaves the other questions unanswered; it is an explanation example, not a completed assessment or mastery score.

## Code, tests, and figure shortlist

Implementation: [backend/app/runtime.py](../../backend/app/runtime.py).

Regression surface: [backend/tests/test_chapters.py](../../backend/tests/test_chapters.py). Test presence is traceability, not proof that the current checkout passed. Run tests as described in the [quickstart](quickstart.md).

- [implementation](../screenshots/chapters/ch05-architecture-selection/02-implementation.png): Components, implementation slices, formula, and practical example. Algorithm: weighted decision matrix. Invariant: score = Σ weight × fitness.
- [happy](../screenshots/chapters/ch05-architecture-selection/03-happy-path.png): Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.
- [budget](../screenshots/chapters/ch05-architecture-selection/04-budget-boundary.png): Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

Editorial selection is pending. Add numbered callouts and verify legibility at the final print size. Preserve a text explanation of what the figure proves. See the [figure policy](editorial.md).
