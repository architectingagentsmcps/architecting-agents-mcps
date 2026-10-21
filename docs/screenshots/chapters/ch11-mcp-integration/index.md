# Chapter 11: MCP integration

Initialize an actual SDK stdio client and invoke a safe local server.

Captured from the running Docker Compose application at 2026-10-20T17:21:21.456Z. Default deterministic mode; synthetic lab fixtures.

## overview

Chapter 11: MCP integration. The incident and mental model introduce protocol is not authorization.

![overview](01-overview.png)

## implementation

Components, implementation slices, formula, and practical example. Algorithm: initialize → discover → invoke → close. Invariant: allowed = protocol ∩ local_policy.

![implementation](02-implementation.png)

## learning-contract

Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.

![learning-contract](07-learning-contract.png)

## happy

Real successful lab execution: completed. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

![happy](03-happy-path.png)

## budget

Deliberately exhausted execution budget: failed / BUDGET_EXHAUSTED. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.

![budget](04-budget-boundary.png)

## understanding

Chapter-specific understanding check: 7 questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.

![understanding](05-understanding.png)

## answer-explanation

Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.

![answer-explanation](06-answer-explanation.png)

