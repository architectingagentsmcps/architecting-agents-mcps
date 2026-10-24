# Chapter 24: Enterprise Reference Architecture and Capstone

Companion 1.1.0-book-preview.priority-fixes.1. Local uncommitted publication-fixes candidate; not an assertion of production readiness. Retained screenshot counters describe the baseline, not the corrected failed-run phase ledger. See [current answer-policy scope](../../README.md#model-mode-deterministic-or-azure-openai).

Figures captured 2026-10-20T17:21:21.456Z from the deterministic companion with synthetic data. [Chapter screenshot atlas](../screenshots/chapters/ch24-enterprise-capstone/index.md). Stable figure IDs are not final print numbering.

## Prerequisites and learning outcomes

Prerequisites: CH01–CH23 (integrates every prior chapter).

- An integrated, reviewable release candidate plus an evidence pack.
- Integrate the reference architecture with explicit release, security, evaluation, observability, and recovery evidence.
- Demonstrate the milestone and explain the trade-off against the simpler baseline.

## Incident and mental model

A collection of individually successful labs is not an enterprise system. The capstone must demonstrate that contracts, identity, authorization, retrieval, MCP tools, orchestration, state, evaluation, resilience, telemetry, and deployment compose without silently weakening one another.

Predict the failed assumption before running the lab. Draw the components: API/gateway -> Identity/policy -> Orchestrator/runtime -> Tool/MCP adapters -> RAG/memory -> Evaluation gate -> Telemetry -> Deployment boundary.

![Chapter 24: Incident and chapter orientation for Enterprise Reference Architecture and Capstone](../screenshots/chapters/ch24-enterprise-capstone/01-overview.png)

**Figure CH24-overview - Incident and chapter orientation.** Chapter 24: Enterprise capstone. The incident and mental model introduce integrated evidence.

**What to notice:** Start with the incident and learning outcome. Explain why the simpler baseline (The smallest evidence-backed end-to-end workflow) is worth considering before running the lab.

## Architectural decision: why not the simpler solution?

| Decision field | Chapter-specific reasoning |
|---|---|
| Simpler baseline | The smallest evidence-backed end-to-end workflow |
| Increment justified when | Compose capabilities only when each boundary has a contract, failure outcome, and verification evidence. |
| Cost / trade-off | Integration increases operational complexity; more containers do not imply more intelligence. |
| Revisit trigger | Live providers, real identity, external side effects, or production deployment change the assumptions. |

![Chapter 24: Learning contract and architectural decision for Enterprise Reference Architecture and Capstone](../screenshots/chapters/ch24-enterprise-capstone/07-learning-contract.png)

**Figure CH24-learning-contract - Learning contract and architectural decision.** Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.

**What to notice:** Compare the decision and acceptance criteria with the running implementation. In particular: The stack is a synthetic learning reference, not a certified production system or Azure infrastructure deployment.

## Implementation disclosure

**Runs today:** The capstone composes grounded plan/execution/verification, context, evaluation, policy, and audit; Temporal is available separately. A separate companion CLI rehearses synthetic PostgreSQL recovery and bounded HTTP retrieval.

**Not established:** The stack is a synthetic learning reference, not a certified production system or Azure infrastructure deployment.

Default chat extraction, hashed embeddings, and role proposals are deterministic. Azure chat is optional. Code Explained snippets are illustrative sketches; use the implementation links below for literal code. A diagram may show a design option rather than an active dependency.

![Chapter 24: Components, algorithm, and implementation boundary for Enterprise Reference Architecture and Capstone](../screenshots/chapters/ch24-enterprise-capstone/02-implementation.png)

**Figure CH24-implementation - Components, algorithm, and implementation boundary.** Components, implementation slices, formula, and practical example. Algorithm: ingest → retrieve → plan → verify → evaluate. Invariant: release ⇒ evidence ∧ safety_gate.

**What to notice:** Follow the component responsibilities (API/gateway -> Identity/policy -> Orchestrator/runtime -> Tool/MCP adapters -> RAG/memory -> Evaluation gate -> Telemetry -> Deployment boundary), then inspect the displayed algorithm and invariant. Illustrative designs are not proof that every pictured dependency is active.

## Runnable milestone

Run the capstone, trace its evidence, then execute a real Temporal workflow and complete the production-readiness checklist.

Start the full stack using the [quickstart](quickstart.md), then open [chapter 24](http://localhost:8080/#/chapters/24). The UI defaults to the synthetic objective `expense policy`.

```bash
curl --fail-with-body http://localhost:8080/api/labs/24/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"expense policy","scenario":"happy","max_steps":8}'
```

Expected contract: HTTP 200 containing a terminal envelope, not merely an HTTP acknowledgement. For this synthetic happy objective in deterministic mode, expect `status=completed`; validate the actual result and evidence rather than copying a sample trace id.

![Chapter 24: Successful execution and evidence for Enterprise Reference Architecture and Capstone](../screenshots/chapters/ch24-enterprise-capstone/03-happy-path.png)

**Figure CH24-happy - Successful execution and evidence.** Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Inspect the input objective (`expense policy`), completed envelope, outputs, and any original citations. A successful synthetic execution is not proof of the entire PRD or live-model quality.

[Captured execution envelope](../screenshots/chapters/ch24-enterprise-capstone/03-happy-path.json) (trace `547dc0c876cf20a1a14a025f36f0e385`).

## Failure experiment and proof

Repeat with `scenario=budget`. The runtime forces a one-step budget and must return `status=failed` and `reason_code=BUDGET_EXHAUSTED`. Capture the exact envelope and compare it with the happy run. Other scenarios are handler-dependent; do not assume every named scenario alters every chapter.

- Preserve a complete result envelope and verified original citations.
- Run the separate synthetic recovery/HTTP rehearsal and inspect matching fingerprints, behavior checks, measured samples, and cleanup.
- List unverified live-model, representative recovery, migration, production load, identity, and operator-readiness gates explicitly.

![Chapter 24: Budget exhaustion and explicit failure for Enterprise Reference Architecture and Capstone](../screenshots/chapters/ch24-enterprise-capstone/04-budget-boundary.png)

**Figure CH24-budget - Budget exhaustion and explicit failure.** Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Compare this terminal result with the successful run. The one-step budget must stop execution with BUDGET_EXHAUSTED; this figure does not demonstrate every other chapter failure scenario.

[Captured execution envelope](../screenshots/chapters/ch24-enterprise-capstone/04-budget-boundary.json) (trace `9104a134d1c9063463957d7016e00819`).

Required PRD proof: A release evidence pack records commands, captured output, evaluation versions, threat-to-control-to-test mapping, and reconciled diagrams; nothing is verified from prose alone.

## Transfer and exit checklist

Present an architecture review packet that separates implemented behavior, verified properties, measured performance, assumptions, and residual risk.

- [ ] I can explain the simpler alternative.
- [ ] I retained successful and failure evidence, with mode, trace, and version.
- [ ] I completed the practical milestone and can explain each acceptance criterion.
- [ ] I distinguished implemented behavior from illustrative architecture.
- [ ] I completed at least seven chapter questions and reviewed the explanations.

## Check your understanding and review the explanation

![Chapter 24: Check your understanding for Enterprise Reference Architecture and Capstone](../screenshots/chapters/ch24-enterprise-capstone/05-understanding.png)

**Figure CH24-understanding - Check your understanding.** Chapter-specific understanding check: 7 questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.

**What to notice:** Attempt the chapter questions before reading the feedback. Explain your reasoning and relate it to the practical milestone rather than memorizing the selected option.

![Chapter 24: Answer feedback and explanation for Enterprise Reference Architecture and Capstone](../screenshots/chapters/ch24-enterprise-capstone/06-answer-explanation.png)

**Figure CH24-answer-explanation - Answer feedback and explanation.** Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.

**What to notice:** Read why the first submitted answer is correct or incorrect. The capture leaves the other questions unanswered; it is an explanation example, not a completed assessment or mastery score.

## Code, tests, and figure shortlist

Implementation: [backend/app/runtime.py](../../backend/app/runtime.py), [backend/app/worker.py](../../backend/app/worker.py), [backend/app/recovery_probe.py](../../backend/app/recovery_probe.py), [scripts/recovery_drill.py](../../scripts/recovery_drill.py), [scripts/load_probe.py](../../scripts/load_probe.py).

Regression surface: [backend/tests/test_integrations.py](../../backend/tests/test_integrations.py). Test presence is traceability, not proof that the current checkout passed. Run tests as described in the [quickstart](quickstart.md).

- [implementation](../screenshots/chapters/ch24-enterprise-capstone/02-implementation.png): Components, implementation slices, formula, and practical example. Algorithm: ingest → retrieve → plan → verify → evaluate. Invariant: release ⇒ evidence ∧ safety_gate.
- [happy](../screenshots/chapters/ch24-enterprise-capstone/03-happy-path.png): Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.
- [budget](../screenshots/chapters/ch24-enterprise-capstone/04-budget-boundary.png): Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

Editorial selection is pending. Add numbered callouts and verify legibility at the final print size. Preserve a text explanation of what the figure proves. See the [figure policy](editorial.md).
