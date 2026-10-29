# Enterprise Intelligence Workbench

## Enterprise Engineering Extension

The optional authenticated-tenant API admission gate and its tests are documented
in [engineering admission](docs/engineering-admission.md). It is off by default,
process-local, and separate from authorization, per-run budgets, durable recovery,
and production provider quotas. Its inclusion does not qualify the companion for
production. Existing tool, approved-memory, evaluation, and MCP walkthroughs remain
the owning implementation paths; the manuscript links them into one learning route.

A Python + React learning workbench for the **24 Architecting Intelligent
Agents chapter PRDs**. One shared application connects the chapter increments:
bounded execution, typed tools, scoped memory, provenance-aware retrieval,
orchestration, authorization, evaluation and operational evidence.

The default model path is **deterministic and local**, not a hosted LLM and not
a claim of general intelligence. No model download, API key or paid provider is
required. The educational UI explains which algorithms actually run.

## Book-matched reader delivery

For the book's `book-2026.10.24.6` reader delivery, start with the complete
companion ZIP supplied through the same authorized channel as the book.
Open its root `START-HERE.html`: it includes the opening labs, this Workbench,
and all 24 standalone Study Coach projects. GitHub invitations are **not**
required to execute those bundled sources. Initial Docker/package installation
still requires internet access.

Use [the reader-release guide](docs/reader-release.md) for verification, source
locations and optional GitHub access. The ZIP manifest records exact source
commits and the matching EPUB checksum. Keep its verified original and work in
a separate exercise copy; a moving `main` branch is not the frozen book delivery.

## Four runnable agent-development labs

The book's Chapters 3, 7, 11 and 12 now include connected Workbench labs for:

- [Versioned prompts, roles, examples and evaluation](docs/learning-prompts.md).
- [Provider-native tool calls and bounded dispatch](docs/learning-native-tools.md).
- [Owner-approved memory flowing into model context](docs/learning-memory-context.md).
- [Real MCP tools, resources, prompts and capability/version inspection](docs/learning-mcp-capabilities.md).

Install `backend/requirements.lock` into a Python 3.12+ virtual environment, enter
`backend`, then run `python -m app.development_lab prompts`, `tools`, `memory`
or `mcp` with that interpreter. These default paths use no model key and a
separate in-memory database. The MCP path starts an actual local subprocess.
The separate native Azure path requires `--provider azure --allow-provider` and
private valid configuration; it never falls back after failure. No live-provider
qualification is implied by the scripted or mock-HTTP tests.

### Advanced transfer exercises

[Consistent Azure opt-in](docs/azure-mode.md) documents `--no-mock` for every
existing chapter proposer, the opening lab, Workbench native tools, provider
evaluation and extraction experiments. These optional front doors reuse existing
adapters and keep the original deterministic commands and retained evidence
unchanged. The flag authorizes potentially paid model calls, not real business
effects or removal of approval/sandbox boundaries.

[Measured native-provider evaluation](docs/learning-provider-evaluation.md)
adds exact task-answer checks, two prompt versions, request/deadline budgets,
latency/usage reporting and an explicitly opt-in live run. From `backend`, run
`python -m app.provider_evaluation` for the no-network fixture rehearsal.
Live execution needs `--provider azure --allow-provider` and approved private
configuration; missing usage or prices are not reported as zero.

The complete companion ZIP also includes Chapter 7's bounded episodic/semantic
memory extension with consent-gated Azure embedding/cosine retrieval and a
model-bound vector cache, Chapter 11's separately pinned advanced MCP lab and Chapter
22's evaluator launcher. Their own README guides explain setup and boundaries;
the advanced MCP SDK does not replace this application's pinned SDK.
In Chapter 7, `python -m pilot.memory_context --no-mock` explicitly selects and
authorizes actual Azure embedding calls after private configuration.

## Book-readiness companion

