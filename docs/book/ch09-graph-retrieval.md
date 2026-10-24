# Chapter 9: Knowledge Graphs and GraphRAG

Companion 1.1.0-book-preview.priority-fixes.1. Local uncommitted publication-fixes candidate; not an assertion of production readiness. Retained screenshot counters describe the baseline, not the corrected failed-run phase ledger. See [current answer-policy scope](../../README.md#model-mode-deterministic-or-azure-openai).

Figures captured 2026-10-20T17:21:21.456Z from the deterministic companion with synthetic data. [Chapter screenshot atlas](../screenshots/chapters/ch09-graph-retrieval/index.md). Stable figure IDs are not final print numbering.

## Prerequisites and learning outcomes

Prerequisites: CH08.

- Determine when entity relationships and multi-hop traversal improve on vector-only retrieval enough to justify added complexity.
- Justify graph retrieval only when relationships and multi-hop reasoning improve measured outcomes enough to offset curation cost.
- Demonstrate the milestone and explain the trade-off against the simpler baseline.

## Incident and mental model

Vector search retrieves related terms but misses a relationship connecting a system, owner, and incident.

Predict the failed assumption before running the lab. Draw the components: Entity resolver -> Graph schema -> Graph store adapter -> Bounded traversal -> Fusion/reranking -> Evaluation set.

![Chapter 9: Incident and chapter orientation for Knowledge Graphs and GraphRAG](../screenshots/chapters/ch09-graph-retrieval/01-overview.png)

**Figure CH09-overview - Incident and chapter orientation.** Chapter 9: Graph retrieval. The incident and mental model introduce multi-hop evidence.

**What to notice:** Start with the incident and learning outcome. Explain why the simpler baseline (Direct lookup or a scoped relational join) is worth considering before running the lab.

## Architectural decision: why not the simpler solution?

| Decision field | Chapter-specific reasoning |
|---|---|
| Simpler baseline | Direct lookup or a scoped relational join |
| Increment justified when | Use a graph when a bounded relationship traversal answers a real question. |
| Cost / trade-off | Graphs add provenance and traversal complexity; they do not repair unreliable relationships. |
| Revisit trigger | Tasks require relationship types or inference beyond the current depends_on edges. |

![Chapter 9: Learning contract and architectural decision for Knowledge Graphs and GraphRAG](../screenshots/chapters/ch09-graph-retrieval/07-learning-contract.png)

**Figure CH09-learning-contract - Learning contract and architectural decision.** Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.

**What to notice:** Compare the decision and acceptance criteria with the running implementation. In particular: There is no LLM entity extraction, graph database, or automatic relationship discovery.

## Implementation disclosure

**Runs today:** Explicit provenance-bound edges support tenant-scoped, bounded breadth-first traversal.

**Not established:** There is no LLM entity extraction, graph database, or automatic relationship discovery.

Default chat extraction, hashed embeddings, and role proposals are deterministic. Azure chat is optional. Code Explained snippets are illustrative sketches; use the implementation links below for literal code. A diagram may show a design option rather than an active dependency.

![Chapter 9: Components, algorithm, and implementation boundary for Knowledge Graphs and GraphRAG](../screenshots/chapters/ch09-graph-retrieval/02-implementation.png)

**Figure CH09-implementation - Components, algorithm, and implementation boundary.** Components, implementation slices, formula, and practical example. Algorithm: bounded breadth-first traversal. Invariant: nodes ≤ node_budget.

**What to notice:** Follow the component responsibilities (Entity resolver -> Graph schema -> Graph store adapter -> Bounded traversal -> Fusion/reranking -> Evaluation set), then inspect the displayed algorithm and invariant. Illustrative designs are not proof that every pictured dependency is active.

## Runnable milestone

Follow Atlas to Ledger to Database; compare one-hop and two-hop graph requests.

Start the full stack using the [quickstart](quickstart.md), then open [chapter 9](http://localhost:8080/#/chapters/9). The UI defaults to the synthetic objective `Atlas dependencies`.

```bash
curl --fail-with-body http://localhost:8080/api/labs/9/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"Atlas dependencies","scenario":"happy","max_steps":8}'
```

Expected contract: HTTP 200 containing a terminal envelope, not merely an HTTP acknowledgement. For this synthetic happy objective in deterministic mode, expect `status=completed`; validate the actual result and evidence rather than copying a sample trace id.

![Chapter 9: Successful execution and evidence for Knowledge Graphs and GraphRAG](../screenshots/chapters/ch09-graph-retrieval/03-happy-path.png)

**Figure CH09-happy - Successful execution and evidence.** Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Inspect the input objective (`Atlas dependencies`), completed envelope, outputs, and any original citations. A successful synthetic execution is not proof of the entire PRD or live-model quality.

[Captured execution envelope](../screenshots/chapters/ch09-graph-retrieval/03-happy-path.json) (trace `cd9610a2c00126bcf6a1edf534c2f9e1`).

## Failure experiment and proof

Repeat with `scenario=budget`. The runtime forces a one-step budget and must return `status=failed` and `reason_code=BUDGET_EXHAUSTED`. Capture the exact envelope and compare it with the happy run. Other scenarios are handler-dependent; do not assume every named scenario alters every chapter.

- Retain edge provenance and traversal bounds.
- Explain why an inferred edge must not be presented as an observed fact.

![Chapter 9: Budget exhaustion and explicit failure for Knowledge Graphs and GraphRAG](../screenshots/chapters/ch09-graph-retrieval/04-budget-boundary.png)

**Figure CH09-budget - Budget exhaustion and explicit failure.** Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Compare this terminal result with the successful run. The one-step budget must stop execution with BUDGET_EXHAUSTED; this figure does not demonstrate every other chapter failure scenario.

[Captured execution envelope](../screenshots/chapters/ch09-graph-retrieval/04-budget-boundary.json) (trace `24a20393996d4d657d1d7423126b9a44`).

Required PRD proof: Compare fixed questions against vector-only and graph-assisted variants; report dataset limits and error cases.

## Transfer and exit checklist

Use a decision matrix to decide whether graph retrieval is warranted for a domain.

- [ ] I can explain the simpler alternative.
- [ ] I retained successful and failure evidence, with mode, trace, and version.
- [ ] I completed the practical milestone and can explain each acceptance criterion.
- [ ] I distinguished implemented behavior from illustrative architecture.
- [ ] I completed at least seven chapter questions and reviewed the explanations.

## Check your understanding and review the explanation

![Chapter 9: Check your understanding for Knowledge Graphs and GraphRAG](../screenshots/chapters/ch09-graph-retrieval/05-understanding.png)

**Figure CH09-understanding - Check your understanding.** Chapter-specific understanding check: 7 questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.

**What to notice:** Attempt the chapter questions before reading the feedback. Explain your reasoning and relate it to the practical milestone rather than memorizing the selected option.

![Chapter 9: Answer feedback and explanation for Knowledge Graphs and GraphRAG](../screenshots/chapters/ch09-graph-retrieval/06-answer-explanation.png)

**Figure CH09-answer-explanation - Answer feedback and explanation.** Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.

**What to notice:** Read why the first submitted answer is correct or incorrect. The capture leaves the other questions unanswered; it is an explanation example, not a completed assessment or mastery score.

## Code, tests, and figure shortlist

Implementation: [backend/app/knowledge.py](../../backend/app/knowledge.py).

Regression surface: [backend/tests/test_boundaries.py](../../backend/tests/test_boundaries.py). Test presence is traceability, not proof that the current checkout passed. Run tests as described in the [quickstart](quickstart.md).

- [implementation](../screenshots/chapters/ch09-graph-retrieval/02-implementation.png): Components, implementation slices, formula, and practical example. Algorithm: bounded breadth-first traversal. Invariant: nodes ≤ node_budget.
- [happy](../screenshots/chapters/ch09-graph-retrieval/03-happy-path.png): Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.
- [budget](../screenshots/chapters/ch09-graph-retrieval/04-budget-boundary.png): Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

Editorial selection is pending. Add numbered callouts and verify legibility at the final print size. Preserve a text explanation of what the figure proves. See the [figure policy](editorial.md).
