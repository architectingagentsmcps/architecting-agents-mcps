# Chapter 2: The Anatomy of an Agent

Companion 1.1.0-book-preview.priority-fixes.1. Local uncommitted publication-fixes candidate; not an assertion of production readiness. Retained screenshot counters describe the baseline, not the corrected failed-run phase ledger. See [current answer-policy scope](../../README.md#model-mode-deterministic-or-azure-openai).

Figures captured 2026-10-20T17:21:21.456Z from the deterministic companion with synthetic data. [Chapter screenshot atlas](../screenshots/chapters/ch02-bounded-agent-runtime/index.md). Stable figure IDs are not final print numbering.

## Prerequisites and learning outcomes

Prerequisites: CH01.

- Specify the minimum runtime components needed for a bounded agent: model adapter, tool registry, state, loop, output validation, budget, and termination.
- Specify the lifecycle and control loop as a finite-state machine with validated proposals and enforced budgets.
- Demonstrate the milestone and explain the trade-off against the simpler baseline.

## Incident and mental model

An agent repeats a tool call because the implementation has no explicit state transition or stop condition.

Predict the failed assumption before running the lab. Draw the components: Execution controller -> Model adapter -> Action validator -> Tool executor -> Budget/deadline manager.

![Chapter 2: Incident and chapter orientation for The Anatomy of an Agent](../screenshots/chapters/ch02-bounded-agent-runtime/01-overview.png)

**Figure CH02-overview - Incident and chapter orientation.** Chapter 2: Bounded agent runtime. The incident and mental model introduce runtime state.

**What to notice:** Start with the incident and learning outcome. Explain why the simpler baseline (One validated function call) is worth considering before running the lab.

## Architectural decision: why not the simpler solution?

| Decision field | Chapter-specific reasoning |
|---|---|
| Simpler baseline | One validated function call |
| Increment justified when | Introduce a state graph only when multiple explicit execution phases and stopping conditions are needed. |
| Cost / trade-off | A graph improves visibility but adds state and transition contracts. |
| Revisit trigger | An execution needs adaptive loops, cancellation, or durable recovery beyond the current three phases. |

![Chapter 2: Learning contract and architectural decision for The Anatomy of an Agent](../screenshots/chapters/ch02-bounded-agent-runtime/07-learning-contract.png)

**Figure CH02-learning-contract - Learning contract and architectural decision.** Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.

**What to notice:** Compare the decision and acceptance criteria with the running implementation. In particular: The phases are fixed; no autonomous model-directed action loop is implemented.

## Implementation disclosure

**Runs today:** LangGraph runs plan, execute, and verify phases with enforced step/deadline checks and a typed calculation.

**Not established:** The phases are fixed; no autonomous model-directed action loop is implemented.

Default chat extraction, hashed embeddings, and role proposals are deterministic. Azure chat is optional. Code Explained snippets are illustrative sketches; use the implementation links below for literal code. A diagram may show a design option rather than an active dependency.

![Chapter 2: Components, algorithm, and implementation boundary for The Anatomy of an Agent](../screenshots/chapters/ch02-bounded-agent-runtime/02-implementation.png)

**Figure CH02-implementation - Components, algorithm, and implementation boundary.** Components, implementation slices, formula, and practical example. Algorithm: plan → execute → verify. Invariant: steps ≤ max_steps.

**What to notice:** Follow the component responsibilities (Execution controller -> Model adapter -> Action validator -> Tool executor -> Budget/deadline manager), then inspect the displayed algorithm and invariant. Illustrative designs are not proof that every pictured dependency is active.

## Runnable milestone

Run with max_steps=1, 2, and 3. Predict which phase cannot start before inspecting the terminal envelope.

Start the full stack using the [quickstart](quickstart.md), then open [chapter 2](http://localhost:8080/#/chapters/2). The UI defaults to the synthetic objective `count expense words`.

```bash
curl --fail-with-body http://localhost:8080/api/labs/2/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"count expense words","scenario":"happy","max_steps":8}'
```

Expected contract: HTTP 200 containing a terminal envelope, not merely an HTTP acknowledgement. For this synthetic happy objective in deterministic mode, expect `status=completed`; validate the actual result and evidence rather than copying a sample trace id.

![Chapter 2: Successful execution and evidence for The Anatomy of an Agent](../screenshots/chapters/ch02-bounded-agent-runtime/03-happy-path.png)

**Figure CH02-happy - Successful execution and evidence.** Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Inspect the input objective (`count expense words`), completed envelope, outputs, and any original citations. A successful synthetic execution is not proof of the entire PRD or live-model quality.

[Captured execution envelope](../screenshots/chapters/ch02-bounded-agent-runtime/03-happy-path.json) (trace `e71742d87a62e14b75375f98ec93626c`).

## Failure experiment and proof

Repeat with `scenario=budget`. The runtime forces a one-step budget and must return `status=failed` and `reason_code=BUDGET_EXHAUSTED`. Capture the exact envelope and compare it with the happy run. Other scenarios are handler-dependent; do not assume every named scenario alters every chapter.

- Budgets 1 and 2 terminate with BUDGET_EXHAUSTED, not completed.
- Budget 3 completes; distinguish runtime phases from LLM reasoning steps.

![Chapter 2: Budget exhaustion and explicit failure for The Anatomy of an Agent](../screenshots/chapters/ch02-bounded-agent-runtime/04-budget-boundary.png)

**Figure CH02-budget - Budget exhaustion and explicit failure.** Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Compare this terminal result with the successful run. The one-step budget must stop execution with BUDGET_EXHAUSTED; this figure does not demonstrate every other chapter failure scenario.

[Captured execution envelope](../screenshots/chapters/ch02-bounded-agent-runtime/04-budget-boundary.json) (trace `1bdc8ece447aeb35891b5aeb3ebf84c8`).

Required PRD proof: Contract and invariant tests prove that unknown actions are rejected and execution is bounded. Tests do not prove a real model always behaves.

## Transfer and exit checklist

Map runtime components and invariants to a different agent use case.

- [ ] I can explain the simpler alternative.
- [ ] I retained successful and failure evidence, with mode, trace, and version.
- [ ] I completed the practical milestone and can explain each acceptance criterion.
- [ ] I distinguished implemented behavior from illustrative architecture.
- [ ] I completed at least seven chapter questions and reviewed the explanations.

## Check your understanding and review the explanation

![Chapter 2: Check your understanding for The Anatomy of an Agent](../screenshots/chapters/ch02-bounded-agent-runtime/05-understanding.png)

**Figure CH02-understanding - Check your understanding.** Chapter-specific understanding check: 7 questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.

**What to notice:** Attempt the chapter questions before reading the feedback. Explain your reasoning and relate it to the practical milestone rather than memorizing the selected option.

![Chapter 2: Answer feedback and explanation for The Anatomy of an Agent](../screenshots/chapters/ch02-bounded-agent-runtime/06-answer-explanation.png)

**Figure CH02-answer-explanation - Answer feedback and explanation.** Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.

**What to notice:** Read why the first submitted answer is correct or incorrect. The capture leaves the other questions unanswered; it is an explanation example, not a completed assessment or mastery score.

## Code, tests, and figure shortlist

Implementation: [backend/app/runtime.py](../../backend/app/runtime.py), [backend/app/tools.py](../../backend/app/tools.py).

Regression surface: [backend/tests/test_chapters.py](../../backend/tests/test_chapters.py). Test presence is traceability, not proof that the current checkout passed. Run tests as described in the [quickstart](quickstart.md).

- [implementation](../screenshots/chapters/ch02-bounded-agent-runtime/02-implementation.png): Components, implementation slices, formula, and practical example. Algorithm: plan → execute → verify. Invariant: steps ≤ max_steps.
- [happy](../screenshots/chapters/ch02-bounded-agent-runtime/03-happy-path.png): Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.
- [budget](../screenshots/chapters/ch02-bounded-agent-runtime/04-budget-boundary.png): Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

Editorial selection is pending. Add numbered callouts and verify legibility at the final print size. Preserve a text explanation of what the figure proves. See the [figure policy](editorial.md).
