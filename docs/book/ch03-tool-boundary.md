# Chapter 3: The Model and Tool Boundary

Companion 1.1.0-book-preview.priority-fixes.1. Local uncommitted publication-fixes candidate; not an assertion of production readiness. Retained screenshot counters describe the baseline, not the corrected failed-run phase ledger. See [current answer-policy scope](../../README.md#model-mode-deterministic-or-azure-openai).

Figures captured 2026-10-20T17:21:21.456Z from the deterministic companion with synthetic data. [Chapter screenshot atlas](../screenshots/chapters/ch03-tool-boundary/index.md). Stable figure IDs are not final print numbering.

## Prerequisites and learning outcomes

Prerequisites: CH02.

- Separate model proposals from deterministic validation, authorization, execution, and normalized tool results.
- Make parsing, schema validation, identity, authorization, business validation, execution, and audit separate stages.
- Demonstrate the milestone and explain the trade-off against the simpler baseline.

## Incident and mental model

A model emits a destructive action with malformed arguments; the prototype forwards it directly to a tool.

Predict the failed assumption before running the lab. Draw the components: Model proposal -> Schema validator -> Identity verifier -> Policy enforcement point -> Tool executor -> Protected resource.

![Chapter 3: Incident and chapter orientation for The Model and Tool Boundary](../screenshots/chapters/ch03-tool-boundary/01-overview.png)

**Figure CH03-overview - Incident and chapter orientation.** Chapter 3: Tool boundary. The incident and mental model introduce proposal is not permission.

**What to notice:** Start with the incident and learning outcome. Explain why the simpler baseline (An allowlisted, typed local function) is worth considering before running the lab.

## Architectural decision: why not the simpler solution?

| Decision field | Chapter-specific reasoning |
|---|---|
| Simpler baseline | An allowlisted, typed local function |
| Increment justified when | Keep proposal parsing, authorization, and side-effect execution as separate gates. |
| Cost / trade-off | More checks add implementation work but prevent a valid JSON object from granting authority. |
| Revisit trigger | New resource types or external writes require explicit policy and idempotency contracts. |

![Chapter 3: Learning contract and architectural decision for The Model and Tool Boundary](../screenshots/chapters/ch03-tool-boundary/07-learning-contract.png)

**Figure CH03-learning-contract - Learning contract and architectural decision.** Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.

**What to notice:** Compare the decision and acceptance criteria with the running implementation. In particular: OPA and Cedar in teaching examples are design options, not installed policy engines.

## Implementation disclosure

**Runs today:** Typed registry invocation validates arguments and applies server-side policy.

**Not established:** OPA and Cedar in teaching examples are design options, not installed policy engines.

Default chat extraction, hashed embeddings, and role proposals are deterministic. Azure chat is optional. Code Explained snippets are illustrative sketches; use the implementation links below for literal code. A diagram may show a design option rather than an active dependency.

![Chapter 3: Components, algorithm, and implementation boundary for The Model and Tool Boundary](../screenshots/chapters/ch03-tool-boundary/02-implementation.png)

**Figure CH03-implementation - Components, algorithm, and implementation boundary.** Components, implementation slices, formula, and practical example. Algorithm: schema → policy → executor. Invariant: execute = valid ∧ authorized.

**What to notice:** Follow the component responsibilities (Model proposal -> Schema validator -> Identity verifier -> Policy enforcement point -> Tool executor -> Protected resource), then inspect the displayed algorithm and invariant. Illustrative designs are not proof that every pictured dependency is active.

## Runnable milestone

Invoke calculate with valid inputs, an extra field, and an unknown tool. Then attempt publish_report as a reader.

Start the full stack using the [quickstart](quickstart.md), then open [chapter 3](http://localhost:8080/#/chapters/3). The UI defaults to the synthetic objective `expense policy`.

```bash
curl --fail-with-body http://localhost:8080/api/labs/3/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"expense policy","scenario":"happy","max_steps":8}'
```

Expected contract: HTTP 200 containing a terminal envelope, not merely an HTTP acknowledgement. For this synthetic happy objective in deterministic mode, expect `status=completed`; validate the actual result and evidence rather than copying a sample trace id.

![Chapter 3: Successful execution and evidence for The Model and Tool Boundary](../screenshots/chapters/ch03-tool-boundary/03-happy-path.png)

**Figure CH03-happy - Successful execution and evidence.** Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Inspect the input objective (`expense policy`), completed envelope, outputs, and any original citations. A successful synthetic execution is not proof of the entire PRD or live-model quality.

[Captured execution envelope](../screenshots/chapters/ch03-tool-boundary/03-happy-path.json) (trace `7520b30111a4c898a3b1b66b1db7a3e1`).

## Failure experiment and proof

Repeat with `scenario=budget`. The runtime forces a one-step budget and must return `status=failed` and `reason_code=BUDGET_EXHAUSTED`. Capture the exact envelope and compare it with the happy run. Other scenarios are handler-dependent; do not assume every named scenario alters every chapter.

- Record successful calculation, schema rejection, unknown-tool rejection, and write denial separately.
- Verify denied execution creates no publication.

![Chapter 3: Budget exhaustion and explicit failure for The Model and Tool Boundary](../screenshots/chapters/ch03-tool-boundary/04-budget-boundary.png)

**Figure CH03-budget - Budget exhaustion and explicit failure.** Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Compare this terminal result with the successful run. The one-step budget must stop execution with BUDGET_EXHAUSTED; this figure does not demonstrate every other chapter failure scenario.

[Captured execution envelope](../screenshots/chapters/ch03-tool-boundary/04-budget-boundary.json) (trace `ed3ec69e5511643323ac9564b199801a`).

Required PRD proof: Negative contract tests demonstrate invalid proposals do not execute. Authorization tests remain separate from schema validation.

## Transfer and exit checklist

Create a tool contract and mark which checks belong in schema validation, authorization, and business logic.

- [ ] I can explain the simpler alternative.
- [ ] I retained successful and failure evidence, with mode, trace, and version.
- [ ] I completed the practical milestone and can explain each acceptance criterion.
- [ ] I distinguished implemented behavior from illustrative architecture.
- [ ] I completed at least seven chapter questions and reviewed the explanations.

## Check your understanding and review the explanation

![Chapter 3: Check your understanding for The Model and Tool Boundary](../screenshots/chapters/ch03-tool-boundary/05-understanding.png)

**Figure CH03-understanding - Check your understanding.** Chapter-specific understanding check: 7 questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.

**What to notice:** Attempt the chapter questions before reading the feedback. Explain your reasoning and relate it to the practical milestone rather than memorizing the selected option.

![Chapter 3: Answer feedback and explanation for The Model and Tool Boundary](../screenshots/chapters/ch03-tool-boundary/06-answer-explanation.png)

**Figure CH03-answer-explanation - Answer feedback and explanation.** Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.

**What to notice:** Read why the first submitted answer is correct or incorrect. The capture leaves the other questions unanswered; it is an explanation example, not a completed assessment or mastery score.

## Code, tests, and figure shortlist

Implementation: [backend/app/tools.py](../../backend/app/tools.py), [backend/app/schemas.py](../../backend/app/schemas.py).

Regression surface: [backend/tests/test_boundaries.py](../../backend/tests/test_boundaries.py). Test presence is traceability, not proof that the current checkout passed. Run tests as described in the [quickstart](quickstart.md).

- [implementation](../screenshots/chapters/ch03-tool-boundary/02-implementation.png): Components, implementation slices, formula, and practical example. Algorithm: schema → policy → executor. Invariant: execute = valid ∧ authorized.
- [happy](../screenshots/chapters/ch03-tool-boundary/03-happy-path.png): Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.
- [budget](../screenshots/chapters/ch03-tool-boundary/04-budget-boundary.png): Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

Editorial selection is pending. Add numbered callouts and verify legibility at the final print size. Preserve a text explanation of what the figure proves. See the [figure policy](editorial.md).
