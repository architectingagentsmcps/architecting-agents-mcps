# Chapter 10: Tool Contracts and Capability Discovery

Companion 1.1.0-book-preview.priority-fixes.1. Local uncommitted publication-fixes candidate; not an assertion of production readiness. Retained screenshot counters describe the baseline, not the corrected failed-run phase ledger. See [current answer-policy scope](../../README.md#model-mode-deterministic-or-azure-openai).

Figures captured 2026-10-20T17:21:21.456Z from the deterministic companion with synthetic data. [Chapter screenshot atlas](../screenshots/chapters/ch10-tool-registry/index.md). Stable figure IDs are not final print numbering.

## Prerequisites and learning outcomes

Prerequisites: CH03.

- Design a discoverable, versioned tool registry with schemas, ownership, risk classification, and compatibility rules.
- Create a versioned registry that binds advertised capability metadata to the actual executor and owner.
- Demonstrate the milestone and explain the trade-off against the simpler baseline.

## Incident and mental model

Tool descriptions drift from implementation and an agent calls a capability with incompatible arguments.

Predict the failed assumption before running the lab. Draw the components: Registry catalog -> Schema validator -> Version resolver -> Risk classifier -> Executor binding -> Health state.

![Chapter 10: Incident and chapter orientation for Tool Contracts and Capability Discovery](../screenshots/chapters/ch10-tool-registry/01-overview.png)

**Figure CH10-overview - Incident and chapter orientation.** Chapter 10: Tool registry. The incident and mental model introduce versioned capability.

**What to notice:** Start with the incident and learning outcome. Explain why the simpler baseline (A small explicit tool allowlist) is worth considering before running the lab.

## Architectural decision: why not the simpler solution?

| Decision field | Chapter-specific reasoning |
|---|---|
| Simpler baseline | A small explicit tool allowlist |
| Increment justified when | Introduce descriptors and version negotiation when multiple callers need stable tool contracts. |
| Cost / trade-off | A registry improves discovery but creates lifecycle, compatibility, and policy obligations. |
| Revisit trigger | A new tool version changes arguments, effects, or required authority. |

![Chapter 10: Learning contract and architectural decision for Tool Contracts and Capability Discovery](../screenshots/chapters/ch10-tool-registry/07-learning-contract.png)

**Figure CH10-learning-contract - Learning contract and architectural decision.** Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.

**What to notice:** Compare the decision and acceptance criteria with the running implementation. In particular: The lab's unknown-version field illustrates an error contract; it is not a live version-negotiation service.

## Implementation disclosure

**Runs today:** The registry exposes typed descriptors, risk metadata, and enforced invocation validation.

**Not established:** The lab's unknown-version field illustrates an error contract; it is not a live version-negotiation service.

Default chat extraction, hashed embeddings, and role proposals are deterministic. Azure chat is optional. Code Explained snippets are illustrative sketches; use the implementation links below for literal code. A diagram may show a design option rather than an active dependency.

![Chapter 10: Components, algorithm, and implementation boundary for Tool Contracts and Capability Discovery](../screenshots/chapters/ch10-tool-registry/02-implementation.png)

**Figure CH10-implementation - Components, algorithm, and implementation boundary.** Components, implementation slices, formula, and practical example. Algorithm: schema-version resolution. Invariant: advertised_schema = executor_schema.

**What to notice:** Follow the component responsibilities (Registry catalog -> Schema validator -> Version resolver -> Risk classifier -> Executor binding -> Health state), then inspect the displayed algorithm and invariant. Illustrative designs are not proof that every pictured dependency is active.

## Runnable milestone

Inspect descriptors, invoke a safe tool, and reject an unknown name or invalid argument object.

Start the full stack using the [quickstart](quickstart.md), then open [chapter 10](http://localhost:8080/#/chapters/10). The UI defaults to the synthetic objective `expense policy`.

```bash
curl --fail-with-body http://localhost:8080/api/labs/10/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"expense policy","scenario":"happy","max_steps":8}'
```

Expected contract: HTTP 200 containing a terminal envelope, not merely an HTTP acknowledgement. For this synthetic happy objective in deterministic mode, expect `status=completed`; validate the actual result and evidence rather than copying a sample trace id.

![Chapter 10: Successful execution and evidence for Tool Contracts and Capability Discovery](../screenshots/chapters/ch10-tool-registry/03-happy-path.png)

**Figure CH10-happy - Successful execution and evidence.** Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Inspect the input objective (`expense policy`), completed envelope, outputs, and any original citations. A successful synthetic execution is not proof of the entire PRD or live-model quality.

[Captured execution envelope](../screenshots/chapters/ch10-tool-registry/03-happy-path.json) (trace `a78d719e2ed5a50ce1696b15fe723261`).

## Failure experiment and proof

Repeat with `scenario=budget`. The runtime forces a one-step budget and must return `status=failed` and `reason_code=BUDGET_EXHAUSTED`. Capture the exact envelope and compare it with the happy run. Other scenarios are handler-dependent; do not assume every named scenario alters every chapter.

- Distinguish descriptor discovery from execution permission.
- Write a compatibility rule for a proposed breaking tool change.

![Chapter 10: Budget exhaustion and explicit failure for Tool Contracts and Capability Discovery](../screenshots/chapters/ch10-tool-registry/04-budget-boundary.png)

**Figure CH10-budget - Budget exhaustion and explicit failure.** Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Compare this terminal result with the successful run. The one-step budget must stop execution with BUDGET_EXHAUSTED; this figure does not demonstrate every other chapter failure scenario.

[Captured execution envelope](../screenshots/chapters/ch10-tool-registry/04-budget-boundary.json) (trace `d91cbc480377210a589474323e54dfff`).

Required PRD proof: Registry tests reject ambiguity and expose compatibility failures before invocation.

## Transfer and exit checklist

Design a tool catalog and deprecation policy for a small service estate.

- [ ] I can explain the simpler alternative.
- [ ] I retained successful and failure evidence, with mode, trace, and version.
- [ ] I completed the practical milestone and can explain each acceptance criterion.
- [ ] I distinguished implemented behavior from illustrative architecture.
- [ ] I completed at least seven chapter questions and reviewed the explanations.

## Check your understanding and review the explanation

![Chapter 10: Check your understanding for Tool Contracts and Capability Discovery](../screenshots/chapters/ch10-tool-registry/05-understanding.png)

**Figure CH10-understanding - Check your understanding.** Chapter-specific understanding check: 7 questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.

**What to notice:** Attempt the chapter questions before reading the feedback. Explain your reasoning and relate it to the practical milestone rather than memorizing the selected option.

![Chapter 10: Answer feedback and explanation for Tool Contracts and Capability Discovery](../screenshots/chapters/ch10-tool-registry/06-answer-explanation.png)

**Figure CH10-answer-explanation - Answer feedback and explanation.** Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.

**What to notice:** Read why the first submitted answer is correct or incorrect. The capture leaves the other questions unanswered; it is an explanation example, not a completed assessment or mastery score.

## Code, tests, and figure shortlist

Implementation: [backend/app/tools.py](../../backend/app/tools.py).

Regression surface: [backend/tests/test_boundaries.py](../../backend/tests/test_boundaries.py). Test presence is traceability, not proof that the current checkout passed. Run tests as described in the [quickstart](quickstart.md).

- [implementation](../screenshots/chapters/ch10-tool-registry/02-implementation.png): Components, implementation slices, formula, and practical example. Algorithm: schema-version resolution. Invariant: advertised_schema = executor_schema.
- [happy](../screenshots/chapters/ch10-tool-registry/03-happy-path.png): Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.
- [budget](../screenshots/chapters/ch10-tool-registry/04-budget-boundary.png): Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

Editorial selection is pending. Add numbered callouts and verify legibility at the final print size. Preserve a text explanation of what the figure proves. See the [figure policy](editorial.md).
