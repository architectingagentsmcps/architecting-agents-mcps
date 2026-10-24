# Chapter 8: RAG as an Agent Capability

Companion 1.1.0-book-preview.priority-fixes.1. Local uncommitted publication-fixes candidate; not an assertion of production readiness. Retained screenshot counters describe the baseline, not the corrected failed-run phase ledger. See [current answer-policy scope](../../README.md#model-mode-deterministic-or-azure-openai).

Figures captured 2026-10-20T17:21:21.456Z from the deterministic companion with synthetic data. [Chapter screenshot atlas](../screenshots/chapters/ch08-rag-capability/index.md). Stable figure IDs are not final print numbering.

## Prerequisites and learning outcomes

Prerequisites: CH03, CH06.

- Build a retrieval-augmented generation capability with provenance, source citations, and measurable retrieval quality.
- Treat ingestion, access filtering, retrieval, reranking, context packing, citation, and answer evaluation as distinct subsystems.
- Demonstrate the milestone and explain the trade-off against the simpler baseline.

## Incident and mental model

An assistant gives a confident answer based on a semantically similar but irrelevant passage.

Predict the failed assumption before running the lab. Draw the components: Ingestion pipeline -> Retriever -> Optional reranker -> Context packer -> Citation validator -> Evaluation harness.

![Chapter 8: Incident and chapter orientation for RAG as an Agent Capability](../screenshots/chapters/ch08-rag-capability/01-overview.png)

**Figure CH08-overview - Incident and chapter orientation.** Chapter 8: RAG capability. The incident and mental model introduce evidence-grounded answer.

**What to notice:** Start with the incident and learning outcome. Explain why the simpler baseline (Scoped keyword search with original source text) is worth considering before running the lab.

## Architectural decision: why not the simpler solution?

| Decision field | Chapter-specific reasoning |
|---|---|
| Simpler baseline | Scoped keyword search with original source text |
| Increment justified when | Add answer generation only after retrieval, freshness, provenance, and authorization are correct. |
| Cost / trade-off | Generation improves presentation but introduces unsupported-output and provider risks. |
| Revisit trigger | Measured paraphrase failures justify evaluating a pretrained embedding model and reindexing. |

![Chapter 8: Learning contract and architectural decision for RAG as an Agent Capability](../screenshots/chapters/ch08-rag-capability/07-learning-contract.png)

**Figure CH08-learning-contract - Learning contract and architectural decision.** Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.

**What to notice:** Compare the decision and acceptance criteria with the running implementation. In particular: Hashed 64-dimensional vectors are not semantic embeddings; conflict detection recognizes a narrow grammar.

## Implementation disclosure

**Runs today:** ACL-filtered lexical/hashed-vector retrieval selects fresh latest-version chunks; extraction is local by default or Azure-backed when configured.

**Not established:** Hashed 64-dimensional vectors are not semantic embeddings; conflict detection recognizes a narrow grammar.

Default chat extraction, hashed embeddings, and role proposals are deterministic. Azure chat is optional. Code Explained snippets are illustrative sketches; use the implementation links below for literal code. A diagram may show a design option rather than an active dependency.

![Chapter 8: Components, algorithm, and implementation boundary for RAG as an Agent Capability](../screenshots/chapters/ch08-rag-capability/02-implementation.png)

**Figure CH08-implementation - Components, algorithm, and implementation boundary.** Components, implementation slices, formula, and practical example. Algorithm: ACL → latest → rank → freshness → extract. Invariant: score = .65 lexical + .35 cosine.

**What to notice:** Follow the component responsibilities (Ingestion pipeline -> Retriever -> Optional reranker -> Context packer -> Citation validator -> Evaluation harness), then inspect the displayed algorithm and invariant. Illustrative designs are not proof that every pictured dependency is active.

## Runnable milestone

Compare happy, stale, and conflict scenarios. Inspect each quote against its original source offsets.

Start the full stack using the [quickstart](quickstart.md), then open [chapter 8](http://localhost:8080/#/chapters/8). The UI defaults to the synthetic objective `Atlas availability`.

```bash
curl --fail-with-body http://localhost:8080/api/labs/8/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"Atlas availability","scenario":"happy","max_steps":8}'
```

Expected contract: HTTP 200 containing a terminal envelope, not merely an HTTP acknowledgement. For this synthetic happy objective in deterministic mode, expect `status=completed`; validate the actual result and evidence rather than copying a sample trace id.

![Chapter 8: Successful execution and evidence for RAG as an Agent Capability](../screenshots/chapters/ch08-rag-capability/03-happy-path.png)

**Figure CH08-happy - Successful execution and evidence.** Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Inspect the input objective (`Atlas availability`), completed envelope, outputs, and any original citations. A successful synthetic execution is not proof of the entire PRD or live-model quality.

[Captured execution envelope](../screenshots/chapters/ch08-rag-capability/03-happy-path.json) (trace `3e1838dcdb6ba9e9e3a5b54800913497`).

## Failure experiment and proof

Repeat with `scenario=budget`. The runtime forces a one-step budget and must return `status=failed` and `reason_code=BUDGET_EXHAUSTED`. Capture the exact envelope and compare it with the happy run. Other scenarios are handler-dependent; do not assume every named scenario alters every chapter.

- Happy returns supported evidence; stale/conflict cases do not invent an answer.
- Record retrieval misses separately from model-output failures.

![Chapter 8: Budget exhaustion and explicit failure for RAG as an Agent Capability](../screenshots/chapters/ch08-rag-capability/04-budget-boundary.png)

**Figure CH08-budget - Budget exhaustion and explicit failure.** Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Compare this terminal result with the successful run. The one-step budget must stop execution with BUDGET_EXHAUSTED; this figure does not demonstrate every other chapter failure scenario.

[Captured execution envelope](../screenshots/chapters/ch08-rag-capability/04-budget-boundary.json) (trace `5291d35b24ef29ee167a94c9e576dcae`).

Required PRD proof: Evaluate retrieval relevance, citation correctness, answer support, and abstention using versioned fixtures. Do not fabricate metrics.

## Transfer and exit checklist

Build a small evaluation set and define a source freshness policy.

- [ ] I can explain the simpler alternative.
- [ ] I retained successful and failure evidence, with mode, trace, and version.
- [ ] I completed the practical milestone and can explain each acceptance criterion.
- [ ] I distinguished implemented behavior from illustrative architecture.
- [ ] I completed at least seven chapter questions and reviewed the explanations.

## Check your understanding and review the explanation

![Chapter 8: Check your understanding for RAG as an Agent Capability](../screenshots/chapters/ch08-rag-capability/05-understanding.png)

**Figure CH08-understanding - Check your understanding.** Chapter-specific understanding check: 7 questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.

**What to notice:** Attempt the chapter questions before reading the feedback. Explain your reasoning and relate it to the practical milestone rather than memorizing the selected option.

![Chapter 8: Answer feedback and explanation for RAG as an Agent Capability](../screenshots/chapters/ch08-rag-capability/06-answer-explanation.png)

**Figure CH08-answer-explanation - Answer feedback and explanation.** Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.

**What to notice:** Read why the first submitted answer is correct or incorrect. The capture leaves the other questions unanswered; it is an explanation example, not a completed assessment or mastery score.

## Code, tests, and figure shortlist

Implementation: [backend/app/knowledge.py](../../backend/app/knowledge.py), [backend/app/models.py](../../backend/app/models.py).

Regression surface: [backend/tests/test_models.py](../../backend/tests/test_models.py). Test presence is traceability, not proof that the current checkout passed. Run tests as described in the [quickstart](quickstart.md).

- [implementation](../screenshots/chapters/ch08-rag-capability/02-implementation.png): Components, implementation slices, formula, and practical example. Algorithm: ACL → latest → rank → freshness → extract. Invariant: score = .65 lexical + .35 cosine.
- [happy](../screenshots/chapters/ch08-rag-capability/03-happy-path.png): Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.
- [budget](../screenshots/chapters/ch08-rag-capability/04-budget-boundary.png): Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

Editorial selection is pending. Add numbered callouts and verify legibility at the final print size. Preserve a text explanation of what the figure proves. See the [figure policy](editorial.md).