The [book package](docs/book/index.md) contains authored learning contracts for
all 24 chapters, simpler-alternative decision tables, literal implementation
disclosures, practical acceptance milestones, a chapter/code/test/figure
matrix, an editorial figure shortlist, and explicit publication gates.
Learning contracts remain available within every chapter. Publication gates
and operational evidence are maintained in the book documentation, not in the
learner or admin menus. The companion preview version is
`1.1.0-book-preview.1`; this is not production certification.

Start with the [three-container learning quickstart](docs/book/quickstart.md),
then use the full 15-container stack for remote agents/MCP and Temporal.
The original full-stack default is unchanged. A non-destructive preflight is
available as `python3 scripts/doctor.py`.

The [experiment protocol](docs/book/experiments.md) compares repeated
deterministic/Azure extraction trials on a fixed isolated synthetic dataset.
Azure requires explicit live consent and configured credentials. Missing usage
or pricing remains unavailable rather than becoming zero. Independent
clean-machine verification, live Azure measurements, editorial approval, and
production operations remain explicit pending gates.

An isolated [recovery and bounded HTTP rehearsal](docs/book/operations.md) is
available as `python3 scripts/recovery_drill.py --requests 40 --concurrency 2 --max-p95-ms 2000`.
It allocates only new synthetic databases on the separate learning PostgreSQL
service, verifies a real dump/restore, measures a disposable loopback gateway,
and removes its own temporary databases/containers. It never dumps or restores
the existing workbench database. Its recorded results remain in the
[operational evidence](docs/evidence/book-operations.json); they are not
production RTO/RPO or capacity measurements.

Regenerate/check the documentation with `npm run book:build` and
`npm run book:check` in `frontend`. See [operational drills](docs/book/operations.md)
and [editorial/accessibility policy](docs/book/editorial.md) before publication.
The companion chapters embed seven relevant screenshots each, with captions,
reading prompts, and execution-evidence links. To update the original chapter
writing guides as well, use `npm run book:build -- --with-writing-guides` and
`npm run book:check -- --with-writing-guides`. Managed screenshot sections
preserve the guides' original author text.

## Run with Docker Compose

Prerequisites: Docker Desktop (or a Docker Engine with the Compose v2 plugin),
an internet connection for the initial image/package build, and unused local
ports. Run these commands **from this directory**:

```bash
cp .env.example .env
docker compose up --build -d
docker compose ps
docker compose logs --tail=100 backend worker
```

| Surface | Default URL |
|---|---|
| Workbench | http://localhost:8080 |
| Backend Swagger / interactive OpenAPI | http://localhost:8000/docs |
| OpenAPI JSON | http://localhost:8000/openapi.json |
| Temporal UI / real workflow history | http://localhost:8088 |
| API availability | http://localhost:8000/health |
| Dependency readiness | http://localhost:8000/ready |

The workbench also exposes Swagger through its same-origin `/docs` proxy.
Change host ports in `.env` if needed; API calls within the React application
use the same-origin proxy. Links to separate services use their documented
default ports.

The initial credentials are **public local-lab values**: `demo-reader` and
`demo-admin`. These are bearer tokens for fixed synthetic principals, not
passwords or production authentication. The UI lets you choose the demo
principal. If you change the token values in `.env`, supply the corresponding
token in the UI. PostgreSQL's initial lab password is also deliberately public.
Do not expose this deployment outside loopback.

The stack contains:

- PostgreSQL 16 with the pgvector extension and a named persistent volume.
- Python FastAPI API, SQLAlchemy persistence, and validated Pydantic contracts.
- LangChain local adapters and LangGraph execution.
- Temporal server, a Python workflow worker, and Temporal UI.
- A local MCP protocol tool adapter.
- OpenTelemetry SDK instrumentation and an OTLP collector.
- React + TypeScript + Vite, served through nginx.

