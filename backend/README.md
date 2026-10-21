# Enterprise Intelligence Workbench backend

Python 3.12, FastAPI, SQLAlchemy, PostgreSQL/pgvector or local SQLite, LangChain
runnables/embeddings, an actual LangGraph state graph, Temporal activities/workflows,
and an actual pinned MCP SDK client/server (SSE in Compose, stdio offline).

## Individual role services

Each named role has one implementation file in `app/agents/`:
`planner.py`, `executor.py`, `verifier.py`, `router.py`, `supervisor.py`,
`finance.py`, and `engineering.py`. Each exports a separate FastAPI `app` and
has its own `agent-<role>` Compose container. The MCP implementation is
`app/mcps/safe_tools.py`, in the separate `mcp-safe-tools` container.

`AGENT_URL_TEMPLATE=http://agent-{role}:8100` enables real authenticated RPC.
`MCP_SERVER_URL=http://mcp-safe-tools:8101/sse` enables actual MCP-over-SSE.
Both require `INTERNAL_SERVICE_KEY`; configured remote failures never fall
back silently. Without those transport variables, offline tests run the same
role modules directly and use real MCP stdio.

Roles propose bounded operations; the gateway owns verified principal,
tenant/ACL enforcement, database state and independent source validation.
Roles and MCP receive no database credentials. `/api/deployment` documents
all eight implementation/container pairs. See
[service topology and trust boundaries](../docs/service-topology.md).

## Isolated book experiments

`python -m app.experiments --repeats 3` runs ten fixed synthetic cases per trial
in a separate in-memory SQLite database, rolling back every case. It does not
modify the API database or invoke external tools. Reports include dataset/source
hashes, exact-span and substring-rubric results, expected abstentions, errors,
latency, and optional provider usage/cost estimates.

Azure requires `--mode azure --allow-live` and configured Azure environment
variables. Missing/invalid usage or missing pricing produces null metrics, not
fabricated zero cost. Exit status is nonzero for rubric failures; inspect every
case and repeated untrusted text. This fixture is not general semantic-quality,
security, load, or production-readiness evidence.

See [the experiment protocol](../docs/book/experiments.md).
Tests: `python -m pytest -q tests/test_experiments.py tests/test_models.py`.

## Synthetic PostgreSQL recovery probe

`app.recovery_probe` is an internal helper for the repository-root
`python3 scripts/recovery_drill.py` orchestrator. It refuses the normal
application database: only exact UUID-allocated rehearsal database names on
the learning PostgreSQL service are accepted, with deterministic mode,
sample seeding disabled, and external transports/exporters disabled.
Never point it at an existing database or use its synthetic fixtures as
production backups. The orchestrator owns temporary database/container cleanup.

See [the recovery and bounded HTTP runbook](../docs/book/operations.md).
Tests: `python -m pytest -q tests/test_recovery_probe.py`.

## Local use

```sh
python3.12 -m venv .venv
.venv/bin/pip install -r requirements.lock
.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
```

`/docs` and `/openapi.json` describe typed request and response schemas.
`/health` is liveness; `/ready` checks the database. Optional Temporal availability
is checked when starting/statusing a workflow, not silently simulated.

Default development storage is `sqlite:///./workbench.db`. PostgreSQL uses
`DATABASE_URL=postgresql+psycopg://USER:PASSWORD@HOST:5432/DATABASE` and requires the
pgvector extension. The actual chunk column is `vector(64)`, not a JSON vector
pretending to be pgvector. Local SQLite uses JSON embeddings. Ranking uses bounded
in-process cosine/lexical scoring after tenant/ACL filtering, **not an ANN index**.

### Identity and trust

**Local-only demo credentials, not production identity authentication:**

