CHAPTERS = [
    ("Agent vs workflow", "Select the least complex architecture that meets evidence and control needs.", "Task classification", "Rule-based complexity scoring", "complexity = uncertainty + dependencies"),
    ("Bounded agent runtime", "Execute an actual LangGraph state machine with enforced budgets.", "Runtime state", "plan → execute → verify", "steps ≤ max_steps"),
    ("Tool boundary", "Validate typed proposals before deterministic execution.", "Proposal is not permission", "schema → policy → executor", "execute = valid ∧ authorized"),
    ("Agent state", "Persist state transitions and distinguish terminal from resumable execution.", "Explicit lifecycle", "validated state transitions", "terminal → terminal"),
    ("Architecture selection", "Record an ADR with measured constraints and revisit triggers.", "Evidence-led design", "weighted decision matrix", "score = Σ weight × fitness"),
    ("Agent test harness", "Execute versioned positive and negative fixtures with a critical gate.", "Layered verification", "fixture → actual result → assertion", "pass_rate = passed / executed"),
    ("Memory patterns", "Write scoped expiring memory and prove expiry and deletion.", "Memory lifecycle", "owner + tenant + TTL filter", "visible = scoped ∧ now < expiry"),
    ("RAG capability", "Chunk documents and retrieve grounded source spans or abstain.", "Evidence-grounded answer", "ACL → latest → rank → freshness → extract", "score = .65 lexical + .35 cosine"),
    ("Graph retrieval", "Traverse provenance-bearing dependency relations with hop and node limits.", "Multi-hop evidence", "bounded breadth-first traversal", "nodes ≤ node_budget"),
    ("Tool registry", "Discover exact executor JSON schemas with immutable risk classification.", "Versioned capability", "schema-version resolution", "advertised_schema = executor_schema"),
    ("MCP integration", "Initialize an actual SDK stdio client and invoke a safe local server.", "Protocol is not authorization", "initialize → discover → invoke → close", "allowed = protocol ∩ local_policy"),
    ("Context engineering", "Pack bounded untrusted evidence while retaining spans and omissions.", "Trust-aware context", "priority packing with provenance", "Σ token_estimate ≤ budget"),
    ("Routing patterns", "Route to finance or engineering specialists, abstaining for unknown tasks.", "Bounded specialization", "keyword router with ambiguity abstention", "route ∈ known_routes ∪ abstain"),
    ("Workflow patterns", "Compare dependent sequential and independent bounded parallel calculations.", "Dependency-aware orchestration", "DAG scheduling and deterministic merge", "fanout ≤ 2"),
    ("Planner executor", "Create bounded typed subtasks, execute and verify against evidence.", "Plans cannot grant authority", "plan → execute → evidence verifier", "verified ⇒ evidence ≠ ∅"),
    ("Supervisor pattern", "Delegate restricted specialist contracts and validate their evidence.", "Authority cannot grow", "bounded fanout + output verifier", "child_authority ⊆ parent_authority"),
    ("Shared state", "Use atomic compare-and-swap to reject stale writes.", "Lost-update prevention", "UPDATE WHERE version = expected", "next_version = expected + 1"),
    ("Pattern selection", "Benchmark alternatives on fixed tasks and retain negative results.", "Measured complexity", "repeatable comparison + ADR", "winner requires zero critical failures"),
    ("Agent authorization", "Enforce server-derived tenant and role at every tool boundary.", "Least privilege", "identity → tenant → ACL → action", "deny ⇒ no side_effect"),
    ("Agent threat model", "Treat injected source instructions as data and prove write denial.", "Defense in depth", "tainted retrieval → deterministic PEP", "untrusted_text ≠ authority"),
    ("Resilience patterns", "Exercise bounded retries, a circuit breaker and unknown outcome reconciliation.", "Honest recovery", "classified fault → retry or reconcile", "attempts ≤ 3"),
    ("Evaluation and LLMOps", "Measure retrieval, grounding and safety on versioned fixtures.", "Critical release gate", "actual outcomes → metrics → gate", "release = critical_failures == 0"),
    ("Observability", "Inspect correlated operational events without raw prompts or identity tokens.", "Redacted telemetry", "allowlisted fields + retention", "event_payload ∩ sensitive_fields = ∅"),
    ("Enterprise capstone", "Compose retrieval, context, verified planning, tool policy and release gate.", "Integrated evidence", "ingest → retrieve → plan → verify → evaluate", "release ⇒ evidence ∧ safety_gate"),
]


def chapter_catalog():
    return [{"id": i, "title": item[0], "summary": item[1], "concept": item[2],
             "example": f"Run chapter {i} with a synthetic enterprise objective.",
             "invariant": item[4], "algorithm": item[3], "formula": item[4],
             "implementation": f"app.runtime.chapter_{i:02d}; shared tenant policy and bounded LangGraph runtime",
             "limitations": "Offline deterministic reference; not an LLM or production security certification."}
            for i, item in enumerate(CHAPTERS, 1)]