Each named agent now has its own implementation file and container:
**planner, executor, verifier, router, supervisor, finance and engineering**.
The existing safe-tools MCP server also has its own file and container
(`mcp-safe-tools`, exposing `add` and `word_count`). In Compose, real HTTP/SSE
calls cross these service boundaries; no in-process fallback hides a stopped
service. See [the complete service topology](docs/service-topology.md).

First boot includes Temporal's database/schema setup. Wait for healthy services
rather than interpreting an empty workflow list as a successful workflow.
See [operations and troubleshooting](docs/operations.md).

## Model mode: deterministic or Azure OpenAI

The book-matched release uses a **closed, fail-closed answer policy** in both modes. It returns only the demo's recognized ownership, dependency, numeric availability/budget, and expense-policy facts, with task-matching exact source spans. Matching words alone do not establish support. Unsupported prose/questions return `partial` with `ANSWER_POLICY_REJECTED`; rejected Azure quotes never trigger a deterministic fallback. This intentionally narrows earlier general passage copying. It is not general semantic understanding or comprehensive prompt-injection protection.

The rule set is in `backend/app/answer_policy.py`. The versioned twelve-case experiment uses exact expected answers and critical negative cases; any failed row blocks its release gate. The earlier thirty-trial report remains historical, including its adverse repetitions. These corrections are part of the committed book-matched source release; the old screenshot/evidence baseline remains a separate historical revision.

The server-side `MODEL_MODE` flag defaults to `deterministic`. To use an actual
Azure OpenAI **chat deployment**, set the following in your local `.env`
(never commit real credentials):

```dotenv
MODEL_MODE=azure
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com
AZURE_OPENAI_API_KEY=your-local-secret
AZURE_OPENAI_API_VERSION=2024-10-21
AZURE_OPENAI_CHAT_DEPLOYMENT=your-deployment-name
```

Use a deployment supporting strict structured outputs (`json_schema`) and
`max_tokens`, such as a compatible GPT-4o deployment. The deployment name is
the name you assigned in Azure, not necessarily the underlying model name.
Apply changes with `docker compose up -d --force-recreate backend worker`.
Return to offline mode by setting `MODEL_MODE=deterministic` and running the
same command. The API and worker validate configuration at startup.

**Knowledge Base > Models** and authenticated `GET /api/models` report the
actual mode/deployment without disclosing the endpoint or API key. Azure mode
uses deployed chat for source-grounded extraction; local 64-dimensional hashed
embeddings and the seven deterministic agent role services are retained. This
is a hybrid Azure chat integration, not deployment of the Compose stack onto
Azure infrastructure. Only use synthetic or approved data: Azure mode sends
the question and authorized evidence to your configured Azure resource.
Provider errors, deadlines, and invalid/unsupported citations fail explicitly;
there is no silent deterministic fallback.

Azure request/configuration contracts are tested with mocked HTTP responses.
**Live Azure execution has not been tested: no credentials were supplied.**

## Book screenshots

The [book screenshot atlas](docs/screenshots/index.md) organizes high-resolution
PNG figures and explanatory captions under one folder per chapter, with shared
UI/API screens and the actual running Docker Compose service inventory.
Each chapter includes its overview, learning contract, components/formula, a real happy-path run,
a real budget-boundary run, its understanding check, and answer feedback. Sibling JSON envelopes
preserve the actual execution evidence.

To regenerate after starting Docker Compose:

```bash
cd frontend
npm ci
# On platforms without installed Chrome:
# npx playwright install chromium
npm run screenshots:book
```

The capture uses installed Chrome on macOS or Playwright Chromium elsewhere.
`PLAYWRIGHT_EXECUTABLE_PATH` overrides the browser path; `WORKBENCH_URL`
overrides the default `http://localhost:8080`. It executes synthetic labs,
starts a real Temporal workflow, and persists their runs/events/history.
The Docker figure is an accurately labeled,
browser-rendered capture of real `docker compose ps` output, not Docker Desktop.
Do not use private data for book captures. Every filename under `docs` is
lowercase.

