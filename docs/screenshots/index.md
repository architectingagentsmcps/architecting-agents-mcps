# Book screenshot atlas

Captured: 2026-10-20T17:21:21.456Z

198 actual screenshots from the running application. PNGs use a 1600 x 1100 CSS-pixel viewport and 2x pixel density (3200 pixels wide for full viewport captures). Component captures crop to the full readable card. All files and folders are lowercase.

## Reproduce

Start the stack with `docker compose up --build -d`. In `frontend`, run `npm ci`, then `npm run screenshots:book`. Uses installed Chrome on macOS; elsewhere run `npx playwright install chromium` first or set `PLAYWRIGHT_EXECUTABLE_PATH`. Optional `WORKBENCH_URL` changes the origin; `TEMPORAL_UI_PORT` overrides 8088. Requires the public local demo-reader token, the seeded synthetic expense policy, and Docker CLI. Use synthetic data only. The script runs two labs per chapter and starts a real Temporal workflow, persisting new runs/events/history. It aborts on missing chapters/questions, wrong lab outcomes, broken Swagger, browser errors, or unhealthy containers.

## Editorial notes

These are captured deterministic executions, not live Azure experiments. Each lab figure has a sibling JSON envelope for traceability. Shared screens illustrate controls; chapter figures demonstrate real successful and budget-limited execution. Do not interpret empty list screens as completed workflows. Docker status is a browser-rendered capture of real CLI output, not Docker Desktop. The files retain their native resolution; crop for print rather than shrinking dense interfaces to an unreadable full-page image. Repeated captures overwrite matching filenames, not unrelated assets.

## Chapters

| Chapter | Topic and illustrated functionality | Figures |
|---|---|---|
| 1 | [Agent vs workflow](chapters/ch01-agent-vs-workflow/index.md) | 7 |
| 2 | [Bounded agent runtime](chapters/ch02-bounded-agent-runtime/index.md) | 7 |
| 3 | [Tool boundary](chapters/ch03-tool-boundary/index.md) | 7 |
| 4 | [Agent state](chapters/ch04-agent-state/index.md) | 7 |
| 5 | [Architecture selection](chapters/ch05-architecture-selection/index.md) | 7 |
| 6 | [Agent test harness](chapters/ch06-agent-test-harness/index.md) | 7 |
| 7 | [Memory patterns](chapters/ch07-memory-patterns/index.md) | 7 |
| 8 | [RAG capability](chapters/ch08-rag-capability/index.md) | 7 |
| 9 | [Graph retrieval](chapters/ch09-graph-retrieval/index.md) | 7 |
| 10 | [Tool registry](chapters/ch10-tool-registry/index.md) | 7 |
| 11 | [MCP integration](chapters/ch11-mcp-integration/index.md) | 7 |
| 12 | [Context engineering](chapters/ch12-context-engineering/index.md) | 7 |
| 13 | [Routing patterns](chapters/ch13-routing-patterns/index.md) | 7 |
| 14 | [Workflow patterns](chapters/ch14-workflow-patterns/index.md) | 7 |
| 15 | [Planner executor](chapters/ch15-planner-executor/index.md) | 7 |
| 16 | [Supervisor pattern](chapters/ch16-supervisor-pattern/index.md) | 7 |
| 17 | [Shared state](chapters/ch17-shared-state/index.md) | 7 |
| 18 | [Pattern selection](chapters/ch18-pattern-selection/index.md) | 7 |
| 19 | [Agent authorization](chapters/ch19-agent-authorization/index.md) | 7 |
| 20 | [Agent threat model](chapters/ch20-agent-threat-model/index.md) | 7 |
| 21 | [Resilience patterns](chapters/ch21-resilience-patterns/index.md) | 7 |
| 22 | [Evaluation and LLMOps](chapters/ch22-evaluation-and-llmops/index.md) | 7 |
| 23 | [Observability](chapters/ch23-observability/index.md) | 7 |
| 24 | [Enterprise capstone](chapters/ch24-enterprise-capstone/index.md) | 7 |