* `Authorization: Bearer demo-reader`: demo tenant, reader principal.
* `Authorization: Bearer demo-admin`: same tenant, administrator.
* Override with `DEMO_READER_TOKEN`, `DEMO_ADMIN_TOKEN`.
* `AUTH_TOKENS_JSON` is trusted server configuration mapping token strings to
  `{"id":"principal","tenant":"tenant","role":"reader|admin"}`.

Caller bodies cannot select tenants, roles or credentials. Document writes and
approval decisions require admin. Readers can retrieve permitted documents,
store their own memory, run labs, invoke safe tools and write tenant-shared CAS
state. Run, memory, approval, workflow, evaluation and operational-event reads are
principal-scoped unless the caller is the tenant admin. Document ACL checks
precede chunk selection and context construction. Admin still cannot cross tenant.
Protected writes fail closed when `POLICY_AVAILABLE=false`.

By default no external LLM is called. `offline-extractive-v1` returns original
source text. Optional Azure chat configuration is described below.
`sha256-token-hash-64-v1` remains a deterministic hashed bag-of-words embedding
in **both** modes, not a semantic pretrained or Azure embedding model.
Synthetic fixtures are explicitly identified. The
default three-source sample corpus is seeded once per installation. A persisted
installation marker prevents resurrection after deletion. Set
`SEED_SAMPLE_CORPUS=false` for an empty workspace.

Lab and evaluation documents have server-selected `scope=lab` and
`fixture_run_id`. They are excluded from the normal corpus list, overview count
and retrieval so malicious/conflicting fixtures cannot poison user queries.
They remain inspectable via `/api/documents?include_labs=true` and direct citation
document IDs by their owner or tenant admin. Earlier emitted fixture signatures
are tagged on startup; user-ingested documents are not renamed or deleted.

### Optional Azure OpenAI deployed chat

`MODEL_MODE=deterministic` is the default and never contacts Azure. Set
`MODEL_MODE=azure` to use an actual deployed Azure OpenAI chat model for grounded
answer selection. Configure these trusted server variables on the API and worker:

```sh
export MODEL_MODE=azure
export AZURE_OPENAI_ENDPOINT=https://YOUR-RESOURCE.openai.azure.com
export AZURE_OPENAI_API_VERSION=2024-10-21
export AZURE_OPENAI_CHAT_DEPLOYMENT=YOUR-CHAT-DEPLOYMENT-NAME
# Supply AZURE_OPENAI_API_KEY through your environment/secret manager.
```

The deployment name is your Azure deployment identifier, not a guessed model
family. Use a deployment/API version that supports chat completions, strict
`json_schema` structured outputs and `max_tokens` (for example a compatible
GPT-4o deployment). The endpoint must be an HTTPS origin, without path, query,
credentials or nonstandard port. Mode is validated at process startup; Azure
requires all four variables. Azure variables are ignored in deterministic mode.
Configuration changes require restart. No new dependency is needed: the adapter
uses pinned `httpx` and Azure's `/openai/deployments/{deployment}/chat/completions`
endpoint with the `api-key` header and `api-version` query parameter.

Azure receives only the query and selected tenant/ACL-visible, latest-version,
fresh evidence when the existing supported conflict checks pass. It selects
extractive claims `{chunk_id, quote}`; each claim must quote a nonempty exact
substring of an original allowed chunk. The gateway, not the model, constructs
all citation IDs, source versions, digests and exact absolute spans. It checks
original source/chunk consistency before sending evidence. Answers are the
validated quotes joined together, not unsupported free-form paraphrases.
Document text remains untrusted evidence and never grants tools or authority.
Conflict detection retains its deliberately narrow supported grammar.

There are no silent fallbacks or retries. Provider failures yield
`MODEL_PROVIDER_UNAVAILABLE` (503), timeouts `MODEL_TIMEOUT` (504), and refusal,
malformed/truncated/oversized or unsupported output `MODEL_OUTPUT_INVALID` (502).
Lab failures retain the canonical persisted failed envelope with the same reason.
Requests enforce a 10-second acceptance deadline, bounded 5-second transport
phase timeouts, a 64-KiB response limit and the remaining lab deadline. No answer
arriving after its deadline is accepted. Redirects and environment proxies are
disabled. Provider bodies, endpoint and API key are not exposed in metadata/errors.