## Guided walkthrough

1. Open the workbench and inspect the actual service/data summary.
2. Visit **Ingested Data**. Inspect the synthetic documents, versions, ACLs and
   chunk spans. As the demo administrator, add your own synthetic text source.
3. Ask an answerable retrieval question and inspect the source quotes.
   Ask an unrelated question and observe evidence insufficiency instead of
   a fabricated answer.
4. Select a chapter lab, run its happy path, then inject a supported failure.
   Inspect the result envelope, reason code, bounded actions and correlation ID.
5. Inspect memory, tools, approval, shared-state and event surfaces. A model
   proposal or UI-selected chapter does not grant write authority.
6. Start a **Temporal workflow** and follow its real history in Temporal UI.
   A successful HTTP start response is not the same as activity completion.
7. Run evaluation. Numbers shown are computed from versioned local fixtures,
   not illustrative benchmark values.
8. Open **API Explorer** to inspect operations and their schemas, try requests,
   or switch to Swagger.
9. Open **Knowledge Base** for About this Project, illustrated Concept Preview,
   concept flashcards, architecture, formulas/algorithms, models, code
   explanations, a standalone Term glossary and Tools & Frameworks.
   Abbreviations start collapsed. **Check My Understanding** is the last
   knowledge menu, with chapter-specific questions and project-overview checks.

## HTTP API

