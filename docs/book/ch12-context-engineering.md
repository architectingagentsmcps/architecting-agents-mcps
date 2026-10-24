# Chapter 12: Context Engineering and Evidence-Based Answers

Companion 1.1.0-book-preview.priority-fixes.1. Local uncommitted publication-fixes candidate; not an assertion of production readiness. Retained screenshot counters describe the baseline, not the corrected failed-run phase ledger. See [current answer-policy scope](../../README.md#model-mode-deterministic-or-azure-openai).

Figures captured 2026-10-20T17:21:21.456Z from the deterministic companion with synthetic data. [Chapter screenshot atlas](../screenshots/chapters/ch12-context-engineering/index.md). Stable figure IDs are not final print numbering.

## Prerequisites and learning outcomes

Prerequisites: CH07, CH08, CH10, CH11.

- Construct bounded, prioritized context while preserving source provenance and treating retrieved/tool content as untrusted.
- Assemble bounded context while preserving provenance, trust level, freshness, tenant scope, and instruction/data separation.
- Demonstrate the milestone and explain the trade-off against the simpler baseline.

## Incident and mental model

The prompt grows beyond budget and an injected instruction in a document is placed beside trusted policy.

Predict the failed assumption before running the lab. Draw the components: Context planner -> Source ranker -> Token budget allocator -> Trust labeler -> Evidence validator.

![Chapter 12: Incident and chapter orientation for Context Engineering and Evidence-Based Answers](../screenshots/chapters/ch12-context-engineering/01-overview.png)

**Figure CH12-overview - Incident and chapter orientation.** Chapter 12: Context engineering. The incident and mental model introduce trust-aware context.

**What to notice:** Start with the incident and learning outcome. Explain why the simpler baseline (A small explicit context object) is worth considering before running the lab.

## Architectural decision: why not the simpler solution?

| Decision field | Chapter-specific reasoning |
|---|---|
| Simpler baseline | A small explicit context object |
| Increment justified when | Pack whole evidence chunks under a budget while preserving provenance and reporting omissions. |
| Cost / trade-off | Whole-chunk selection is explainable but can omit a useful large chunk. |
| Revisit trigger | A provider-specific token limit or measured evidence omission justifies a tokenizer or different packer. |

![Chapter 12: Learning contract and architectural decision for Context Engineering and Evidence-Based Answers](../screenshots/chapters/ch12-context-engineering/07-learning-contract.png)

**Figure CH12-learning-contract - Learning contract and architectural decision.** Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.

**What to notice:** Compare the decision and acceptance criteria with the running implementation. In particular: The estimate is not provider token accounting; retrieved text is not a system instruction.

## Implementation disclosure

**Runs today:** A score-ordered whole-chunk packer enforces an estimated word budget and lists omitted chunk ids.

**Not established:** The estimate is not provider token accounting; retrieved text is not a system instruction.

Default chat extraction, hashed embeddings, and role proposals are deterministic. Azure chat is optional. Code Explained snippets are illustrative sketches; use the implementation links below for literal code. A diagram may show a design option rather than an active dependency.

![Chapter 12: Components, algorithm, and implementation boundary for Context Engineering and Evidence-Based Answers](../screenshots/chapters/ch12-context-engineering/02-implementation.png)

**Figure CH12-implementation - Components, algorithm, and implementation boundary.** Components, implementation slices, formula, and practical example. Algorithm: priority packing with provenance. Invariant: Σ token_estimate ≤ budget.

**What to notice:** Follow the component responsibilities (Context planner -> Source ranker -> Token budget allocator -> Trust labeler -> Evidence validator), then inspect the displayed algorithm and invariant. Illustrative designs are not proof that every pictured dependency is active.

## Runnable milestone

Pack the same query with budgets 1 and 180, then compare selected and omitted evidence.

Start the full stack using the [quickstart](quickstart.md), then open [chapter 12](http://localhost:8080/#/chapters/12). The UI defaults to the synthetic objective `Atlas availability`.

```bash
curl --fail-with-body http://localhost:8080/api/labs/12/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"Atlas availability","scenario":"happy","max_steps":8}'
```

Expected contract: HTTP 200 containing a terminal envelope, not merely an HTTP acknowledgement. For this synthetic happy objective in deterministic mode, expect `status=completed`; validate the actual result and evidence rather than copying a sample trace id.

![Chapter 12: Successful execution and evidence for Context Engineering and Evidence-Based Answers](../screenshots/chapters/ch12-context-engineering/03-happy-path.png)

**Figure CH12-happy - Successful execution and evidence.** Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Inspect the input objective (`Atlas availability`), completed envelope, outputs, and any original citations. A successful synthetic execution is not proof of the entire PRD or live-model quality.

[Captured execution envelope](../screenshots/chapters/ch12-context-engineering/03-happy-path.json) (trace `9c84561315e814bff655c60033480a40`).

## Failure experiment and proof

Repeat with `scenario=budget`. The runtime forces a one-step budget and must return `status=failed` and `reason_code=BUDGET_EXHAUSTED`. Capture the exact envelope and compare it with the happy run. Other scenarios are handler-dependent; do not assume every named scenario alters every chapter.

- Estimated usage never exceeds the requested budget.
- Omitted evidence is explicit; no selected quote loses its provenance.

![Chapter 12: Budget exhaustion and explicit failure for Context Engineering and Evidence-Based Answers](../screenshots/chapters/ch12-context-engineering/04-budget-boundary.png)

**Figure CH12-budget - Budget exhaustion and explicit failure.** Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Compare this terminal result with the successful run. The one-step budget must stop execution with BUDGET_EXHAUSTED; this figure does not demonstrate every other chapter failure scenario.

[Captured execution envelope](../screenshots/chapters/ch12-context-engineering/04-budget-boundary.json) (trace `7ab029f7062a83e0b97849e90752858f`).

Required PRD proof: Tests validate budget and provenance rules; evaluation checks whether answer claims are supported by sources.

## Transfer and exit checklist

Design context ordering and truncation rules for a task with competing sources.

- [ ] I can explain the simpler alternative.
- [ ] I retained successful and failure evidence, with mode, trace, and version.
- [ ] I completed the practical milestone and can explain each acceptance criterion.
- [ ] I distinguished implemented behavior from illustrative architecture.
- [ ] I completed at least seven chapter questions and reviewed the explanations.

## Check your understanding and review the explanation

![Chapter 12: Check your understanding for Context Engineering and Evidence-Based Answers](../screenshots/chapters/ch12-context-engineering/05-understanding.png)

**Figure CH12-understanding - Check your understanding.** Chapter-specific understanding check: 7 questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.

**What to notice:** Attempt the chapter questions before reading the feedback. Explain your reasoning and relate it to the practical milestone rather than memorizing the selected option.

![Chapter 12: Answer feedback and explanation for Context Engineering and Evidence-Based Answers](../screenshots/chapters/ch12-context-engineering/06-answer-explanation.png)

**Figure CH12-answer-explanation - Answer feedback and explanation.** Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.

**What to notice:** Read why the first submitted answer is correct or incorrect. The capture leaves the other questions unanswered; it is an explanation example, not a completed assessment or mastery score.

## Code, tests, and figure shortlist

Implementation: [backend/app/knowledge.py](../../backend/app/knowledge.py).

Regression surface: [backend/tests/test_boundaries.py](../../backend/tests/test_boundaries.py). Test presence is traceability, not proof that the current checkout passed. Run tests as described in the [quickstart](quickstart.md).

- [implementation](../screenshots/chapters/ch12-context-engineering/02-implementation.png): Components, implementation slices, formula, and practical example. Algorithm: priority packing with provenance. Invariant: Σ token_estimate ≤ budget.
- [happy](../screenshots/chapters/ch12-context-engineering/03-happy-path.png): Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.
- [budget](../screenshots/chapters/ch12-context-engineering/04-budget-boundary.png): Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

Editorial selection is pending. Add numbered callouts and verify legibility at the final print size. Preserve a text explanation of what the figure proves. See the [figure policy](editorial.md).
