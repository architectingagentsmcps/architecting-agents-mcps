# Chapter 4: State, Context, and Execution Control

Companion 1.1.0-book-preview.priority-fixes.1. Local uncommitted publication-fixes candidate; not an assertion of production readiness. Retained screenshot counters describe the baseline, not the corrected failed-run phase ledger. See [current answer-policy scope](../../README.md#model-mode-deterministic-or-azure-openai).

Figures captured 2026-10-20T17:21:21.456Z from the deterministic companion with synthetic data. [Chapter screenshot atlas](../screenshots/chapters/ch04-agent-state/index.md). Stable figure IDs are not final print numbering.

## Prerequisites and learning outcomes

Prerequisites: CH02, CH03.

- Model execution state explicitly and bound time, steps, token/cost budgets, cancellation, and resumable work.
- Define durable state, checkpoints, cancellation, deadline propagation, idempotency, and uncertain side effects.
- Demonstrate the milestone and explain the trade-off against the simpler baseline.

## Incident and mental model

A long-running task exceeds its deadline and loses the distinction between a failed step and a completed side effect.

Predict the failed assumption before running the lab. Draw the components: Run coordinator -> State store -> Checkpoint store -> Cancellation token -> Reconciler.

![Chapter 4: Incident and chapter orientation for State, Context, and Execution Control](../screenshots/chapters/ch04-agent-state/01-overview.png)

**Figure CH04-overview - Incident and chapter orientation.** Chapter 4: Agent state. The incident and mental model introduce explicit lifecycle.

**What to notice:** Start with the incident and learning outcome. Explain why the simpler baseline (A local transaction and explicit status enum) is worth considering before running the lab.

## Architectural decision: why not the simpler solution?

| Decision field | Chapter-specific reasoning |
|---|---|
| Simpler baseline | A local transaction and explicit status enum |
| Increment justified when | Persist checkpoints only when their replay semantics and terminal states are defined. |
| Cost / trade-off | Persistence aids inspection but a saved record alone is not crash-safe resumability. |
| Revisit trigger | Recovery across worker/process failures requires durable orchestration and replay-safe effects. |

![Chapter 4: Learning contract and architectural decision for State, Context, and Execution Control](../screenshots/chapters/ch04-agent-state/07-learning-contract.png)

**Figure CH04-learning-contract - Learning contract and architectural decision.** Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.

**What to notice:** Compare the decision and acceptance criteria with the running implementation. In particular: The chapter checkpoint is not a resumable distributed execution engine; replay is disabled.

## Implementation disclosure

**Runs today:** A validated created/running/completed transition sequence is persisted as a checkpoint.

**Not established:** The chapter checkpoint is not a resumable distributed execution engine; replay is disabled.

Default chat extraction, hashed embeddings, and role proposals are deterministic. Azure chat is optional. Code Explained snippets are illustrative sketches; use the implementation links below for literal code. A diagram may show a design option rather than an active dependency.

![Chapter 4: Components, algorithm, and implementation boundary for State, Context, and Execution Control](../screenshots/chapters/ch04-agent-state/02-implementation.png)

**Figure CH04-implementation - Components, algorithm, and implementation boundary.** Components, implementation slices, formula, and practical example. Algorithm: validated state transitions. Invariant: terminal → terminal.

**What to notice:** Follow the component responsibilities (Run coordinator -> State store -> Checkpoint store -> Cancellation token -> Reconciler), then inspect the displayed algorithm and invariant. Illustrative designs are not proof that every pictured dependency is active.

## Runnable milestone

Inspect the checkpoint, terminal_reentry_allowed, and run envelope. Compare this with real Temporal history.

Start the full stack using the [quickstart](quickstart.md), then open [chapter 4](http://localhost:8080/#/chapters/4). The UI defaults to the synthetic objective `expense policy`.

```bash
curl --fail-with-body http://localhost:8080/api/labs/4/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"expense policy","scenario":"happy","max_steps":8}'
```

Expected contract: HTTP 200 containing a terminal envelope, not merely an HTTP acknowledgement. For this synthetic happy objective in deterministic mode, expect `status=completed`; validate the actual result and evidence rather than copying a sample trace id.

![Chapter 4: Successful execution and evidence for State, Context, and Execution Control](../screenshots/chapters/ch04-agent-state/03-happy-path.png)

**Figure CH04-happy - Successful execution and evidence.** Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Inspect the input objective (`expense policy`), completed envelope, outputs, and any original citations. A successful synthetic execution is not proof of the entire PRD or live-model quality.

[Captured execution envelope](../screenshots/chapters/ch04-agent-state/03-happy-path.json) (trace `fb33dec3c2ee1a7e6cb5dc67d999ceae`).

## Failure experiment and proof

Repeat with `scenario=budget`. The runtime forces a one-step budget and must return `status=failed` and `reason_code=BUDGET_EXHAUSTED`. Capture the exact envelope and compare it with the happy run. Other scenarios are handler-dependent; do not assume every named scenario alters every chapter.

- Identify which state transitions were actually executed.
- Explain why replaying a persisted result is different from resuming an interrupted side effect.

![Chapter 4: Budget exhaustion and explicit failure for State, Context, and Execution Control](../screenshots/chapters/ch04-agent-state/04-budget-boundary.png)

**Figure CH04-budget - Budget exhaustion and explicit failure.** Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Compare this terminal result with the successful run. The one-step budget must stop execution with BUDGET_EXHAUSTED; this figure does not demonstrate every other chapter failure scenario.

[Captured execution envelope](../screenshots/chapters/ch04-agent-state/04-budget-boundary.json) (trace `052d9045a5900f7b474314c5a990b55d`).

Required PRD proof: State invariant tests verify legal transitions and bounded execution. Recovery claims require explicit checkpoint/side-effect semantics.

## Transfer and exit checklist

Design a state-transition table for a workflow with human approval.

- [ ] I can explain the simpler alternative.
- [ ] I retained successful and failure evidence, with mode, trace, and version.
- [ ] I completed the practical milestone and can explain each acceptance criterion.
- [ ] I distinguished implemented behavior from illustrative architecture.
- [ ] I completed at least seven chapter questions and reviewed the explanations.

## Check your understanding and review the explanation

![Chapter 4: Check your understanding for State, Context, and Execution Control](../screenshots/chapters/ch04-agent-state/05-understanding.png)

**Figure CH04-understanding - Check your understanding.** Chapter-specific understanding check: 7 questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.

**What to notice:** Attempt the chapter questions before reading the feedback. Explain your reasoning and relate it to the practical milestone rather than memorizing the selected option.

![Chapter 4: Answer feedback and explanation for State, Context, and Execution Control](../screenshots/chapters/ch04-agent-state/06-answer-explanation.png)

**Figure CH04-answer-explanation - Answer feedback and explanation.** Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.

**What to notice:** Read why the first submitted answer is correct or incorrect. The capture leaves the other questions unanswered; it is an explanation example, not a completed assessment or mastery score.

## Code, tests, and figure shortlist

Implementation: [backend/app/runtime.py](../../backend/app/runtime.py), [backend/app/core.py](../../backend/app/core.py).

Regression surface: [backend/tests/test_chapters.py](../../backend/tests/test_chapters.py). Test presence is traceability, not proof that the current checkout passed. Run tests as described in the [quickstart](quickstart.md).

- [implementation](../screenshots/chapters/ch04-agent-state/02-implementation.png): Components, implementation slices, formula, and practical example. Algorithm: validated state transitions. Invariant: terminal → terminal.
- [happy](../screenshots/chapters/ch04-agent-state/03-happy-path.png): Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.
- [budget](../screenshots/chapters/ch04-agent-state/04-budget-boundary.png): Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

Editorial selection is pending. Add numbered callouts and verify legibility at the final print size. Preserve a text explanation of what the figure proves. See the [figure policy](editorial.md).