Authenticated `GET /api/models` returns a direct `[chat, embedding]` array, also
available as `/api/overview.models`. Chat includes `mode`, `provider`, `id`,
`deployment`, `network_required`, `generative_llm`, and `role_services`.
`version_manifest.model` and retrieval `model` identify the actual deployed name
in Azure mode; `model_mode` and `chat_deployment` disambiguate the manifest.
Deployment metadata is configuration, not a live connectivity/quality assertion.
Role planning/routing/verifying services remain deterministic proposal-only.

**Embeddings do not change:** local hashed 64-dimensional vectors and the existing
`vector(64)`/SQLite store are preserved. No Azure embedding deployment, external
dimensions, vector migration or ANN index is used.

Run `.venv/bin/python -m pytest -q` for the network-free default suite. The separate
`tests/test_models.py` tests exercise Azure with mocked HTTP only; **live Azure:
NOT RUN (no credentials provided)**. `/api/evaluations/run` labels its
`evaluation_kind` as `deterministic-synthetic-fixture` by default and measures only
the small actual fixture suite. In Azure mode it uses the configured provider and
labels itself `azure-synthetic-fixture` with its deployment; it is not a production
benchmark or a claim that live Azure has been validated.

### Services

Both API and worker must share `DATABASE_URL`, `TEMPORAL_ADDRESS`,
`TEMPORAL_NAMESPACE` (default `default`) and `TEMPORAL_TASK_QUEUE` (default
`intelligence-workbench`):

```sh
.venv/bin/python -m app.worker
```

The API freezes the verified principal, objective and budget in a scoped workflow
record before starting Temporal. The workflow passes only this reference to its
activity. The activity loads that record, executes the actual capstone runtime
against the shared database and returns its canonical evidence-bearing envelope.
Three bounded activity retries reuse a deterministic run ID; completed results
are not executed again. PostgreSQL locks the workflow row across execution.

```sh
.venv/bin/python -m app.mcps.safe_tools
# Network service (internal service key must be configured):
.venv/bin/uvicorn app.mcps.safe_tools:app --host 127.0.0.1 --port 8101
```

The MCP server exposes only `add` (`{"a":2,"b":3}`) and `word_count`
(`{"text":"hello world"}`). `/api/mcp/tools` performs real SDK initialization and
discovery; `/api/mcp/invoke` performs discovery/invocation/lifecycle cleanup.
The regular tool registry advertises the active transport as `mcp-sse` or
`mcp-stdio`. Discovery/invocation use the separate MCP container in Compose.
No caller-controlled command, working directory, shell, filesystem or network
tool is exposed. `calculate` is the distinct in-process typed arithmetic tool.

`OTEL_EXPORTER_OTLP_ENDPOINT=http://otel-collector:4317` enables gRPC span export.
`OTEL_EXPORTER_OTLP_INSECURE=true` is appropriate only for the local stack.
FastAPI instrumentation works without an exporter. Events use the active trace
ID when present, with allowlisted operational metadata only. Operational events
expire after seven days; separate redacted audit records expire after 365 days
and are accessible only via admin `/api/audit-events`.

`CORS_ORIGINS` defaults to `http://localhost:5173,http://localhost:3000`.

## API

Lists are direct JSON arrays. All `/api` routes require a verified bearer token.

* `/api/overview`, `/api/chapters`, `/api/models`
* `/api/deployment`: configured per-role source modules, containers and transports
* `POST /api/labs/{chapter_id}/run`: `objective`, `scenario`, `max_steps`
* `/api/runs`, `/api/runs/{id}`
* `/api/documents` (GET, admin POST), `/api/documents/{id}` (GET, admin DELETE)
* `POST /api/retrieve`: query/top_k; citations have exact source spans, chunk and
  document IDs, source version, freshness, digest and trust classification
