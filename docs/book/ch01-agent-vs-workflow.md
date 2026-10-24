# Chapter 1: Beyond the Chatbot: Understanding Agentic Systems

Companion 1.1.0-book-preview.priority-fixes.1. Local uncommitted publication-fixes candidate; not an assertion of production readiness. Retained screenshot counters describe the baseline, not the corrected failed-run phase ledger. See [current answer-policy scope](../../README.md#model-mode-deterministic-or-azure-openai).

Figures captured 2026-10-20T17:21:21.456Z from the deterministic companion with synthetic data. [Chapter screenshot atlas](../screenshots/chapters/ch01-agent-vs-workflow/index.md). Stable figure IDs are not final print numbering.

## Prerequisites and learning outcomes

Prerequisites: None; establish baseline.

- Choose among a direct LLM call, deterministic workflow, bounded single agent, and multi-agent system based on the task rather than hype.
- Compare direct model, deterministic workflow, bounded agent, and multi-agent variants against identical tasks.
- Demonstrate the milestone and explain the trade-off against the simpler baseline.

## Incident and mental model

A team replaces a deterministic onboarding workflow with multiple agents. Latency increases, evidence quality does not, and the system is harder to troubleshoot.

Predict the failed assumption before running the lab. Draw the components: Direct model call -> Deterministic workflow -> Bounded single agent -> Multi-agent system.

![Chapter 1: Incident and chapter orientation for Beyond the Chatbot: Understanding Agentic Systems](../screenshots/chapters/ch01-agent-vs-workflow/01-overview.png)

**Figure CH01-overview - Incident and chapter orientation.** Chapter 1: Agent vs workflow. The incident and mental model introduce task classification.

**What to notice:** Start with the incident and learning outcome. Explain why the simpler baseline (Direct function or fixed workflow) is worth considering before running the lab.

## Architectural decision: why not the simpler solution?

| Decision field | Chapter-specific reasoning |
|---|---|
| Simpler baseline | Direct function or fixed workflow |
| Increment justified when | Add bounded agency only when the next safe step cannot be specified in advance. |
| Cost / trade-off | Adaptive choices add model calls, uncertainty, and a larger debugging surface. |
| Revisit trigger | A representative task set shows a measured gain over the fixed sequence. |

![Chapter 1: Learning contract and architectural decision for Beyond the Chatbot: Understanding Agentic Systems](../screenshots/chapters/ch01-agent-vs-workflow/07-learning-contract.png)

**Figure CH01-learning-contract - Learning contract and architectural decision.** Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.

**What to notice:** Compare the decision and acceptance criteria with the running implementation. In particular: This is not an empirical comparison of four executing architectures.

## Implementation disclosure

**Runs today:** A keyword-based architecture selector returns its uncertainty/dependency inputs.

**Not established:** This is not an empirical comparison of four executing architectures.

Default chat extraction, hashed embeddings, and role proposals are deterministic. Azure chat is optional. Code Explained snippets are illustrative sketches; use the implementation links below for literal code. A diagram may show a design option rather than an active dependency.

![Chapter 1: Components, algorithm, and implementation boundary for Beyond the Chatbot: Understanding Agentic Systems](../screenshots/chapters/ch01-agent-vs-workflow/02-implementation.png)

**Figure CH01-implementation - Components, algorithm, and implementation boundary.** Components, implementation slices, formula, and practical example. Algorithm: Rule-based complexity scoring. Invariant: complexity = uncertainty + dependencies.

**What to notice:** Follow the component responsibilities (Direct model call -> Deterministic workflow -> Bounded single agent -> Multi-agent system), then inspect the displayed algorithm and invariant. Illustrative designs are not proof that every pictured dependency is active.

## Runnable milestone

Compare 'expense policy', 'research expense policy', and 'expense policy then publish' with identical budgets. Explain each selected architecture.

Start the full stack using the [quickstart](quickstart.md), then open [chapter 1](http://localhost:8080/#/chapters/1). The UI defaults to the synthetic objective `expense policy`.

```bash
curl --fail-with-body http://localhost:8080/api/labs/1/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"expense policy","scenario":"happy","max_steps":8}'
```

Expected contract: HTTP 200 containing a terminal envelope, not merely an HTTP acknowledgement. For this synthetic happy objective in deterministic mode, expect `status=completed`; validate the actual result and evidence rather than copying a sample trace id.

![Chapter 1: Successful execution and evidence for Beyond the Chatbot: Understanding Agentic Systems](../screenshots/chapters/ch01-agent-vs-workflow/03-happy-path.png)

**Figure CH01-happy - Successful execution and evidence.** Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Inspect the input objective (`expense policy`), completed envelope, outputs, and any original citations. A successful synthetic execution is not proof of the entire PRD or live-model quality.

[Captured execution envelope](../screenshots/chapters/ch01-agent-vs-workflow/03-happy-path.json) (trace `f71bb1270c397c020d3de7584703a787`).

## Failure experiment and proof

Repeat with `scenario=budget`. The runtime forces a one-step budget and must return `status=failed` and `reason_code=BUDGET_EXHAUSTED`. Capture the exact envelope and compare it with the happy run. Other scenarios are handler-dependent; do not assume every named scenario alters every chapter.

- Retain the selector inputs and selected architecture for all three requests.
- Write an ADR that prefers the simplest eligible option; do not infer a quality gain from the selector score.

![Chapter 1: Budget exhaustion and explicit failure for Beyond the Chatbot: Understanding Agentic Systems](../screenshots/chapters/ch01-agent-vs-workflow/04-budget-boundary.png)

**Figure CH01-budget - Budget exhaustion and explicit failure.** Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

**What to notice:** Compare this terminal result with the successful run. The one-step budget must stop execution with BUDGET_EXHAUSTED; this figure does not demonstrate every other chapter failure scenario.

[Captured execution envelope](../screenshots/chapters/ch01-agent-vs-workflow/04-budget-boundary.json) (trace `2f8d12a9d8a7df1ee455bf5977a2b394`).

Required PRD proof: Compare task success, unsupported claims, number of steps/tool calls, latency, cost where measurable, and failure outcomes. No result is written until the experiment runs.

## Transfer and exit checklist

Apply a pattern-selection worksheet to a real workflow; justify the simplest architecture that meets its requirements.

- [ ] I can explain the simpler alternative.
- [ ] I retained successful and failure evidence, with mode, trace, and version.
- [ ] I completed the practical milestone and can explain each acceptance criterion.
- [ ] I distinguished implemented behavior from illustrative architecture.
- [ ] I completed at least seven chapter questions and reviewed the explanations.

## Check your understanding and review the explanation

![Chapter 1: Check your understanding for Beyond the Chatbot: Understanding Agentic Systems](../screenshots/chapters/ch01-agent-vs-workflow/05-understanding.png)

**Figure CH01-understanding - Check your understanding.** Chapter-specific understanding check: 7 questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.

**What to notice:** Attempt the chapter questions before reading the feedback. Explain your reasoning and relate it to the practical milestone rather than memorizing the selected option.

![Chapter 1: Answer feedback and explanation for Beyond the Chatbot: Understanding Agentic Systems](../screenshots/chapters/ch01-agent-vs-workflow/06-answer-explanation.png)

**Figure CH01-answer-explanation - Answer feedback and explanation.** Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.

**What to notice:** Read why the first submitted answer is correct or incorrect. The capture leaves the other questions unanswered; it is an explanation example, not a completed assessment or mastery score.

## Code, tests, and figure shortlist

Implementation: [backend/app/runtime.py](../../backend/app/runtime.py).

Regression surface: [backend/tests/test_chapters.py](../../backend/tests/test_chapters.py). Test presence is traceability, not proof that the current checkout passed. Run tests as described in the [quickstart](quickstart.md).

- [implementation](../screenshots/chapters/ch01-agent-vs-workflow/02-implementation.png): Components, implementation slices, formula, and practical example. Algorithm: Rule-based complexity scoring. Invariant: complexity = uncertainty + dependencies.
- [happy](../screenshots/chapters/ch01-agent-vs-workflow/03-happy-path.png): Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.
- [budget](../screenshots/chapters/ch01-agent-vs-workflow/04-budget-boundary.png): Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

Editorial selection is pending. Add numbered callouts and verify legibility at the final print size. Preserve a text explanation of what the figure proves. See the [figure policy](editorial.md).
