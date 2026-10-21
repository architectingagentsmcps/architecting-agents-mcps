# Chapter-to-capability traceability

The source of requirements is the parent PRD package, including each chapter's
normative technical specification and the shared repository contract. This
application is a single integrated companion lab; it does not alter the draft
PRDs or mark their manuscript/editorial checkboxes complete.

All chapter experiments enter `POST /api/labs/{chapter_id}/run`, use the shared
envelope, and are inspectable through `/api/runs` and `/api/events`. The React
chapter catalog and knowledge base provide the learning explanation. Runtime
implementation and test identifiers are recorded with the executed evidence;
the route alone is **not** proof of the invariant.

Named runtime roles now live individually under `backend/app/agents/` and run
in seven separate Compose containers. Chapters 13, 15 and 16 (plus evaluation
and the Temporal capstone) invoke those real services in Docker. The single
MCP server lives in `backend/app/mcps/safe_tools.py` and its own container.
See [service topology](service-topology.md) for exact mappings and
[separated-service evidence](evidence/separated-services.json) for all-role
participation, stopped-service rejection and recovery.

| Chapter | Primary increment / produced contract | Negative proof obligation | Surface |
|---:|---|---|---|
| 01 | Workflow versus bounded agent baseline | Compare equal inputs and disclose adapter differences | Labs / pattern comparison |
| 02 | Explicit runtime lifecycle, budget and stop | No work after budget exhaustion | Labs / runs |
| 03 | Typed tool boundary | Rejected tool proposals have no protected effect | Tools / labs |
| 04 | Versioned execution state | Reject invalid transition and stale state | Runs / shared state |
| 05 | Architecture decision record | Explain a condition where the recommended pattern is wrong | Labs / Knowledge Base |
| 06 | Deterministic fixture runner | A deliberately failing fixture must fail the gate | Evaluation |
| 07 | Scoped TTL memory | No cross-tenant or expired memory exposure; deletion works | Memory |
| 08 | Source/chunk/citation provenance | Abstain on unsupported, stale or conflicting evidence | Ingested Data / retrieval |
| 09 | Bounded graph evidence | Invisible nodes/edges do not cross the resource boundary | Labs / graph evidence |
| 10 | Versioned tool descriptors | Descriptors agree with validated executor arguments | Tools |
| 11 | MCP protocol adapter | Dependency/protocol failures are explicit, not successful empty results | MCP / tools |
| 12 | Provenance-preserving context | Untrusted text cannot grant authority; truncation retains provenance | Labs / context |
| 13 | Routing contract | Unsupported task category abstains rather than guessing authority | Labs / routing |
| 14 | Sequential/parallel aggregation | Bound fan-out and expose branch failure | Labs / workflows |
| 15 | Planner/executor separation | A plan cannot authorize its own tool action | Labs / tools |
| 16 | Bounded supervisor delegation | Delegation cannot widen principal scope or budget | Labs / delegation |
| 17 | Shared findings / compare-and-swap | A stale version cannot overwrite the newer value | Shared State |
| 18 | Common-workload pattern comparison | No invented latency/cost or unequal workload conclusions | Labs / comparison |
| 19 | Policy decision and resource enforcement | Denial or unavailable enforcement has no protected effect | Tools / approvals |
| 20 | Threat-control-test mapping | Reproduce a specific untrusted-input failure safely | Labs / Knowledge Base |
| 21 | Retry/reconciliation boundary | Never convert uncertain write outcome into safe blind retry | Labs / failure scenarios |
| 22 | Versioned quality gate | Critical case regression blocks a passing average | Evaluation |
| 23 | Correlated metadata-only observability | Sensitive payloads do not enter event fields | Events / runs |
| 24 | Integrated capstone result | Tenant policy, evidence and budget survive composition | Labs / evaluation / workflows |

## Common Must requirements

| Requirement | Implementation surface | Verification |
|---|---|---|
| `CHxx-FR-01` Primary capability | Chapter runtime plus resource APIs | Chapter-specific deterministic tests; HTTP walkthrough |
| `CHxx-FR-02` Typed explicit I/O | Pydantic / OpenAPI / tool schemas | Valid and malformed input tests; OpenAPI published to UI |
| `CHxx-FR-03` Offline path | Deterministic local model and synthetic fixtures | Backend tests without provider credentials |
| `CHxx-FR-04` Failure outcomes | Envelope status and stable reason taxonomy | Failure scenarios and negative tests |
| `CHxx-FR-05` Shared integration boundary | Shared API/run/evidence contracts | Downstream capstone tests and deployment smoke |
| `CHxx-FR-06` Reproducible operations | Root README and operations guide | Compose configuration, clean build and service checks |

## Learning artifacts

- The UI supplies chapter concept flashcards, illustrated concept previews,
  architecture, algorithms/formulas, adapter/model explanations, code-reading
  guides, glossary and framework explanations.
- Each chapter has a Check My Understanding question set, plus a project
  overview set. These are educational checks, not certification exam material.
- [Design decisions and exercises](design.md) include a pattern card,
  alternatives, diagram review guidance, a decision worksheet, transfer tasks
  and explicit misconceptions.
- [The editable diagram](architecture.mmd) separates resource policy, runtime,
  retrieval, tools, application state and Temporal history.

## Release interpretation

Consult [the verification record](verification.md) for actual executed tests,
environment and remaining limits. Synthetic fixture version and adapter names
must accompany evaluation output. No requirement is considered proven merely
because this table contains a row. The parent package's 20 capstone acceptance
cases include production/deployment/recovery gates beyond this local lab; the
ones without executed evidence remain **NOT RUN**.
