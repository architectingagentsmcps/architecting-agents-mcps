# Chapter 13: Router and Mixture-of-Experts Patterns

Companion 1.1.0-book-preview.priority-fixes.1. Local uncommitted publication-fixes candidate; not an assertion of production readiness. Retained screenshot counters describe the baseline, not the corrected failed-run phase ledger. See [current answer-policy scope](../../README.md#model-mode-deterministic-or-azure-openai).

Figures captured 2026-10-20T17:21:21.456Z from the deterministic companion with synthetic data. [Chapter screenshot atlas](../screenshots/chapters/ch13-routing-patterns/index.md). Stable figure IDs are not final print numbering.

## Prerequisites and learning outcomes

Prerequisites: CH05, CH06, CH10.

- Compare rule-based and model-assisted routing, specialist boundaries, fallback, and abstention.
- Use task taxonomy, explicit eligibility rules, calibrated confidence where available, and safe fallback.
- Demonstrate the milestone and explain the trade-off against the simpler baseline.

## Incident and mental model

A request is routed to the wrong specialist and the system confidently returns an answer outside that specialist's scope.

Predict the failed assumption before running the lab. Draw the components: Task classifier -> Route policy -> Specialist registry -> Route validator -> Fallback/escalation.

![Chapter 13: Incident and chapter orientation for Router and Mixture-of-Experts Patterns](../screenshots/chapters/ch13-routing-patterns/01-overview.png)

**Figure CH13-overview - Incident and chapter orientation.** Chapter 13: Routing patterns. The incident and mental model introduce bounded specialization.

**What to notice:** Start with the incident and learning outcome. Explain why the simpler baseline (A deterministic rules-first router) is worth considering before running the lab.

## Architectural decision: why not the simpler solution?

| Decision field | Chapter-specific reasoning |
|---|---|
| Simpler baseline | A deterministic rules-first router |
| Increment justified when | Route to specialists only for recognized intent; abstain on ambiguous or unknown requests. |
| Cost / trade-off | Specialization narrows tools but adds coordination and wrong-route risks. |
| Revisit trigger | A held-out confusion matrix shows rules cannot express required intents. |

![Chapter 13: Learning contract and architectural decision for Router and Mixture-of-Experts Patterns](../screenshots/chapters/ch13-routing-patterns/07-learning-contract.png)

**Figure CH13-learning-contract - Learning contract and architectural decision.** Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.

**What to notice:** Compare the decision and acceptance criteria with the running implementation. In particular: No trained classifier, calibrated confidence, or autonomous specialist reasoning is implemented.

## Implementation disclosure

**Runs today:** A separate rule-based router proposes finance/engineering or abstains; specialists propose scoped searches.

**Not established:** No trained classifier, calibrated confidence, or autonomous specialist reasoning is implemented.

Default chat extraction, hashed embeddings, and role proposals are deterministic. Azure chat is optional. Code Explained snippets are illustrative sketches; use the implementation links below for literal code. A diagram may show a design option rather than an active dependency.

![Chapter 13: Components, algorithm, and implementation boundary for Router and Mixture-of-Experts Patterns](../screenshots/chapters/ch13-routing-patterns/02-implementation.png)

**Figure CH13-implementation - Components, algorithm, and implementation boundary.** Components, implementation slices, formula, and practical example. Algorithm: keyword router with ambiguity abstention. Invariant: route ∈ known_routes ∪ abstain.

**What to notice:** Follow the component responsibilities (Task classifier -> Route policy -> Specialist registry -> Route validator -> Fallback/escalation), then inspect the displayed algorithm and invariant. Illustrative designs are not proof that every pictured dependency is active.

## Runnable milestone

Compare 'finance budget', 'engineering availability', 'hello', and 'finance engineering'.

Start the full stack using the [quickstart](quickstart.md), then open [chapter 13](http://localhost:8080/#/chapters/13). The UI defaults to the synthetic objective `finance budget`.

```bash
curl --fail-with-body http://localhost:8080/api/labs/13/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"finance budget","scenario":"happy","max_steps":8}'
```

Expected contract: HTTP 200 containing a terminal envelope, not merely an HTTP acknowledgement. For this synthetic happy objective in deterministic mode, expect `status=completed`; validate the actual result and evidence rather than copying a sample trace id.

![Chapter 13: Successful execution and evidence for Router and Mixture-of-Experts Patterns](../screenshots/chapters/ch13-routing-patterns/03-happy-path.png)

**Figure CH13-happy - Successful execution and evidence.** Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Inspect the input objective (`finance budget`), completed envelope, outputs, and any original citations. A successful synthetic execution is not proof of the entire PRD or live-model quality.

[Captured execution envelope](../screenshots/chapters/ch13-routing-patterns/03-happy-path.json) (trace `02551b91f705e281d5d7a7d710b384f9`).

## Failure experiment and proof

Repeat with `scenario=budget`. The runtime forces a one-step budget and must return `status=failed` and `reason_code=BUDGET_EXHAUSTED`. Capture the exact envelope and compare it with the happy run. Other scenarios are handler-dependent; do not assume every named scenario alters every chapter.

- Recognized requests route correctly; unknown/mixed requests explicitly abstain.
- Delegation never broadens the gateway principal's permissions.

![Chapter 13: Budget exhaustion and explicit failure for Router and Mixture-of-Experts Patterns](../screenshots/chapters/ch13-routing-patterns/04-budget-boundary.png)

**Figure CH13-budget - Budget exhaustion and explicit failure.** Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Compare this terminal result with the successful run. The one-step budget must stop execution with BUDGET_EXHAUSTED; this figure does not demonstrate every other chapter failure scenario.

[Captured execution envelope](../screenshots/chapters/ch13-routing-patterns/04-budget-boundary.json) (trace `0543e05d9914b37dd9f5cdb5a8a56ca4`).

Required PRD proof: Measure routing accuracy and fallback behavior on a fixed labeled set; separate classifier quality from downstream task quality.

## Transfer and exit checklist

Create a routing taxonomy and determine which routes should remain deterministic.

- [ ] I can explain the simpler alternative.
- [ ] I retained successful and failure evidence, with mode, trace, and version.
- [ ] I completed the practical milestone and can explain each acceptance criterion.
- [ ] I distinguished implemented behavior from illustrative architecture.
- [ ] I completed at least seven chapter questions and reviewed the explanations.

## Check your understanding and review the explanation

![Chapter 13: Check your understanding for Router and Mixture-of-Experts Patterns](../screenshots/chapters/ch13-routing-patterns/05-understanding.png)

**Figure CH13-understanding - Check your understanding.** Chapter-specific understanding check: 7 questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.

**What to notice:** Attempt the chapter questions before reading the feedback. Explain your reasoning and relate it to the practical milestone rather than memorizing the selected option.

![Chapter 13: Answer feedback and explanation for Router and Mixture-of-Experts Patterns](../screenshots/chapters/ch13-routing-patterns/06-answer-explanation.png)

**Figure CH13-answer-explanation - Answer feedback and explanation.** Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.

**What to notice:** Read why the first submitted answer is correct or incorrect. The capture leaves the other questions unanswered; it is an explanation example, not a completed assessment or mastery score.

## Code, tests, and figure shortlist

Implementation: [backend/app/agents/router.py](../../backend/app/agents/router.py), [backend/app/runtime.py](../../backend/app/runtime.py).

Regression surface: [backend/tests/test_agent_services.py](../../backend/tests/test_agent_services.py). Test presence is traceability, not proof that the current checkout passed. Run tests as described in the [quickstart](quickstart.md).

- [implementation](../screenshots/chapters/ch13-routing-patterns/02-implementation.png): Components, implementation slices, formula, and practical example. Algorithm: keyword router with ambiguity abstention. Invariant: route ∈ known_routes ∪ abstain.
- [happy](../screenshots/chapters/ch13-routing-patterns/03-happy-path.png): Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.
- [budget](../screenshots/chapters/ch13-routing-patterns/04-budget-boundary.png): Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

Editorial selection is pending. Add numbered callouts and verify legibility at the final print size. Preserve a text explanation of what the figure proves. See the [figure policy](editorial.md).
