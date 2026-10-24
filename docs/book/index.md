# Book readiness package

Companion **1.1.0-book-preview.priority-fixes.1** — editorial preview; not a production release.

- [Quickstart and clean-machine handoff](quickstart.md)
- [Chapter/code/test/figure matrix](traceability.md)
- [Editorial figure shortlist](figures.md)
- [Editorial and accessibility policy](editorial.md)
- [Model experiment protocol](experiments.md)
- [Production-readiness and recovery drills](operations.md)
- [Versioned source manifest](release-manifest.json)

## Chapter learning contracts

- [Chapter 1: Beyond the Chatbot: Understanding Agentic Systems](ch01-agent-vs-workflow.md)
- [Chapter 2: The Anatomy of an Agent](ch02-agent-runtime.md)
- [Chapter 3: The Model and Tool Boundary](ch03-tool-boundary.md)
- [Chapter 4: State, Context, and Execution Control](ch04-agent-state.md)
- [Chapter 5: Choosing an Architecture Before Choosing a Framework](ch05-architecture-selection.md)
- [Chapter 6: Testing the First Agent](ch06-agent-test-harness.md)
- [Chapter 7: Memory That Serves a Purpose](ch07-memory-patterns.md)
- [Chapter 8: RAG as an Agent Capability](ch08-rag-capability.md)
- [Chapter 9: Knowledge Graphs and GraphRAG](ch09-graph-retrieval.md)
- [Chapter 10: Tool Contracts and Capability Discovery](ch10-tool-registry.md)
- [Chapter 11: MCP: Connecting Agents to External Systems](ch11-mcp-integration.md)
- [Chapter 12: Context Engineering and Evidence-Based Answers](ch12-context-engineering.md)
- [Chapter 13: Router and Mixture-of-Experts Patterns](ch13-routing-patterns.md)
- [Chapter 14: Sequential, Parallel, and Fan-Out/Fan-In Workflows](ch14-workflow-patterns.md)
- [Chapter 15: Planner-Executor and Reflection Patterns](ch15-planner-executor.md)
- [Chapter 16: Supervisor, Delegation, and Hierarchical Agents](ch16-supervisor-pattern.md)
- [Chapter 17: Shared State, Blackboard, and Collaborative Agents](ch17-shared-state.md)
- [Chapter 18: Selecting the Right Multi-Agent Pattern](ch18-pattern-selection.md)
- [Chapter 19: Identity, Authorization, and Trust Boundaries](ch19-agent-authorization.md)
- [Chapter 20: Threat Modeling and Adversarial Agent Behavior](ch20-agent-threat-model.md)
- [Chapter 21: Resilience and Recovery Patterns](ch21-resilience-patterns.md)
- [Chapter 22: Evaluation, Quality Gates, and LLMOps](ch22-evaluation-llmops.md)
- [Chapter 23: Observability, Cost, and Operational Governance](ch23-observability-operations.md)
- [Chapter 24: Enterprise Reference Architecture and Capstone](ch24-enterprise-capstone.md)

## Publication gates

- **Chapter learning contracts** — automated-check: 24 authored guides; validated by npm run book:check.
- **Software regression and integration** — requires-current-evidence: Run backend tests, HTTP acceptance, and book preflight for the current environment.
- **Live Azure quality, latency, and cost** — not-verified: Run repeated opted-in Azure experiments; mocked tests do not qualify.
- **Fresh-machine reproduction** — not-verified: An independent reader must follow the quickstart on a clean machine.
- **Local synthetic recovery and HTTP rehearsal** — recorded-synthetic-evidence: Recorded PostgreSQL fingerprints, restored-behavior probes, bounded HTTP samples, cleanup, and source hashes; rerun after source changes.
- **Security and production operations** — not-verified: Real identity, representative recovery, versioned migrations, representative load, SLOs, and operational ownership; synthetic local drills do not qualify.
- **Publication figures and accessibility** — needs-editorial-review: Human review at final print size, captions/callouts, and text alternatives.