The authoritative request/response contract is the running
[OpenAPI schema](http://localhost:8000/openapi.json). Swagger and the UI API
Explorer read the same backend contract. Protected calls require
`Authorization: Bearer <configured-demo-token>`.
See [API examples and operation semantics](docs/api-contract.md).

```bash
curl -sS http://localhost:8000/api/chapters \
  -H 'Authorization: Bearer demo-reader'

curl -sS http://localhost:8000/api/labs/8/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"What is the expense policy?","scenario":"happy","max_steps":8}'
```

| Method | Resource | Purpose |
|---|---|---|
| GET | `/health`, `/ready` | Service availability and dependency readiness |
| GET | `/api/overview` | Actual persisted counts and adapter information |
| GET | `/api/models` | Safe active model mode, provider, deployment, and embedding metadata |
| GET | `/api/chapters` | Catalog of the 24 implemented learning increments |
| GET | `/api/deployment` | Individual agent/MCP implementation files, containers and configured transports |
| POST | `/api/labs/{chapter_id}/run` | Execute a bounded chapter experiment |
| GET | `/api/runs`, `/api/runs/{id}` | Inspect recorded executions |
| GET, POST | `/api/documents` | Inspect / ingest versioned sources |
| GET, DELETE | `/api/documents/{id}` | Inspect chunks / remove a source |
| POST | `/api/retrieve` | Retrieve visible evidence and return cited support or abstention |
| GET | `/api/graph` | Inspect bounded, visible graph evidence |
| POST | `/api/graph/relations` | Create an authorized provenance-bearing relation |
| POST | `/api/context` | Pack bounded context while retaining provenance |
| GET | `/api/architecture-decisions` | Inspect recorded architecture decisions |
| GET, POST | `/api/memory` | Scoped memory and bounded TTL |
| DELETE | `/api/memory/{id}` | Delete a visible memory record |
| GET | `/api/tools` | Inspect registered tools and their contracts |
| POST | `/api/tools/{name}/invoke` | Validate and invoke an allowed tool |
| POST | `/api/mcp/invoke` | Exercise the local MCP protocol boundary |
| GET | `/api/mcp/tools` | Discover real MCP tool names and argument schemas |
| GET | `/api/shared-state` | Inspect versioned shared findings |
| PUT | `/api/shared-state/{key}` | Compare-and-swap update |
| GET | `/api/approvals` | Inspect pending action-bound approvals |
| POST | `/api/approvals/{id}/approve` | Approve a specific authorized action |
| GET | `/api/events` | Tenant-scoped metadata-only event history |
| GET | `/api/audit-events` | Authorized policy/audit evidence |
| GET | `/api/evaluations` | Inspect recorded evaluation reports |
| POST | `/api/evaluations/run` | Execute the local fixture suite |
| GET, POST | `/api/workflows` | Inspect / start Temporal workflows |
| GET | `/api/workflows/{id}` | Inspect a workflow's current state |

Invalid JSON/schema inputs are rejected. Business failures use explicit stable
reason codes. Chapter results follow the shared versioned envelope:
`status`, `result`, `evidence_refs`, `actions`, `reason_code`, `trace_id`,
`version_manifest`, and `run_id`. A denial, partial result or dependency failure
must not be rendered as task success.

## Validation

Python 3.12 is the container baseline. Tests use synthetic fixtures and a local
SQLite database so the deterministic suite does not require Docker, PostgreSQL,
Temporal, hosted models, or provider credentials. Infrastructure-specific
integration checks still require their real services.

```bash
python3.12 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.lock
cd backend
../.venv/bin/python -m pytest -q
cd ../frontend
npm ci
npm run build
cd ..
docker compose config --quiet
```

After the stack is running:

```bash
python3 scripts/smoke.py --base-url http://localhost:8000
python3 scripts/acceptance.py --base-url http://localhost:8000
python3 scripts/services_smoke.py --base-url http://localhost:8000
# Optional: briefly stop/restore only this project's planner and MCP service:
python3 scripts/services_smoke.py --outages
# Verify nginx's same-origin proxy too:
python3 scripts/smoke.py --base-url http://localhost:8080
```

The smoke script checks authentication, chapter coverage, canonical HTTP result
shapes and unsupported-query abstention. It does **not** assert that every lab
completed successfully, nor substitute for the chapter invariant tests.
The acceptance script additionally checks source CRUD, denied-write absence of
effects, exact-quote provenance and optimistic concurrency. It cleans up its
temporary document and leaves a uniquely named synthetic shared-state finding
as an inspectable evidence record.
The service smoke verifies eight distinct implementation/container pairs,
actual participation by all seven roles, real MCP-over-SSE, and (when requested)
explicit stopped-service failures followed by recovery.

Execution evidence and unexecuted infrastructure checks are documented in
[verification](docs/verification.md). Do not infer production readiness from a
successful build or a small deterministic evaluation set.

## Local development without Docker

After installing the backend requirements in the virtual environment:

```bash
cd backend
../.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

In another terminal:

```bash
cd frontend
npm ci
npm run dev -- --host 127.0.0.1
```

The backend's local development database is SQLite. The Docker deployment uses
PostgreSQL. The Vite development server proxies API traffic to port 8000.
Temporal-dependent operations return explicit unavailability when the service
is absent; the app does not substitute a fake workflow history.

## Architecture and scope

- [Editable deployment/data-flow diagram](docs/architecture.mmd).
- [Agent and MCP service topology](docs/service-topology.md).
- [Architecture decisions, formulas and transfer exercises](docs/design.md).
- [Chapter traceability and remaining acceptance work](docs/traceability.md).
- [Operations, boundaries, recovery and cleanup](docs/operations.md).
- [Verification evidence and limitations](docs/verification.md).

This is a working educational reference implementation, not the 800-page
manuscript or a production certification. Deterministic adapters test contracts,
not live LLM reasoning quality. Production OIDC, managed secrets, distributed
policy, external write reconciliation, high availability, automated backup
restore, image signing and deployment admission need independent implementation
and validation. Third-party model/provider integrations are not implied by
using LangChain. The package's editorial and release acceptance gates remain
separate from the application.

## Stop and clean up

```bash
docker compose down
```

This preserves ingested data and workflow history. To **permanently delete this
project's local database and workflow history**, explicitly use:

```bash
docker compose down --volumes
```

Do not run global Docker prune commands in a shared development environment.
