# Chapter 14: Sequential, Parallel, and Fan-Out/Fan-In Workflows

Companion 1.1.0-book-preview.priority-fixes.1. Local uncommitted publication-fixes candidate; not an assertion of production readiness. Retained screenshot counters describe the baseline, not the corrected failed-run phase ledger. See [current answer-policy scope](../../README.md#model-mode-deterministic-or-azure-openai).

Figures captured 2026-10-20T17:21:21.456Z from the deterministic companion with synthetic data. [Chapter screenshot atlas](../screenshots/chapters/ch14-workflow-patterns/index.md). Stable figure IDs are not final print numbering.

## Prerequisites and learning outcomes

Prerequisites: CH04, CH06.

- Choose sequential or parallel execution based on dependency structure, latency, cost, consistency, and failure handling.
- Model task dependencies, bounded parallelism, deadlines, cancellation, partial results, and conflict resolution.
- Demonstrate the milestone and explain the trade-off against the simpler baseline.

## Incident and mental model

Parallel workers finish at different times; one fails and another returns conflicting evidence.

Predict the failed assumption before running the lab. Draw the components: Workflow graph -> Scheduler -> Bounded worker pool -> Aggregator -> Cancellation manager -> Conflict resolver.

![Chapter 14: Incident and chapter orientation for Sequential, Parallel, and Fan-Out/Fan-In Workflows](../screenshots/chapters/ch14-workflow-patterns/01-overview.png)

**Figure CH14-overview - Incident and chapter orientation.** Chapter 14: Workflow patterns. The incident and mental model introduce dependency-aware orchestration.

**What to notice:** Start with the incident and learning outcome. Explain why the simpler baseline (Sequential independent function calls) is worth considering before running the lab.

## Architectural decision: why not the simpler solution?

| Decision field | Chapter-specific reasoning |
|---|---|
| Simpler baseline | Sequential independent function calls |
| Increment justified when | Parallelize only independent work; use Temporal separately for durable cross-process orchestration. |
| Cost / trade-off | Concurrency adds tail-latency, cancellation, and aggregation concerns; durability adds replay contracts. |
| Revisit trigger | A task must survive worker/process restarts or perform approved external side effects. |

![Chapter 14: Learning contract and architectural decision for Sequential, Parallel, and Fan-Out/Fan-In Workflows](../screenshots/chapters/ch14-workflow-patterns/07-learning-contract.png)

**Figure CH14-learning-contract - Learning contract and architectural decision.** Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.

**What to notice:** Compare the decision and acceptance criteria with the running implementation. In particular: The chapter subtotal comparison itself is not a Temporal workflow or a distributed load benchmark.

## Implementation disclosure

**Runs today:** The lab compares equal sequential/thread-pool subtotals; the Workflows surface runs a separate real Temporal capstone.

**Not established:** The chapter subtotal comparison itself is not a Temporal workflow or a distributed load benchmark.

Default chat extraction, hashed embeddings, and role proposals are deterministic. Azure chat is optional. Code Explained snippets are illustrative sketches; use the implementation links below for literal code. A diagram may show a design option rather than an active dependency.

![Chapter 14: Components, algorithm, and implementation boundary for Sequential, Parallel, and Fan-Out/Fan-In Workflows](../screenshots/chapters/ch14-workflow-patterns/02-implementation.png)

**Figure CH14-implementation - Components, algorithm, and implementation boundary.** Components, implementation slices, formula, and practical example. Algorithm: DAG scheduling and deterministic merge. Invariant: fanout ≤ 2.

**What to notice:** Follow the component responsibilities (Workflow graph -> Scheduler -> Bounded worker pool -> Aggregator -> Cancellation manager -> Conflict resolver), then inspect the displayed algorithm and invariant. Illustrative designs are not proof that every pictured dependency is active.

## Runnable milestone

Verify sequential and parallel totals, then start a real workflow and inspect its durable history.

Start the full stack using the [quickstart](quickstart.md), then open [chapter 14](http://localhost:8080/#/chapters/14). The UI defaults to the synthetic objective `expense policy`.

```bash
curl --fail-with-body http://localhost:8080/api/labs/14/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"expense policy","scenario":"happy","max_steps":8}'
```

Expected contract: HTTP 200 containing a terminal envelope, not merely an HTTP acknowledgement. For this synthetic happy objective in deterministic mode, expect `status=completed`; validate the actual result and evidence rather than copying a sample trace id.

![Chapter 14: Successful execution and evidence for Sequential, Parallel, and Fan-Out/Fan-In Workflows](../screenshots/chapters/ch14-workflow-patterns/03-happy-path.png)

**Figure CH14-happy - Successful execution and evidence.** Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Inspect the input objective (`expense policy`), completed envelope, outputs, and any original citations. A successful synthetic execution is not proof of the entire PRD or live-model quality.

[Captured execution envelope](../screenshots/chapters/ch14-workflow-patterns/03-happy-path.json) (trace `188210999e288af4fecb28a2a84be7f8`).

## Failure experiment and proof

Repeat with `scenario=budget`. The runtime forces a one-step budget and must return `status=failed` and `reason_code=BUDGET_EXHAUSTED`. Capture the exact envelope and compare it with the happy run. Other scenarios are handler-dependent; do not assume every named scenario alters every chapter.

- Equal outputs are established independently of timing.
- Do not claim speedup without repeated measurements; a workflow start acknowledgement is not completion.

![Chapter 14: Budget exhaustion and explicit failure for Sequential, Parallel, and Fan-Out/Fan-In Workflows](../screenshots/chapters/ch14-workflow-patterns/04-budget-boundary.png)

**Figure CH14-budget - Budget exhaustion and explicit failure.** Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Compare this terminal result with the successful run. The one-step budget must stop execution with BUDGET_EXHAUSTED; this figure does not demonstrate every other chapter failure scenario.

[Captured execution envelope](../screenshots/chapters/ch14-workflow-patterns/04-budget-boundary.json) (trace `57c37baca066a4d0479bd2e58d3cdad3`).

Required PRD proof: Compare sequential and parallel variants under controlled workloads; report tail latency and partial-failure behavior only after execution.

## Transfer and exit checklist

Draw a dependency graph and identify which operations can safely run in parallel.

- [ ] I can explain the simpler alternative.
- [ ] I retained successful and failure evidence, with mode, trace, and version.
- [ ] I completed the practical milestone and can explain each acceptance criterion.
- [ ] I distinguished implemented behavior from illustrative architecture.
- [ ] I completed at least seven chapter questions and reviewed the explanations.

## Check your understanding and review the explanation

![Chapter 14: Check your understanding for Sequential, Parallel, and Fan-Out/Fan-In Workflows](../screenshots/chapters/ch14-workflow-patterns/05-understanding.png)

**Figure CH14-understanding - Check your understanding.** Chapter-specific understanding check: 7 questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.

**What to notice:** Attempt the chapter questions before reading the feedback. Explain your reasoning and relate it to the practical milestone rather than memorizing the selected option.

![Chapter 14: Answer feedback and explanation for Sequential, Parallel, and Fan-Out/Fan-In Workflows](../screenshots/chapters/ch14-workflow-patterns/06-answer-explanation.png)

**Figure CH14-answer-explanation - Answer feedback and explanation.** Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.

**What to notice:** Read why the first submitted answer is correct or incorrect. The capture leaves the other questions unanswered; it is an explanation example, not a completed assessment or mastery score.

## Code, tests, and figure shortlist

Implementation: [backend/app/runtime.py](../../backend/app/runtime.py), [backend/app/integrations.py](../../backend/app/integrations.py).

Regression surface: [backend/tests/test_integrations.py](../../backend/tests/test_integrations.py). Test presence is traceability, not proof that the current checkout passed. Run tests as described in the [quickstart](quickstart.md).

- [implementation](../screenshots/chapters/ch14-workflow-patterns/02-implementation.png): Components, implementation slices, formula, and practical example. Algorithm: DAG scheduling and deterministic merge. Invariant: fanout ≤ 2.
- [happy](../screenshots/chapters/ch14-workflow-patterns/03-happy-path.png): Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.
- [budget](../screenshots/chapters/ch14-workflow-patterns/04-budget-boundary.png): Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

Editorial selection is pending. Add numbered callouts and verify legibility at the final print size. Preserve a text explanation of what the figure proves. See the [figure policy](editorial.md).
