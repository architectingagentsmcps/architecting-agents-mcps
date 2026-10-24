# Chapter 11: MCP: Connecting Agents to External Systems

Companion 1.1.0-book-preview.priority-fixes.1. Local uncommitted publication-fixes candidate; not an assertion of production readiness. Retained screenshot counters describe the baseline, not the corrected failed-run phase ledger. See [current answer-policy scope](../../README.md#model-mode-deterministic-or-azure-openai).

Figures captured 2026-10-20T17:21:21.456Z from the deterministic companion with synthetic data. [Chapter screenshot atlas](../screenshots/chapters/ch11-mcp-integration/index.md). Stable figure IDs are not final print numbering.

## Prerequisites and learning outcomes

Prerequisites: CH10.

- Explain MCP roles and lifecycle and specify a constrained client/server integration with clear trust boundaries.
- Explain MCP host/client/server roles, lifecycle, capability negotiation, transport, errors, and separate authorization boundaries.
- Demonstrate the milestone and explain the trade-off against the simpler baseline.

## Incident and mental model

A local tool works in-process but fails across a protocol boundary; returned content is treated as trusted instruction.

Predict the failed assumption before running the lab. Draw the components: Host/application -> MCP client -> Transport/session -> MCP server -> Tool adapter -> Policy/resource boundary.

![Chapter 11: Incident and chapter orientation for MCP: Connecting Agents to External Systems](../screenshots/chapters/ch11-mcp-integration/01-overview.png)

**Figure CH11-overview - Incident and chapter orientation.** Chapter 11: MCP integration. The incident and mental model introduce protocol is not authorization.

**What to notice:** Start with the incident and learning outcome. Explain why the simpler baseline (A direct typed API call) is worth considering before running the lab.

## Architectural decision: why not the simpler solution?

| Decision field | Chapter-specific reasoning |
|---|---|
| Simpler baseline | A direct typed API call |
| Increment justified when | Use MCP when standardized discovery and protocol interoperability outweigh an extra service boundary. |
| Cost / trade-off | MCP adds lifecycle, transport, and dependency failures; discovery is not authorization. |
| Revisit trigger | A second client/server or protocol migration requires interoperability testing. |

![Chapter 11: Learning contract and architectural decision for MCP: Connecting Agents to External Systems](../screenshots/chapters/ch11-mcp-integration/07-learning-contract.png)

**Figure CH11-learning-contract - Learning contract and architectural decision.** Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.

**What to notice:** Compare the decision and acceptance criteria with the running implementation. In particular: One MCP server owns two tools; tools are not independent MCP servers.

## Implementation disclosure

**Runs today:** The real MCP SDK discovers and invokes add/word_count through SSE in the full stack or stdio locally.

**Not established:** One MCP server owns two tools; tools are not independent MCP servers.

Default chat extraction, hashed embeddings, and role proposals are deterministic. Azure chat is optional. Code Explained snippets are illustrative sketches; use the implementation links below for literal code. A diagram may show a design option rather than an active dependency.

![Chapter 11: Components, algorithm, and implementation boundary for MCP: Connecting Agents to External Systems](../screenshots/chapters/ch11-mcp-integration/02-implementation.png)

**Figure CH11-implementation - Components, algorithm, and implementation boundary.** Components, implementation slices, formula, and practical example. Algorithm: initialize → discover → invoke → close. Invariant: allowed = protocol ∩ local_policy.

**What to notice:** Follow the component responsibilities (Host/application -> MCP client -> Transport/session -> MCP server -> Tool adapter -> Policy/resource boundary), then inspect the displayed algorithm and invariant. Illustrative designs are not proof that every pictured dependency is active.

## Runnable milestone

Call add and word_count. Request a registry-only tool through MCP and observe its rejection.

Start the full stack using the [quickstart](quickstart.md), then open [chapter 11](http://localhost:8080/#/chapters/11). The UI defaults to the synthetic objective `count the expense policy words`.

```bash
curl --fail-with-body http://localhost:8080/api/labs/11/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"count the expense policy words","scenario":"happy","max_steps":8}'
```

Expected contract: HTTP 200 containing a terminal envelope, not merely an HTTP acknowledgement. For this synthetic happy objective in deterministic mode, expect `status=completed`; validate the actual result and evidence rather than copying a sample trace id.

![Chapter 11: Successful execution and evidence for MCP: Connecting Agents to External Systems](../screenshots/chapters/ch11-mcp-integration/03-happy-path.png)

**Figure CH11-happy - Successful execution and evidence.** Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Inspect the input objective (`count the expense policy words`), completed envelope, outputs, and any original citations. A successful synthetic execution is not proof of the entire PRD or live-model quality.

[Captured execution envelope](../screenshots/chapters/ch11-mcp-integration/03-happy-path.json) (trace `147b6b3e71a472425a905fe76a6a0818`).

## Failure experiment and proof

Repeat with `scenario=budget`. The runtime forces a one-step budget and must return `status=failed` and `reason_code=BUDGET_EXHAUSTED`. Capture the exact envelope and compare it with the happy run. Other scenarios are handler-dependent; do not assume every named scenario alters every chapter.

- Retain the actual transport and result.
- Compare direct API and MCP failure boundaries without claiming protocol overhead from a single sample.

![Chapter 11: Budget exhaustion and explicit failure for MCP: Connecting Agents to External Systems](../screenshots/chapters/ch11-mcp-integration/04-budget-boundary.png)

**Figure CH11-budget - Budget exhaustion and explicit failure.** Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Compare this terminal result with the successful run. The one-step budget must stop execution with BUDGET_EXHAUSTED; this figure does not demonstrate every other chapter failure scenario.

[Captured execution envelope](../screenshots/chapters/ch11-mcp-integration/04-budget-boundary.json) (trace `de8cc23549a33b8fcd531449dd352f97`).

Required PRD proof: Protocol contract tests verify expected messages and failures. Document exactly which security controls are in scope and which are external responsibilities.

## Transfer and exit checklist

Map an existing API to an MCP tool contract and threat-model its authority.

- [ ] I can explain the simpler alternative.
- [ ] I retained successful and failure evidence, with mode, trace, and version.
- [ ] I completed the practical milestone and can explain each acceptance criterion.
- [ ] I distinguished implemented behavior from illustrative architecture.
- [ ] I completed at least seven chapter questions and reviewed the explanations.

## Check your understanding and review the explanation

![Chapter 11: Check your understanding for MCP: Connecting Agents to External Systems](../screenshots/chapters/ch11-mcp-integration/05-understanding.png)

**Figure CH11-understanding - Check your understanding.** Chapter-specific understanding check: 7 questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.

**What to notice:** Attempt the chapter questions before reading the feedback. Explain your reasoning and relate it to the practical milestone rather than memorizing the selected option.

![Chapter 11: Answer feedback and explanation for MCP: Connecting Agents to External Systems](../screenshots/chapters/ch11-mcp-integration/06-answer-explanation.png)

**Figure CH11-answer-explanation - Answer feedback and explanation.** Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.

**What to notice:** Read why the first submitted answer is correct or incorrect. The capture leaves the other questions unanswered; it is an explanation example, not a completed assessment or mastery score.

## Code, tests, and figure shortlist

Implementation: [backend/app/integrations.py](../../backend/app/integrations.py), [backend/app/mcps/safe_tools.py](../../backend/app/mcps/safe_tools.py).

Regression surface: [backend/tests/test_integrations.py](../../backend/tests/test_integrations.py). Test presence is traceability, not proof that the current checkout passed. Run tests as described in the [quickstart](quickstart.md).

- [implementation](../screenshots/chapters/ch11-mcp-integration/02-implementation.png): Components, implementation slices, formula, and practical example. Algorithm: initialize → discover → invoke → close. Invariant: allowed = protocol ∩ local_policy.
- [happy](../screenshots/chapters/ch11-mcp-integration/03-happy-path.png): Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.
- [budget](../screenshots/chapters/ch11-mcp-integration/04-budget-boundary.png): Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

Editorial selection is pending. Add numbered callouts and verify legibility at the final print size. Preserve a text explanation of what the figure proves. See the [figure policy](editorial.md).
