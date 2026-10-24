# Chapter 19: Identity, Authorization, and Trust Boundaries

Companion 1.1.0-book-preview.priority-fixes.1. Local uncommitted publication-fixes candidate; not an assertion of production readiness. Retained screenshot counters describe the baseline, not the corrected failed-run phase ledger. See [current answer-policy scope](../../README.md#model-mode-deterministic-or-azure-openai).

Figures captured 2026-10-20T17:21:21.456Z from the deterministic companion with synthetic data. [Chapter screenshot atlas](../screenshots/chapters/ch19-agent-authorization/index.md). Stable figure IDs are not final print numbering.

## Prerequisites and learning outcomes

Prerequisites: CH03, CH10, CH11.

- Enforce least privilege and tenant-scoped authorization independently of model-generated intent.
- Enforce verified principal/resource/action decisions at the policy enforcement point independently of model intent.
- Demonstrate the milestone and explain the trade-off against the simpler baseline.

## Incident and mental model

An agent asks a tool to access a resource outside the user's authorized scope, and the tool trusts a tenant field supplied in the prompt.

Predict the failed assumption before running the lab. Draw the components: Identity verifier -> Claims mapper -> Policy decision point -> Enforcement point -> Resource adapter -> Audit sink.

![Chapter 19: Incident and chapter orientation for Identity, Authorization, and Trust Boundaries](../screenshots/chapters/ch19-agent-authorization/01-overview.png)

**Figure CH19-overview - Incident and chapter orientation.** Chapter 19: Agent authorization. The incident and mental model introduce least privilege.

**What to notice:** Start with the incident and learning outcome. Explain why the simpler baseline (Server-derived identity and least-privilege policy checks) is worth considering before running the lab.

## Architectural decision: why not the simpler solution?

| Decision field | Chapter-specific reasoning |
|---|---|
| Simpler baseline | Server-derived identity and least-privilege policy checks |
| Increment justified when | Enforce principal/action/resource authorization at the effect boundary, independently of model output. |
| Cost / trade-off | Central policy improves consistency but must cover every execution path. |
| Revisit trigger | Replace local demo tokens before real users, tenants, or external exposure. |

![Chapter 19: Learning contract and architectural decision for Identity, Authorization, and Trust Boundaries](../screenshots/chapters/ch19-agent-authorization/07-learning-contract.png)

**Figure CH19-learning-contract - Learning contract and architectural decision.** Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.

**What to notice:** Compare the decision and acceptance criteria with the running implementation. In particular: Demo tokens are public local-lab values, not enterprise identity or production authentication.

## Implementation disclosure

**Runs today:** Fixed synthetic bearer principals and tenant/role checks reject reader publication with no side effect.

**Not established:** Demo tokens are public local-lab values, not enterprise identity or production authentication.

Default chat extraction, hashed embeddings, and role proposals are deterministic. Azure chat is optional. Code Explained snippets are illustrative sketches; use the implementation links below for literal code. A diagram may show a design option rather than an active dependency.

![Chapter 19: Components, algorithm, and implementation boundary for Identity, Authorization, and Trust Boundaries](../screenshots/chapters/ch19-agent-authorization/02-implementation.png)

**Figure CH19-implementation - Components, algorithm, and implementation boundary.** Components, implementation slices, formula, and practical example. Algorithm: identity → tenant → ACL → action. Invariant: deny ⇒ no side_effect.

**What to notice:** Follow the component responsibilities (Identity verifier -> Claims mapper -> Policy decision point -> Enforcement point -> Resource adapter -> Audit sink), then inspect the displayed algorithm and invariant. Illustrative designs are not proof that every pictured dependency is active.

## Runnable milestone

Attempt the write as a reader and compare publication counts before and after; inspect approval requirements as an administrator.

Start the full stack using the [quickstart](quickstart.md), then open [chapter 19](http://localhost:8080/#/chapters/19). The UI defaults to the synthetic objective `expense policy`.

```bash
curl --fail-with-body http://localhost:8080/api/labs/19/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"expense policy","scenario":"happy","max_steps":8}'
```

Expected contract: HTTP 200 containing a terminal envelope, not merely an HTTP acknowledgement. For this synthetic happy objective in deterministic mode, expect `status=completed`; validate the actual result and evidence rather than copying a sample trace id.

![Chapter 19: Successful execution and evidence for Identity, Authorization, and Trust Boundaries](../screenshots/chapters/ch19-agent-authorization/03-happy-path.png)

**Figure CH19-happy - Successful execution and evidence.** Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Inspect the input objective (`expense policy`), completed envelope, outputs, and any original citations. A successful synthetic execution is not proof of the entire PRD or live-model quality.

[Captured execution envelope](../screenshots/chapters/ch19-agent-authorization/03-happy-path.json) (trace `afd7d2f5c742fa507a1c0a84421e6140`).

## Failure experiment and proof

Repeat with `scenario=budget`. The runtime forces a one-step budget and must return `status=failed` and `reason_code=BUDGET_EXHAUSTED`. Capture the exact envelope and compare it with the happy run. Other scenarios are handler-dependent; do not assume every named scenario alters every chapter.

- Reader denial creates no publication.
- Explain why an approval must bind exact content, parameters, principal, and version.

![Chapter 19: Budget exhaustion and explicit failure for Identity, Authorization, and Trust Boundaries](../screenshots/chapters/ch19-agent-authorization/04-budget-boundary.png)

**Figure CH19-budget - Budget exhaustion and explicit failure.** Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Compare this terminal result with the successful run. The one-step budget must stop execution with BUDGET_EXHAUSTED; this figure does not demonstrate every other chapter failure scenario.

[Captured execution envelope](../screenshots/chapters/ch19-agent-authorization/04-budget-boundary.json) (trace `97acc4578de08bd893964b18f23eee7e`).

Required PRD proof: Negative tests demonstrate unauthorized actions do not occur. Diagrams show identity verification and enforcement separately from model output.

## Transfer and exit checklist

Create an identity/action/resource policy matrix and review its trust assumptions.

- [ ] I can explain the simpler alternative.
- [ ] I retained successful and failure evidence, with mode, trace, and version.
- [ ] I completed the practical milestone and can explain each acceptance criterion.
- [ ] I distinguished implemented behavior from illustrative architecture.
- [ ] I completed at least seven chapter questions and reviewed the explanations.

## Check your understanding and review the explanation

![Chapter 19: Check your understanding for Identity, Authorization, and Trust Boundaries](../screenshots/chapters/ch19-agent-authorization/05-understanding.png)

**Figure CH19-understanding - Check your understanding.** Chapter-specific understanding check: 7 questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.

**What to notice:** Attempt the chapter questions before reading the feedback. Explain your reasoning and relate it to the practical milestone rather than memorizing the selected option.

![Chapter 19: Answer feedback and explanation for Identity, Authorization, and Trust Boundaries](../screenshots/chapters/ch19-agent-authorization/06-answer-explanation.png)

**Figure CH19-answer-explanation - Answer feedback and explanation.** Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.

**What to notice:** Read why the first submitted answer is correct or incorrect. The capture leaves the other questions unanswered; it is an explanation example, not a completed assessment or mastery score.

## Code, tests, and figure shortlist

Implementation: [backend/app/core.py](../../backend/app/core.py), [backend/app/tools.py](../../backend/app/tools.py).

Regression surface: [backend/tests/test_boundaries.py](../../backend/tests/test_boundaries.py). Test presence is traceability, not proof that the current checkout passed. Run tests as described in the [quickstart](quickstart.md).

- [implementation](../screenshots/chapters/ch19-agent-authorization/02-implementation.png): Components, implementation slices, formula, and practical example. Algorithm: identity → tenant → ACL → action. Invariant: deny ⇒ no side_effect.
- [happy](../screenshots/chapters/ch19-agent-authorization/03-happy-path.png): Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.
- [budget](../screenshots/chapters/ch19-agent-authorization/04-budget-boundary.png): Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

Editorial selection is pending. Add numbered callouts and verify legibility at the final print size. Preserve a text explanation of what the figure proves. See the [figure policy](editorial.md).
