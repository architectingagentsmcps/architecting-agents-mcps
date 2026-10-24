# Chapter 17: Shared State, Blackboard, and Collaborative Agents

Companion 1.1.0-book-preview.priority-fixes.1. Local uncommitted publication-fixes candidate; not an assertion of production readiness. Retained screenshot counters describe the baseline, not the corrected failed-run phase ledger. See [current answer-policy scope](../../README.md#model-mode-deterministic-or-azure-openai).

Figures captured 2026-10-20T17:21:21.456Z from the deterministic companion with synthetic data. [Chapter screenshot atlas](../screenshots/chapters/ch17-shared-state/index.md). Stable figure IDs are not final print numbering.

## Prerequisites and learning outcomes

Prerequisites: CH04, CH14, CH16.

- Coordinate collaboration through explicit ownership, versioned shared state, concurrency rules, and conflict resolution.
- Design shared findings as versioned, attributable records with concurrency control and conflict semantics.
- Demonstrate the milestone and explain the trade-off against the simpler baseline.

## Incident and mental model

Two workers overwrite each other's findings and a supervisor sees an inconsistent task state.

Predict the failed assumption before running the lab. Draw the components: Shared state schema -> Finding log -> Version control -> Lease/ownership -> Conflict resolver -> Snapshot reader.

![Chapter 17: Incident and chapter orientation for Shared State, Blackboard, and Collaborative Agents](../screenshots/chapters/ch17-shared-state/01-overview.png)

**Figure CH17-overview - Incident and chapter orientation.** Chapter 17: Shared state. The incident and mental model introduce lost-update prevention.

**What to notice:** Start with the incident and learning outcome. Explain why the simpler baseline (One writer with a database transaction) is worth considering before running the lab.

## Architectural decision: why not the simpler solution?

| Decision field | Chapter-specific reasoning |
|---|---|
| Simpler baseline | One writer with a database transaction |
| Increment justified when | Use compare-and-swap when multiple writers must reject stale updates. |
| Cost / trade-off | Optimistic concurrency avoids silent overwrites but requires explicit conflict reconciliation. |
| Revisit trigger | Contention or multi-record invariants require a different transaction/locking strategy. |

![Chapter 17: Learning contract and architectural decision for Shared State, Blackboard, and Collaborative Agents](../screenshots/chapters/ch17-shared-state/07-learning-contract.png)

**Figure CH17-learning-contract - Learning contract and architectural decision.** Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.

**What to notice:** Compare the decision and acceptance criteria with the running implementation. In particular: A sequential stale-write demo alone is not proof of concurrent-writer correctness; use the HTTP acceptance race as well.

## Implementation disclosure

**Runs today:** Version-checked SQL updates reject stale writers; the lab exercises initial, updated, and rejected versions.

**Not established:** A sequential stale-write demo alone is not proof of concurrent-writer correctness; use the HTTP acceptance race as well.

Default chat extraction, hashed embeddings, and role proposals are deterministic. Azure chat is optional. Code Explained snippets are illustrative sketches; use the implementation links below for literal code. A diagram may show a design option rather than an active dependency.

![Chapter 17: Components, algorithm, and implementation boundary for Shared State, Blackboard, and Collaborative Agents](../screenshots/chapters/ch17-shared-state/02-implementation.png)

**Figure CH17-implementation - Components, algorithm, and implementation boundary.** Components, implementation slices, formula, and practical example. Algorithm: UPDATE WHERE version = expected. Invariant: next_version = expected + 1.

**What to notice:** Follow the component responsibilities (Shared state schema -> Finding log -> Version control -> Lease/ownership -> Conflict resolver -> Snapshot reader), then inspect the displayed algorithm and invariant. Illustrative designs are not proof that every pictured dependency is active.

## Runnable milestone

Read a version, write an update, then submit the old expected_version again.

Start the full stack using the [quickstart](quickstart.md), then open [chapter 17](http://localhost:8080/#/chapters/17). The UI defaults to the synthetic objective `expense policy`.

```bash
curl --fail-with-body http://localhost:8080/api/labs/17/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"expense policy","scenario":"happy","max_steps":8}'
```

Expected contract: HTTP 200 containing a terminal envelope, not merely an HTTP acknowledgement. For this synthetic happy objective in deterministic mode, expect `status=completed`; validate the actual result and evidence rather than copying a sample trace id.

![Chapter 17: Successful execution and evidence for Shared State, Blackboard, and Collaborative Agents](../screenshots/chapters/ch17-shared-state/03-happy-path.png)

**Figure CH17-happy - Successful execution and evidence.** Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Inspect the input objective (`expense policy`), completed envelope, outputs, and any original citations. A successful synthetic execution is not proof of the entire PRD or live-model quality.

[Captured execution envelope](../screenshots/chapters/ch17-shared-state/03-happy-path.json) (trace `bfa676365db566387082d8846cdefc25`).

## Failure experiment and proof

Repeat with `scenario=budget`. The runtime forces a one-step budget and must return `status=failed` and `reason_code=BUDGET_EXHAUSTED`. Capture the exact envelope and compare it with the happy run. Other scenarios are handler-dependent; do not assume every named scenario alters every chapter.

- The stale update returns 409 and leaves the newer value intact.
- Document a reconciliation policy rather than blindly retrying the old value.

![Chapter 17: Budget exhaustion and explicit failure for Shared State, Blackboard, and Collaborative Agents](../screenshots/chapters/ch17-shared-state/04-budget-boundary.png)

**Figure CH17-budget - Budget exhaustion and explicit failure.** Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Compare this terminal result with the successful run. The one-step budget must stop execution with BUDGET_EXHAUSTED; this figure does not demonstrate every other chapter failure scenario.

[Captured execution envelope](../screenshots/chapters/ch17-shared-state/04-budget-boundary.json) (trace `e42e285cd25d2d683c96d835373d356d`).

Required PRD proof: Concurrency and invariant tests detect lost updates and conflicting ownership; document storage consistency assumptions.

## Transfer and exit checklist

Design collaboration boundaries and decide what should never be shared between agents.

- [ ] I can explain the simpler alternative.
- [ ] I retained successful and failure evidence, with mode, trace, and version.
- [ ] I completed the practical milestone and can explain each acceptance criterion.
- [ ] I distinguished implemented behavior from illustrative architecture.
- [ ] I completed at least seven chapter questions and reviewed the explanations.

## Check your understanding and review the explanation

![Chapter 17: Check your understanding for Shared State, Blackboard, and Collaborative Agents](../screenshots/chapters/ch17-shared-state/05-understanding.png)

**Figure CH17-understanding - Check your understanding.** Chapter-specific understanding check: 7 questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.

**What to notice:** Attempt the chapter questions before reading the feedback. Explain your reasoning and relate it to the practical milestone rather than memorizing the selected option.

![Chapter 17: Answer feedback and explanation for Shared State, Blackboard, and Collaborative Agents](../screenshots/chapters/ch17-shared-state/06-answer-explanation.png)

**Figure CH17-answer-explanation - Answer feedback and explanation.** Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.

**What to notice:** Read why the first submitted answer is correct or incorrect. The capture leaves the other questions unanswered; it is an explanation example, not a completed assessment or mastery score.

## Code, tests, and figure shortlist

Implementation: [backend/app/runtime.py](../../backend/app/runtime.py).

Regression surface: [backend/tests/test_boundaries.py](../../backend/tests/test_boundaries.py). Test presence is traceability, not proof that the current checkout passed. Run tests as described in the [quickstart](quickstart.md).

- [implementation](../screenshots/chapters/ch17-shared-state/02-implementation.png): Components, implementation slices, formula, and practical example. Algorithm: UPDATE WHERE version = expected. Invariant: next_version = expected + 1.
- [happy](../screenshots/chapters/ch17-shared-state/03-happy-path.png): Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.
- [budget](../screenshots/chapters/ch17-shared-state/04-budget-boundary.png): Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

Editorial selection is pending. Add numbered callouts and verify legibility at the final print size. Preserve a text explanation of what the figure proves. See the [figure policy](editorial.md).