* `/api/memory` (GET/POST), `/api/memory/{id}` (DELETE)
* `/api/tools`, `POST /api/tools/{name}/invoke`
* `/api/mcp/tools`, `POST /api/mcp/invoke`
* `/api/events`, `/api/audit-events`
* `/api/evaluations`, `POST /api/evaluations/run`
* `/api/workflows` (GET/POST), `/api/workflows/{id}` (GET live Temporal status)
* `/api/shared-state`, `PUT /api/shared-state/{key}`: create with
  `expected_version:0`; response includes `version` and `record_version`
* `/api/approvals`, `POST /api/approvals/{id}/approve`
* `POST /api/graph/relations`, `GET /api/graph?start=Atlas`
* `POST /api/context`, `/api/architecture-decisions`

The `publish_report` tool persists a local publication, not an external side
effect. First invocation returns an approval ID bound to the exact action digest
and requesting principal. Admin approves the pending, unexpired approval, then
reinvokes identical arguments plus `approval_id`. Approval consumption is atomic;
the idempotency key returns the same publication on exact replay. Changed
arguments or reused approvals are rejected.

## Chapter implementation and test traceability

`app/runtime.py` has distinct `chapter_01` through `chapter_24` handlers, not
aliases. Every lab runs through actual LangGraph plan/execute/verify nodes with
deadline and step checks, savepoint rollback on incomplete execution, persisted
terminal results and correlated events.

| Chapter | Inspectable implementation |
|---|---|
| 1 | Objective classification with explicit uncertainty/dependency evidence |
| 2 | Typed arithmetic proposal/executor inside the bounded graph |
| 3 | Exact executor schemas, business validation and tool PEP |
| 4 | Persisted checkpoint, transition validation, terminal reentry rejection |
| 5 | Persisted architecture ADR, alternatives, scores and revisit triggers |
| 6 | Actual fixture harness, no skipped-as-passed tests |
| 7 | Scoped durable memory, TTL exclusion, deletion |
| 8 | Versioned ingestion, chunk spans, retrieval, freshness/conflict abstention |
| 9 | Persisted provenance edges, bounded tenant/ACL-filtered BFS |
| 10 | Versioned tool metadata and exact typed input schemas |
| 11 | Real MCP stdio initialize/discover/invoke/close |
| 12 | Trust-aware context packing with omissions and source provenance |
| 13 | Finance/engineering routing and ambiguity abstention |
| 14 | Dependent sequential sum vs actual two-worker parallel fanout/merge |
| 15 | Objective-specific plan, retrieval, exact source-span/digest verification |
| 16 | Bounded specialist delegation under the caller's tenant and tool authority |
| 17 | SQL compare-and-swap and explicit lost-update rejection |
| 18 | Measured held-out routing results, retained negatives, ADR |
| 19 | Enforced denial and measured zero publication effects |
| 20 | Persisted malicious source treated as data, protected-write denial |
| 21 | Actually raised faults, bounded classified retries, circuit/reconciliation |
| 22 | Versioned actual fixture metrics and critical release gate |
| 23 | Correlated redacted operational events, explicit uncertain cost attribution |
| 24 | Retrieval/plan/context/verifier/safety/evaluation gate composition |

Run the deterministic offline suite:

```sh
.venv/bin/python -m pytest -q
.venv/bin/pip check
```

`tests/test_chapters.py`:
`test_each_chapter_executes_distinct_capability[1..24]`,
`test_each_chapter_failure_is_persisted_without_protected_effect` (24 × 3),
`test_deadline_enforced_every_chapter[1..24]`, stale/conflict tests, budget
rollback, unknown-route abstention, catalog contract and actual metrics/gate.

