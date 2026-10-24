# Chapter 16: Supervisor, Delegation, and Hierarchical Agents

Companion 1.1.0-book-preview.priority-fixes.1. Local uncommitted publication-fixes candidate; not an assertion of production readiness. Retained screenshot counters describe the baseline, not the corrected failed-run phase ledger. See [current answer-policy scope](../../README.md#model-mode-deterministic-or-azure-openai).

Figures captured 2026-10-20T17:21:21.456Z from the deterministic companion with synthetic data. [Chapter screenshot atlas](../screenshots/chapters/ch16-supervisor-pattern/index.md). Stable figure IDs are not final print numbering.

## Prerequisites and learning outcomes

Prerequisites: CH13, CH14, CH15.

- Delegate bounded subtasks to specialists while validating outputs, constraining authority, and controlling coordination overhead.
- Delegate bounded tasks through versioned contracts while preserving principal scope, budgets, accountability, and evidence.
- Demonstrate the milestone and explain the trade-off against the simpler baseline.

## Incident and mental model

A supervisor accepts a specialist's incomplete report and marks the overall task complete.

Predict the failed assumption before running the lab. Draw the components: Supervisor -> Delegation contract -> Specialist registry -> Result validator -> Budget allocator -> Escalation handler.

![Chapter 16: Incident and chapter orientation for Supervisor, Delegation, and Hierarchical Agents](../screenshots/chapters/ch16-supervisor-pattern/01-overview.png)

**Figure CH16-overview - Incident and chapter orientation.** Chapter 16: Supervisor pattern. The incident and mental model introduce authority cannot grow.

**What to notice:** Start with the incident and learning outcome. Explain why the simpler baseline (Two explicit scoped specialist calls) is worth considering before running the lab.

## Architectural decision: why not the simpler solution?

| Decision field | Chapter-specific reasoning |
|---|---|
| Simpler baseline | Two explicit scoped specialist calls |
| Increment justified when | Use supervision only when delegation boundaries and aggregation semantics are clear. |
| Cost / trade-off | A supervisor adds coordination without inherently improving evidence quality. |
| Revisit trigger | Representative evaluation shows a benefit over the explicit two-call baseline. |

![Chapter 16: Learning contract and architectural decision for Supervisor, Delegation, and Hierarchical Agents](../screenshots/chapters/ch16-supervisor-pattern/07-learning-contract.png)

**Figure CH16-learning-contract - Learning contract and architectural decision.** Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.

**What to notice:** Compare the decision and acceptance criteria with the running implementation. In particular: The current specialist calls are sequential; a fanout count is not proof of parallel execution.

## Implementation disclosure

**Runs today:** A deterministic supervisor proposes engineering/finance delegations, whose searches are independently scoped by the gateway.

**Not established:** The current specialist calls are sequential; a fanout count is not proof of parallel execution.

Default chat extraction, hashed embeddings, and role proposals are deterministic. Azure chat is optional. Code Explained snippets are illustrative sketches; use the implementation links below for literal code. A diagram may show a design option rather than an active dependency.

![Chapter 16: Components, algorithm, and implementation boundary for Supervisor, Delegation, and Hierarchical Agents](../screenshots/chapters/ch16-supervisor-pattern/02-implementation.png)

**Figure CH16-implementation - Components, algorithm, and implementation boundary.** Components, implementation slices, formula, and practical example. Algorithm: bounded fanout + output verifier. Invariant: child_authority ⊆ parent_authority.

**What to notice:** Follow the component responsibilities (Supervisor -> Delegation contract -> Specialist registry -> Result validator -> Budget allocator -> Escalation handler), then inspect the displayed algorithm and invariant. Illustrative designs are not proof that every pictured dependency is active.

## Runnable milestone

Run 'Atlas', inspect both specialist outputs, and draw the actual call sequence.

Start the full stack using the [quickstart](quickstart.md), then open [chapter 16](http://localhost:8080/#/chapters/16). The UI defaults to the synthetic objective `Atlas`.

```bash
curl --fail-with-body http://localhost:8080/api/labs/16/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"Atlas","scenario":"happy","max_steps":8}'
```

Expected contract: HTTP 200 containing a terminal envelope, not merely an HTTP acknowledgement. For this synthetic happy objective in deterministic mode, expect `status=completed`; validate the actual result and evidence rather than copying a sample trace id.

![Chapter 16: Successful execution and evidence for Supervisor, Delegation, and Hierarchical Agents](../screenshots/chapters/ch16-supervisor-pattern/03-happy-path.png)

**Figure CH16-happy - Successful execution and evidence.** Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Inspect the input objective (`Atlas`), completed envelope, outputs, and any original citations. A successful synthetic execution is not proof of the entire PRD or live-model quality.

[Captured execution envelope](../screenshots/chapters/ch16-supervisor-pattern/03-happy-path.json) (trace `f3f9e5009550c6dc4505a26b9a15e759`).

## Failure experiment and proof

Repeat with `scenario=budget`. The runtime forces a one-step budget and must return `status=failed` and `reason_code=BUDGET_EXHAUSTED`. Capture the exact envelope and compare it with the happy run. Other scenarios are handler-dependent; do not assume every named scenario alters every chapter.

- Both specialists retain the original tenant scope and safe_search limit.
- Distinguish logical fanout from measured concurrency and model reasoning.

![Chapter 16: Budget exhaustion and explicit failure for Supervisor, Delegation, and Hierarchical Agents](../screenshots/chapters/ch16-supervisor-pattern/04-budget-boundary.png)

**Figure CH16-budget - Budget exhaustion and explicit failure.** Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Compare this terminal result with the successful run. The one-step budget must stop execution with BUDGET_EXHAUSTED; this figure does not demonstrate every other chapter failure scenario.

[Captured execution envelope](../screenshots/chapters/ch16-supervisor-pattern/04-budget-boundary.json) (trace `0dae9dc0002ef81af3f462ab252d82c4`).

Required PRD proof: Tests verify invalid results are not accepted as complete and unauthorized actions are denied independently of supervisor intent.

## Transfer and exit checklist

Decide whether a task benefits from supervisor delegation or a simpler workflow.

- [ ] I can explain the simpler alternative.
- [ ] I retained successful and failure evidence, with mode, trace, and version.
- [ ] I completed the practical milestone and can explain each acceptance criterion.
- [ ] I distinguished implemented behavior from illustrative architecture.
- [ ] I completed at least seven chapter questions and reviewed the explanations.

## Check your understanding and review the explanation

![Chapter 16: Check your understanding for Supervisor, Delegation, and Hierarchical Agents](../screenshots/chapters/ch16-supervisor-pattern/05-understanding.png)

**Figure CH16-understanding - Check your understanding.** Chapter-specific understanding check: 7 questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.

**What to notice:** Attempt the chapter questions before reading the feedback. Explain your reasoning and relate it to the practical milestone rather than memorizing the selected option.

![Chapter 16: Answer feedback and explanation for Supervisor, Delegation, and Hierarchical Agents](../screenshots/chapters/ch16-supervisor-pattern/06-answer-explanation.png)

**Figure CH16-answer-explanation - Answer feedback and explanation.** Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.

**What to notice:** Read why the first submitted answer is correct or incorrect. The capture leaves the other questions unanswered; it is an explanation example, not a completed assessment or mastery score.

## Code, tests, and figure shortlist

Implementation: [backend/app/agents/supervisor.py](../../backend/app/agents/supervisor.py), [backend/app/runtime.py](../../backend/app/runtime.py).

Regression surface: [backend/tests/test_agent_services.py](../../backend/tests/test_agent_services.py). Test presence is traceability, not proof that the current checkout passed. Run tests as described in the [quickstart](quickstart.md).

- [implementation](../screenshots/chapters/ch16-supervisor-pattern/02-implementation.png): Components, implementation slices, formula, and practical example. Algorithm: bounded fanout + output verifier. Invariant: child_authority ⊆ parent_authority.
- [happy](../screenshots/chapters/ch16-supervisor-pattern/03-happy-path.png): Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.
- [budget](../screenshots/chapters/ch16-supervisor-pattern/04-budget-boundary.png): Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

Editorial selection is pending. Add numbered callouts and verify legibility at the final print size. Preserve a text explanation of what the figure proves. See the [figure policy](editorial.md).