## Shared surfaces and deployment

- [shared/dashboard.png](shared/dashboard.png): Live service summary and chapter learning paths.
- [shared/about.png](shared/about.png): Project purpose, learning sequence, and trust boundaries.
- [shared/concept-preview.png](shared/concept-preview.png): Illustrated enterprise question-to-evidence walkthrough.
- [shared/concept-flashcards.png](shared/concept-flashcards.png): Interactive concept flashcards with chapter links.
- [shared/architecture.png](shared/architecture.png): System components, responsibilities, and trust boundaries.
- [shared/formulas.png](shared/formulas.png): Chapter formulas and algorithm explanations.
- [shared/models.png](shared/models.png): Current model mode and safe deployment metadata from the backend.
- [shared/code-explained.png](shared/code-explained.png): One module/container per agent and MCP server, with code walkthroughs.
- [shared/glossary.png](shared/glossary.png): Searchable terms; abbreviations are collapsed by default.
- [shared/frameworks.png](shared/frameworks.png): Technologies used and their integration boundaries.
- [shared/ingested-documents.png](shared/ingested-documents.png): Ingested synthetic documents, versions, ACLs, and source inspection.
- [shared/retrieval.png](shared/retrieval.png): Evidence-based retrieval with provenance and scoped context.
- [shared/graph.png](shared/graph.png): Knowledge relationships and architecture decision records.
- [shared/runs.png](shared/runs.png): Persisted real lab runs and bounded terminal outcomes.
- [shared/temporal-workflows.png](shared/temporal-workflows.png): Durable workflow controls and links to Temporal history.
- [shared/events-traces.png](shared/events-traces.png): Correlated, redacted events from real lab executions.
- [shared/evaluations.png](shared/evaluations.png): Versioned evaluation cases and release-gate controls.
- [shared/memory.png](shared/memory.png): Scoped memory with expiry and deletion controls.
- [shared/tools-mcp.png](shared/tools-mcp.png): Tool registry and real MCP discovery/invocation controls.
- [shared/approvals.png](shared/approvals.png): Human review of bound side-effect proposals.
- [shared/shared-state.png](shared/shared-state.png): Versioned shared state with compare-and-swap controls.
- [shared/api-explorer.png](shared/api-explorer.png): Live OpenAPI catalog and authenticated request builder.
- [shared/ingested-source-chunks.png](shared/ingested-source-chunks.png): Persisted source inspection: document version, ACL, digest, original chunk text, and exact character offsets checked against the source.
- [shared/active-model-metadata.png](shared/active-model-metadata.png): Safe live configuration reports the active mode, provider, deployment, and deterministic proposal-only agent roles; no endpoint or credential is exposed.
- [shared/retrieval-citations.png](shared/retrieval-citations.png): Real retrieval answer with permitted source citations, exact quoted spans, candidate scores, and honest terminal status.
- [shared/mcp-live-result.png](shared/mcp-live-result.png): Actual authenticated MCP SSE invocation returns the addition result from the separate safe-tools server container.
- [shared/temporal-completed-result.png](shared/temporal-completed-result.png): A workflow started through the real UI completed on the Temporal worker. The persisted detail reports actual status, task queue, bounded result, and a link to durable history.
- [shared/temporal-ui-history.png](shared/temporal-ui-history.png): Actual Temporal Web UI history for a completed workbench workflow, including durable events; not a simulated workbench diagram.
- [shared/swagger-ui.png](shared/swagger-ui.png): Real Swagger UI rendered through the same-origin nginx proxy, including the live API operations.
- [deployment/docker-compose-running.png](deployment/docker-compose-running.png): Actual docker compose ps output: all seven agents, safe-tools MCP, PostgreSQL, API, React/nginx, Temporal server/UI/worker, and OTel collector running. Browser-rendered CLI snapshot, not a Docker Desktop screenshot.

[Machine-readable image manifest](manifest.json) · [Actual Docker status evidence](deployment/docker-compose-status.json)
