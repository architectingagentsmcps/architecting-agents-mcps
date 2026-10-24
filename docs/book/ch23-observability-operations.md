# Chapter 23: Observability, Cost, and Operational Governance

Companion 1.1.0-book-preview.priority-fixes.1. Local uncommitted publication-fixes candidate; not an assertion of production readiness. Retained screenshot counters describe the baseline, not the corrected failed-run phase ledger. See [current answer-policy scope](../../README.md#model-mode-deterministic-or-azure-openai).

Figures captured 2026-10-20T17:21:21.456Z from the deterministic companion with synthetic data. [Chapter screenshot atlas](../screenshots/chapters/ch23-observability/index.md). Stable figure IDs are not final print numbering.

## Prerequisites and learning outcomes

Prerequisites: CH11, CH19, CH21, CH22.

- Trace execution across agents and tools, attribute cost, preserve auditability, and investigate incidents without over-collecting sensitive data.
- Correlate requests across agent, retrieval, model, and tool boundaries while protecting sensitive data and measuring task outcomes.
- Demonstrate the milestone and explain the trade-off against the simpler baseline.

## Incident and mental model

A user reports slow and incorrect output, but logs contain no correlated identifiers and include too much raw prompt content.

Predict the failed assumption before running the lab. Draw the components: Trace context -> Structured events -> Redaction layer -> Metrics/alerts -> Audit stream -> Cost attribution -> Runbooks.

![Chapter 23: Incident and chapter orientation for Observability, Cost, and Operational Governance](../screenshots/chapters/ch23-observability/01-overview.png)

**Figure CH23-overview - Incident and chapter orientation.** Chapter 23: Observability. The incident and mental model introduce redacted telemetry.

**What to notice:** Start with the incident and learning outcome. Explain why the simpler baseline (Structured, redacted, trace-correlated events) is worth considering before running the lab.

## Architectural decision: why not the simpler solution?

| Decision field | Chapter-specific reasoning |
|---|---|
| Simpler baseline | Structured, redacted, trace-correlated events |
| Increment justified when | Instrument meaningful boundaries before adding monitoring dashboards. |
| Cost / trade-off | Telemetry helps diagnosis but can leak content or credentials if raw payloads are logged. |
| Revisit trigger | Production SLOs, retention rules, exporters, and alert ownership are defined. |

![Chapter 23: Learning contract and architectural decision for Observability, Cost, and Operational Governance](../screenshots/chapters/ch23-observability/07-learning-contract.png)

**Figure CH23-learning-contract - Learning contract and architectural decision.** Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.

**What to notice:** Compare the decision and acceptance criteria with the running implementation. In particular: A running collector does not establish dashboards, alerting, SLO compliance, or complete distributed tracing.

## Implementation disclosure

**Runs today:** Tenant-scoped event records, role participation events, and OpenTelemetry instrumentation expose execution boundaries.

**Not established:** A running collector does not establish dashboards, alerting, SLO compliance, or complete distributed tracing.

Default chat extraction, hashed embeddings, and role proposals are deterministic. Azure chat is optional. Code Explained snippets are illustrative sketches; use the implementation links below for literal code. A diagram may show a design option rather than an active dependency.

![Chapter 23: Components, algorithm, and implementation boundary for Observability, Cost, and Operational Governance](../screenshots/chapters/ch23-observability/02-implementation.png)

**Figure CH23-implementation - Components, algorithm, and implementation boundary.** Components, implementation slices, formula, and practical example. Algorithm: allowlisted fields + retention. Invariant: event_payload ∩ sensitive_fields = ∅.

**What to notice:** Follow the component responsibilities (Trace context -> Structured events -> Redaction layer -> Metrics/alerts -> Audit stream -> Cost attribution -> Runbooks), then inspect the displayed algorithm and invariant. Illustrative designs are not proof that every pictured dependency is active.

## Runnable milestone

Follow one trace from its lab run through role events and the terminal event. Check redaction.

Start the full stack using the [quickstart](quickstart.md), then open [chapter 23](http://localhost:8080/#/chapters/23). The UI defaults to the synthetic objective `expense policy`.

```bash
curl --fail-with-body http://localhost:8080/api/labs/23/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"expense policy","scenario":"happy","max_steps":8}'
```

Expected contract: HTTP 200 containing a terminal envelope, not merely an HTTP acknowledgement. For this synthetic happy objective in deterministic mode, expect `status=completed`; validate the actual result and evidence rather than copying a sample trace id.

![Chapter 23: Successful execution and evidence for Observability, Cost, and Operational Governance](../screenshots/chapters/ch23-observability/03-happy-path.png)

**Figure CH23-happy - Successful execution and evidence.** Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Inspect the input objective (`expense policy`), completed envelope, outputs, and any original citations. A successful synthetic execution is not proof of the entire PRD or live-model quality.

[Captured execution envelope](../screenshots/chapters/ch23-observability/03-happy-path.json) (trace `5ae3608493548d30d89dac44b5307d7a`).

## Failure experiment and proof

Repeat with `scenario=budget`. The runtime forces a one-step budget and must return `status=failed` and `reason_code=BUDGET_EXHAUSTED`. Capture the exact envelope and compare it with the happy run. Other scenarios are handler-dependent; do not assume every named scenario alters every chapter.

- Explain the observed causal sequence without assuming unrecorded spans.
- No prompt text, source content, or credentials should be required in the default event view.

![Chapter 23: Budget exhaustion and explicit failure for Observability, Cost, and Operational Governance](../screenshots/chapters/ch23-observability/04-budget-boundary.png)

**Figure CH23-budget - Budget exhaustion and explicit failure.** Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Compare this terminal result with the successful run. The one-step budget must stop execution with BUDGET_EXHAUSTED; this figure does not demonstrate every other chapter failure scenario.

[Captured execution envelope](../screenshots/chapters/ch23-observability/04-budget-boundary.json) (trace `306161ca1df63b59ccba3a1eaca40b2c`).

Required PRD proof: Incident drill traces request-to-failure, distinguishes audit from debug telemetry, and verifies sensitive-data minimization.

## Transfer and exit checklist

Create an SLO, dashboard, and incident runbook for an agent service.

- [ ] I can explain the simpler alternative.
- [ ] I retained successful and failure evidence, with mode, trace, and version.
- [ ] I completed the practical milestone and can explain each acceptance criterion.
- [ ] I distinguished implemented behavior from illustrative architecture.
- [ ] I completed at least seven chapter questions and reviewed the explanations.

## Check your understanding and review the explanation

![Chapter 23: Check your understanding for Observability, Cost, and Operational Governance](../screenshots/chapters/ch23-observability/05-understanding.png)

**Figure CH23-understanding - Check your understanding.** Chapter-specific understanding check: 7 questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.

**What to notice:** Attempt the chapter questions before reading the feedback. Explain your reasoning and relate it to the practical milestone rather than memorizing the selected option.

![Chapter 23: Answer feedback and explanation for Observability, Cost, and Operational Governance](../screenshots/chapters/ch23-observability/06-answer-explanation.png)

**Figure CH23-answer-explanation - Answer feedback and explanation.** Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.

**What to notice:** Read why the first submitted answer is correct or incorrect. The capture leaves the other questions unanswered; it is an explanation example, not a completed assessment or mastery score.

## Code, tests, and figure shortlist

Implementation: [backend/app/core.py](../../backend/app/core.py), [backend/app/runtime.py](../../backend/app/runtime.py).

Regression surface: [backend/tests/test_agent_services.py](../../backend/tests/test_agent_services.py). Test presence is traceability, not proof that the current checkout passed. Run tests as described in the [quickstart](quickstart.md).

- [implementation](../screenshots/chapters/ch23-observability/02-implementation.png): Components, implementation slices, formula, and practical example. Algorithm: allowlisted fields + retention. Invariant: event_payload ∩ sensitive_fields = ∅.
- [happy](../screenshots/chapters/ch23-observability/03-happy-path.png): Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.
- [budget](../screenshots/chapters/ch23-observability/04-budget-boundary.png): Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

Editorial selection is pending. Add numbered callouts and verify legibility at the final print size. Preserve a text explanation of what the figure proves. See the [figure policy](editorial.md).