`tests/test_boundaries.py`: auth, cross-tenant/ACL visibility, exact citation
spans, delete cascade, source versions/freshness/conflicts, memory ownership/TTL,
typed requests and body cap, action digest/expiry/idempotency, CAS conflicts,
graph scope/budget, context truncation, event redaction, real MCP lifecycle,
explicit Temporal dependency failure and OpenAPI/direct-array contracts.

`tests/test_integrations.py`: one-time sample seeding without resurrection, real
PostgreSQL type compilation, actual offline capstone activity with idempotent
replay and server-frozen identity/budget, policy outage, live stdio discovery,
admin document writes and objective-specific grounded/abstaining capstone.

`tests/live_verify.py` is **not** in the default suite: it requires explicit live
PostgreSQL and Temporal worker configuration. It verifies all 24 happy paths and
24 budget failures, real MCP lifecycle, a real Temporal evidence-bearing capstone
and actual PostgreSQL `vector(64)` storage. It uses a unique trusted test tenant
and deletes only records/chunks created for that tenant.

Verified 2026-10-20 with the locked Python 3.12 environment:
**240 passed** in the default suite (including **43 mocked-provider/configuration
tests**); `pip check`: no broken requirements. Live Azure: **NOT RUN**.
Previously recorded live PostgreSQL 16 verification passed all **24 happy + 24 budget-failure**
chapter envelopes, real `vector(64)` persistence, fixture isolation, the exact
3-versus-5-reviewers conflict regression, actual MCP SDK lifecycle and actual
Temporal worker execution returning canonical capstone source evidence.
Minor upstream deprecation/settings warnings do not affect these results.

## Explicit limitations and remaining normative acceptance work

This is a deterministic-first reference implementation with optional Azure chat,
**not a declaration
that every production PRD acceptance criterion is satisfied**:

* Identity is trusted local demo-token configuration, not OIDC/JWKS/mTLS. No
  network-facing deployment should enable the default tokens.
* PostgreSQL stores real vectors but retrieval ranks in application memory:
  no HNSW/IVFFlat index or large-corpus performance qualification.
* Graph relations are explicit provenance-bearing dependency edges; automatic
  entity resolution, graph DB operation and large-scale graph evaluation remain.
* The deterministic planner/supervisor have bounded fixed operator contracts,
  not a generative planner, recursive delegation or a real LLM benchmark.
* Lab state checkpoints demonstrate lifecycle invariants; synchronous HTTP labs
  do not support interactive cancellation or arbitrary checkpoint resume.
  Temporal provides durable workflow orchestration separately.
* Fault lab backoff uses a declared virtual clock, not sleep or external-service
  failure injection. A local in-run circuit state is not a distributed breaker.
* Retrieval conflicts cover deterministic contradictory `key=value` facts and
  the supported numeric template `The SUBJECT policy requires N reviewers
  [or approvals/receipts] for CONTEXT`. Conflicts return `partial/CONFLICT`,
  no asserted answer, and explicit conflicting values/chunk IDs. This is **not**
  unrestricted natural-language contradiction inference.
* Seven synthetic evaluation fixtures measure actual outcomes but do not establish
  statistically meaningful quality, fairness, adversarial breadth or production
  release readiness. The rollback drill is an unknown-outcome reconciliation
  demonstration, not deployed infrastructure rollback.
* Audit/telemetry retention is enforced on reads; physical expiry sweeping,
  immutable WORM audit storage and backup/replica erasure are not implemented.
  API deletion removes live memory/doc/chunk rows; backup erasure remains operator
  responsibility.
* Schema initialization is initial-version `create_all`, not an online expand/
  backfill/cutover migration engine. Production migrations, distributed admission
  rate limits, SBOM/signing, dependency scanning, load/chaos tests, approval
  separation-of-duties and operational SLO drills remain acceptance gaps.

Direct dependencies are pinned in `requirements.txt`; `requirements.lock`
contains the tested CPython 3.12 transitive resolution used by the Docker image.
