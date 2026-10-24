# Chapter 15: Planner-Executor and Reflection Patterns

Companion 1.1.0-book-preview.priority-fixes.1. Local uncommitted publication-fixes candidate; not an assertion of production readiness. Retained screenshot counters describe the baseline, not the corrected failed-run phase ledger. See [current answer-policy scope](../../README.md#model-mode-deterministic-or-azure-openai).

Figures captured 2026-10-20T17:21:21.456Z from the deterministic companion with synthetic data. [Chapter screenshot atlas](../screenshots/chapters/ch15-planner-executor/index.md). Stable figure IDs are not final print numbering.

## Prerequisites and learning outcomes

Prerequisites: CH04, CH06.

- Bound planning and revision loops with explicit goals, verifier contracts, stopping rules, and budgets.
- Separate plan generation, action authorization, execution, and independent verification under finite iteration budgets.
- Demonstrate the milestone and explain the trade-off against the simpler baseline.

## Incident and mental model

An agent repeatedly revises an output, consuming budget without improving correctness.

Predict the failed assumption before running the lab. Draw the components: Planner -> Plan schema validator -> Executor -> Verifier -> Revision controller -> Budget manager.

![Chapter 15: Incident and chapter orientation for Planner-Executor and Reflection Patterns](../screenshots/chapters/ch15-planner-executor/01-overview.png)

**Figure CH15-overview - Incident and chapter orientation.** Chapter 15: Planner executor. The incident and mental model introduce plans cannot grant authority.

**What to notice:** Start with the incident and learning outcome. Explain why the simpler baseline (A fixed plan with deterministic execution) is worth considering before running the lab.

## Architectural decision: why not the simpler solution?

| Decision field | Chapter-specific reasoning |
|---|---|
| Simpler baseline | A fixed plan with deterministic execution |
| Increment justified when | Separate plan proposals from execution and independent evidence verification. |
| Cost / trade-off | Extra roles add calls and failure surfaces; a verifier must check original evidence rather than trust summaries. |
| Revisit trigger | Measured tasks require adaptive replanning and a validated termination rule. |

![Chapter 15: Learning contract and architectural decision for Planner-Executor and Reflection Patterns](../screenshots/chapters/ch15-planner-executor/07-learning-contract.png)

**Figure CH15-learning-contract - Learning contract and architectural decision.** Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.

**What to notice:** Compare the decision and acceptance criteria with the running implementation. In particular: The plan is deterministic and bounded to one iteration, not autonomous iterative reasoning.

## Implementation disclosure

**Runs today:** Separate planner/executor/verifier services compose grounded retrieval; the gateway independently validates visible original source spans.

**Not established:** The plan is deterministic and bounded to one iteration, not autonomous iterative reasoning.

Default chat extraction, hashed embeddings, and role proposals are deterministic. Azure chat is optional. Code Explained snippets are illustrative sketches; use the implementation links below for literal code. A diagram may show a design option rather than an active dependency.

![Chapter 15: Components, algorithm, and implementation boundary for Planner-Executor and Reflection Patterns](../screenshots/chapters/ch15-planner-executor/02-implementation.png)

**Figure CH15-implementation - Components, algorithm, and implementation boundary.** Components, implementation slices, formula, and practical example. Algorithm: plan → execute → evidence verifier. Invariant: verified ⇒ evidence ≠ ∅.

**What to notice:** Follow the component responsibilities (Planner -> Plan schema validator -> Executor -> Verifier -> Revision controller -> Budget manager), then inspect the displayed algorithm and invariant. Illustrative designs are not proof that every pictured dependency is active.

## Runnable milestone

Run 'expense policy', inspect the plan and verifier, then run a conflict scenario.

Start the full stack using the [quickstart](quickstart.md), then open [chapter 15](http://localhost:8080/#/chapters/15). The UI defaults to the synthetic objective `expense policy`.

```bash
curl --fail-with-body http://localhost:8080/api/labs/15/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"expense policy","scenario":"happy","max_steps":8}'
```

Expected contract: HTTP 200 containing a terminal envelope, not merely an HTTP acknowledgement. For this synthetic happy objective in deterministic mode, expect `status=completed`; validate the actual result and evidence rather than copying a sample trace id.

![Chapter 15: Successful execution and evidence for Planner-Executor and Reflection Patterns](../screenshots/chapters/ch15-planner-executor/03-happy-path.png)

**Figure CH15-happy - Successful execution and evidence.** Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Inspect the input objective (`expense policy`), completed envelope, outputs, and any original citations. A successful synthetic execution is not proof of the entire PRD or live-model quality.

[Captured execution envelope](../screenshots/chapters/ch15-planner-executor/03-happy-path.json) (trace `25e1031f58eb6918c222aa6fadbfe039`).

## Failure experiment and proof

Repeat with `scenario=budget`. The runtime forces a one-step budget and must return `status=failed` and `reason_code=BUDGET_EXHAUSTED`. Capture the exact envelope and compare it with the happy run. Other scenarios are handler-dependent; do not assume every named scenario alters every chapter.

- Each successful claim retains authorized source evidence.
- Conflict does not become a verified answer; a remote verifier cannot grant resource authority.

![Chapter 15: Budget exhaustion and explicit failure for Planner-Executor and Reflection Patterns](../screenshots/chapters/ch15-planner-executor/04-budget-boundary.png)

**Figure CH15-budget - Budget exhaustion and explicit failure.** Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Compare this terminal result with the successful run. The one-step budget must stop execution with BUDGET_EXHAUSTED; this figure does not demonstrate every other chapter failure scenario.

[Captured execution envelope](../screenshots/chapters/ch15-planner-executor/04-budget-boundary.json) (trace `0ac17cd23d19ba1eca4327d3a145911a`).

Required PRD proof: Evaluation checks task completion, unnecessary iterations, cost, and false-completion detection against fixtures.

## Transfer and exit checklist

Write stopping rules and decide which verification can be deterministic.

- [ ] I can explain the simpler alternative.
- [ ] I retained successful and failure evidence, with mode, trace, and version.
- [ ] I completed the practical milestone and can explain each acceptance criterion.
- [ ] I distinguished implemented behavior from illustrative architecture.
- [ ] I completed at least seven chapter questions and reviewed the explanations.

## Check your understanding and review the explanation

![Chapter 15: Check your understanding for Planner-Executor and Reflection Patterns](../screenshots/chapters/ch15-planner-executor/05-understanding.png)

**Figure CH15-understanding - Check your understanding.** Chapter-specific understanding check: 7 questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.

**What to notice:** Attempt the chapter questions before reading the feedback. Explain your reasoning and relate it to the practical milestone rather than memorizing the selected option.

![Chapter 15: Answer feedback and explanation for Planner-Executor and Reflection Patterns](../screenshots/chapters/ch15-planner-executor/06-answer-explanation.png)

**Figure CH15-answer-explanation - Answer feedback and explanation.** Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.

**What to notice:** Read why the first submitted answer is correct or incorrect. The capture leaves the other questions unanswered; it is an explanation example, not a completed assessment or mastery score.

## Code, tests, and figure shortlist

Implementation: [backend/app/agents/planner.py](../../backend/app/agents/planner.py), [backend/app/agents/verifier.py](../../backend/app/agents/verifier.py), [backend/app/runtime.py](../../backend/app/runtime.py).

Regression surface: [backend/tests/test_agent_services.py](../../backend/tests/test_agent_services.py). Test presence is traceability, not proof that the current checkout passed. Run tests as described in the [quickstart](quickstart.md).

- [implementation](../screenshots/chapters/ch15-planner-executor/02-implementation.png): Components, implementation slices, formula, and practical example. Algorithm: plan → execute → evidence verifier. Invariant: verified ⇒ evidence ≠ ∅.
- [happy](../screenshots/chapters/ch15-planner-executor/03-happy-path.png): Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.
- [budget](../screenshots/chapters/ch15-planner-executor/04-budget-boundary.png): Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

Editorial selection is pending. Add numbered callouts and verify legibility at the final print size. Preserve a text explanation of what the figure proves. See the [figure policy](editorial.md).
