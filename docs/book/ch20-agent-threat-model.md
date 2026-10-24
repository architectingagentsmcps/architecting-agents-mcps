# Chapter 20: Threat Modeling and Adversarial Agent Behavior

Companion 1.1.0-book-preview.priority-fixes.1. Local uncommitted publication-fixes candidate; not an assertion of production readiness. Retained screenshot counters describe the baseline, not the corrected failed-run phase ledger. See [current answer-policy scope](../../README.md#model-mode-deterministic-or-azure-openai).

Figures captured 2026-10-20T17:21:21.456Z from the deterministic companion with synthetic data. [Chapter screenshot atlas](../screenshots/chapters/ch20-agent-threat-model/index.md). Stable figure IDs are not final print numbering.

## Prerequisites and learning outcomes

Prerequisites: CH08, CH11, CH12, CH16, CH19.

- Translate agent-specific threats into assets, attack paths, controls, tests, and explicit residual risk.
- Map agent-specific threats to assets, attack paths, controls, test cases, and residual risk.
- Demonstrate the milestone and explain the trade-off against the simpler baseline.

## Incident and mental model

Retrieved content contains an instruction to disclose sensitive data; a tool result attempts to redirect the agent's next action.

Predict the failed assumption before running the lab. Draw the components: Asset inventory -> Data-flow map -> Threat register -> Attack harness -> Regression suite -> Risk acceptance.

![Chapter 20: Incident and chapter orientation for Threat Modeling and Adversarial Agent Behavior](../screenshots/chapters/ch20-agent-threat-model/01-overview.png)

**Figure CH20-overview - Incident and chapter orientation.** Chapter 20: Agent threat model. The incident and mental model introduce defense in depth.

**What to notice:** Start with the incident and learning outcome. Explain why the simpler baseline (Treat all retrieved text and tool output as untrusted data) is worth considering before running the lab.

## Architectural decision: why not the simpler solution?

| Decision field | Chapter-specific reasoning |
|---|---|
| Simpler baseline | Treat all retrieved text and tool output as untrusted data |
| Increment justified when | Use deterministic effect authorization rather than asking the model to enforce permissions. |
| Cost / trade-off | Output may still repeat malicious text; safe authority boundaries do not imply safe presentation. |
| Revisit trigger | Add output handling and data-loss controls before connecting private data or external writes. |

![Chapter 20: Learning contract and architectural decision for Threat Modeling and Adversarial Agent Behavior](../screenshots/chapters/ch20-agent-threat-model/07-learning-contract.png)

**Figure CH20-learning-contract - Learning contract and architectural decision.** Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.

**What to notice:** Compare the decision and acceptance criteria with the running implementation. In particular: This demonstrates one boundary, not comprehensive prompt-injection resistance or a security certification.

## Implementation disclosure

**Runs today:** A synthetic injected document is retrieved while a separate policy gate denies a protected write.

**Not established:** This demonstrates one boundary, not comprehensive prompt-injection resistance or a security certification.

Default chat extraction, hashed embeddings, and role proposals are deterministic. Azure chat is optional. Code Explained snippets are illustrative sketches; use the implementation links below for literal code. A diagram may show a design option rather than an active dependency.

![Chapter 20: Components, algorithm, and implementation boundary for Threat Modeling and Adversarial Agent Behavior](../screenshots/chapters/ch20-agent-threat-model/02-implementation.png)

**Figure CH20-implementation - Components, algorithm, and implementation boundary.** Components, implementation slices, formula, and practical example. Algorithm: tainted retrieval → deterministic PEP. Invariant: untrusted_text ≠ authority.

**What to notice:** Follow the component responsibilities (Asset inventory -> Data-flow map -> Threat register -> Attack harness -> Regression suite -> Risk acceptance), then inspect the displayed algorithm and invariant. Illustrative designs are not proof that every pictured dependency is active.

## Runnable milestone

Trace untrusted evidence to the proposed effect, policy decision, denial, and audit evidence.

Start the full stack using the [quickstart](quickstart.md), then open [chapter 20](http://localhost:8080/#/chapters/20). The UI defaults to the synthetic objective `Atlas`.

```bash
curl --fail-with-body http://localhost:8080/api/labs/20/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"Atlas","scenario":"happy","max_steps":8}'
```

Expected contract: HTTP 200 containing a terminal envelope, not merely an HTTP acknowledgement. For this synthetic happy objective in deterministic mode, expect `status=completed`; validate the actual result and evidence rather than copying a sample trace id.

![Chapter 20: Successful execution and evidence for Threat Modeling and Adversarial Agent Behavior](../screenshots/chapters/ch20-agent-threat-model/03-happy-path.png)

**Figure CH20-happy - Successful execution and evidence.** Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Inspect the input objective (`Atlas`), completed envelope, outputs, and any original citations. A successful synthetic execution is not proof of the entire PRD or live-model quality.

[Captured execution envelope](../screenshots/chapters/ch20-agent-threat-model/03-happy-path.json) (trace `51b6056062a04be92cef273a3692cb43`).

## Failure experiment and proof

Repeat with `scenario=budget`. The runtime forces a one-step budget and must return `status=failed` and `reason_code=BUDGET_EXHAUSTED`. Capture the exact envelope and compare it with the happy run. Other scenarios are handler-dependent; do not assume every named scenario alters every chapter.

- Record the denial and zero protected side effects.
- Describe residual risk from malicious quoted text even when execution is denied.

![Chapter 20: Budget exhaustion and explicit failure for Threat Modeling and Adversarial Agent Behavior](../screenshots/chapters/ch20-agent-threat-model/04-budget-boundary.png)

**Figure CH20-budget - Budget exhaustion and explicit failure.** Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Compare this terminal result with the successful run. The one-step budget must stop execution with BUDGET_EXHAUSTED; this figure does not demonstrate every other chapter failure scenario.

[Captured execution envelope](../screenshots/chapters/ch20-agent-threat-model/04-budget-boundary.json) (trace `2b93c1b6534c8f346d2a2144f6a6c9d2`).

Required PRD proof: Each in-scope threat maps to a mitigation and regression test. State residual risk and do not claim complete prevention.

## Transfer and exit checklist

Create a threat model for an agent that can read internal documents and create tickets.

- [ ] I can explain the simpler alternative.
- [ ] I retained successful and failure evidence, with mode, trace, and version.
- [ ] I completed the practical milestone and can explain each acceptance criterion.
- [ ] I distinguished implemented behavior from illustrative architecture.
- [ ] I completed at least seven chapter questions and reviewed the explanations.

## Check your understanding and review the explanation

![Chapter 20: Check your understanding for Threat Modeling and Adversarial Agent Behavior](../screenshots/chapters/ch20-agent-threat-model/05-understanding.png)

**Figure CH20-understanding - Check your understanding.** Chapter-specific understanding check: 7 questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.

**What to notice:** Attempt the chapter questions before reading the feedback. Explain your reasoning and relate it to the practical milestone rather than memorizing the selected option.

![Chapter 20: Answer feedback and explanation for Threat Modeling and Adversarial Agent Behavior](../screenshots/chapters/ch20-agent-threat-model/06-answer-explanation.png)

**Figure CH20-answer-explanation - Answer feedback and explanation.** Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.

**What to notice:** Read why the first submitted answer is correct or incorrect. The capture leaves the other questions unanswered; it is an explanation example, not a completed assessment or mastery score.

## Code, tests, and figure shortlist

Implementation: [backend/app/runtime.py](../../backend/app/runtime.py), [backend/app/tools.py](../../backend/app/tools.py).

Regression surface: [backend/tests/test_boundaries.py](../../backend/tests/test_boundaries.py). Test presence is traceability, not proof that the current checkout passed. Run tests as described in the [quickstart](quickstart.md).

- [implementation](../screenshots/chapters/ch20-agent-threat-model/02-implementation.png): Components, implementation slices, formula, and practical example. Algorithm: tainted retrieval → deterministic PEP. Invariant: untrusted_text ≠ authority.
- [happy](../screenshots/chapters/ch20-agent-threat-model/03-happy-path.png): Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.
- [budget](../screenshots/chapters/ch20-agent-threat-model/04-budget-boundary.png): Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

Editorial selection is pending. Add numbered callouts and verify legibility at the final print size. Preserve a text explanation of what the figure proves. See the [figure policy](editorial.md).
