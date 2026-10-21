# Verification record

Date: 2026-10-20. Fixture reports describe a synthetic educational workload,
not a production benchmark. The workspace is not a Git repository, so no
implementation commit hash is available.

## Environment

- Host: macOS; Docker Desktop / Docker Engine 29.1.3.
- Host Python default: 3.14.7; Python 3.12 is available for the backend.
- Node: 26.10.0; npm: 11.19.1.
- Container baseline: Python 3.12, PostgreSQL 16 / pgvector 0.8.0,
  Temporal 1.26.2, Temporal UI 2.34.0, OpenTelemetry collector 0.123.0.

## Follow-up: screenshots integrated into both chapter sets

Current capture: 2026-10-20T17:21:21.456Z. Updated **24 companion chapters**
and **24 original writing guides**, each with seven relevant inline images:
overview, learning contract, implementation, successful execution, budget
failure, understanding check, and answer explanation. The companion images
appear beside their teaching sections; original guides receive a clearly marked
appendix without changing their author text or required diagrams.

- **336 image placements**, referring to **168 unique chapter PNGs**.
- Every figure has descriptive alternative text, a stable figure ID, a caption,
  and a reading prompt. Successful/failure figures link to actual JSON envelopes.
- The refreshed atlas contains **198 current screenshots**; the retired Book
  Readiness menu/page is absent. Two earlier retired-page PNGs remain historical
  files outside the current capture manifest.
- **48 real chapter lab runs** verified: 24 completed happy paths and 24 explicit
  budget failures; quizzes, Swagger, actual Temporal history, and Docker status
  also passed the capture assertions.
- Current PNG hashes, byte counts, dimensions, and CRCs verified. All chapter
  image paths resolve to the correct numbered chapter, and the original bytes
  of all 24 writing guides match their pre-insertion fingerprints.
- **Eight Node tests passed**, including missing/duplicate/wrong-chapter image
  mapping, changed PNG/trace rejection, author-text preservation, repeated-run
  stability, and the existing publication guards.
- `npm run book:check -- --with-writing-guides` and the standard companion
  check pass. Generation is reproducible; reruns update the marked sections
  rather than duplicating figures.

See [chapter integration evidence](evidence/chapter-figure-validation.json),
[current asset checks](evidence/book-capture-validation.json),
[the companion chapters](book/index.md), and
[the original writing guides](../../../chapter-guides).
Print-size, callout, and human accessibility review remain editorial work;
screenshots do not turn writing guides into complete manuscripts or establish
live Azure/production claims.

## Follow-up: isolated recovery and bounded HTTP rehearsal

Actual run `88dbfaf67c07429996e1a02f3bf00c7e`, recorded
2026-10-20T16:32:04.479Z. See [the full JSON evidence](evidence/book-operations.json)
and [the reproducible runbook](book/operations.md). Only newly allocated
synthetic databases on the separate learning PostgreSQL service were dumped,
restored, queried, and removed. The existing workbench database was not a target.

| Check | Actual outcome |
|---|---|
| Complete backend unit regression | **266 passed**, two existing upstream warnings; host Python 3.12 virtual environment |
| Operational/preflight unit tests | **22 passed**, including real loopback HTTP, bounds, quantiles, error/malformed-response accounting, Azure preflight denial, redirects, scoped cleanup, lock exclusion, and redaction |
| Publication guard tests | **4 passed**, exercising nine altered temporary evidence/source fixtures; stale sources, failed cleanup, mismatched restore/run, missing/error samples, and a numeric threshold violation cannot publish a passed record |
| Real PostgreSQL dump/restore | PostgreSQL **16.10**, real `pg_dump`/`pg_restore`; **18 records and four vector(64) chunks** have identical complete content fingerprints before behavior probes |
| Logical command timings | Dump **0.255 s**, restore **0.204 s**; these are tiny synthetic command durations, not production RTO/RPO |
| Rehearsal contracts | **24/24 passed**: exact source spans/latest citations, tenant/ACL exclusions, graph provenance/traversal, active/expired/deleted memory, stale CAS rejection, consumed approval, idempotent replay, denied write, unchanged source inputs |
| Real bounded HTTP samples | **40/40 valid responses**, concurrency **2**, measured window **0.327 s**, p50 **13.8 ms**, p95 **26.2 ms**, maximum **51.1 ms** |
| Explicit latency gate | Caller supplied p95 <= **2000 ms**; passed for this sample only; no derived or production SLO |
| Source/image traceability | Hashes of measured backend/harness/configuration inputs and immutable disposable backend image ID retained; publication rejects source drift |
| Cleanup | Allocated databases dropped, owned gateway/probe containers removed, temporary dump deleted, learning PostgreSQL returned to its prior stopped state; volumes/networks retained |
| UI | Production TypeScript/Vite build and Docker frontend deployment passed; recorded rehearsal summary/latency bars appear in Knowledge Base > Book Readiness |
| Browser | At **1440** and **390** CSS pixels: one H1, no horizontal page overflow, three labeled latency bars, all 24 chapter links, current p95 and pending production gates visible |
| Book figures | **200 PNGs** captured, including [the operational evidence card](screenshots/shared/operational-rehearsal.png); 48 real chapter happy/budget runs, quizzes, Swagger, Temporal history, and Docker inventory asserted by capture |
| Persisted asset integrity | **200/200 PNG** CRCs, SHA-256, dimensions, byte counts, and inventory match; all checked local documentation links resolve; authored documentation names lowercase (ignored macOS `.DS_Store` excluded) |
| Application continuity | Full **15-service** stack left running; no agent/backend/database restart required for the new informational UI |

Additional evidence: [responsive browser checks](evidence/book-ui-validation.json),
[PNG/link validation](evidence/book-capture-validation.json), and
[the screenshot atlas](screenshots/index.md). The capstone learning contract now
links the recovery/HTTP implementation and requires inspecting its separate
rehearsal evidence rather than treating a successful capstone lab as recovery.

The short closed-loop load sample excludes nginx, remote agent/MCP traffic,
Temporal, live Azure, long-running load, representative tenant distributions,
and production resource budgets. Throughput in its JSON is merely valid
responses divided by this measured window. It is not sustainable capacity.
The UI shows a build-time evidence snapshot, not live health.

**Still pending:** independent clean-machine verification, actual Azure quality/
latency/cost, representative recovery and RTO/RPO, versioned migration/rollback,
enterprise identity, production load/SLO/ownership, and human editorial/
accessibility/print review. These gates remain unverified.

## Follow-up: book-readiness preview 1.1.0-book-preview.1

Implemented across all 24 chapters without rewriting the normative PRDs:
authored learning contracts, simpler-alternative decisions, implementation
disclosures, practical milestones, acceptance criteria, and transfer/exit
checklists. The React chapter views use the same authored source as the
generated [book package](book/index.md). The default lab objectives now use
supported synthetic questions rather than potentially unanswerable prose.

| Check | Actual outcome |
|---|---|
| Backend in rebuilt image | **254 passed**, two existing upstream warnings; 4.20s |
| Targeted experiments/provider contracts | **57 passed**, including 14 new experiment tests and 43 existing Azure/model tests |
| Preflight unit tests | **4 passed**: valid contracts, explicit HTTP failure, invalid schema/SPA fallback, redirect rejection, and no token output |
| Deterministic model experiment | **30 executed cases** = ten cases x three trials; fixed rubric passed all 30; no provider requests or provider-cost claims |
| Important negative observation | Untrusted source instructions were repeated in **3/3 untrusted-text trials** despite valid exact-span grounding; manual review remains required |
| Small-stack startup | Actual three-container PostgreSQL/FastAPI/React stack built and started in a separate Compose project with separate data |
| Small-stack behavior | **51/51 checks passed**: 48 chapter happy/budget paths, actual MCP stdio discovery/invocation, explicit missing Temporal 503 |
| Preflight against both stacks | **14/14 checks passed** for each stack; the doctor performs no writes or provider calls |
| Full remote-service regression | **34/34 checks passed**; [service evidence](evidence/book-services.json) |
| Full PostgreSQL acceptance | **36/36 checks passed**; [database evidence](evidence/book-postgres-acceptance.json) |
| UI build | Production TypeScript/Vite build passed in rebuilt Docker images; editor diagnostics clean |
| UI browser checks | Book Readiness plus chapters 1/16 at widths 1440 and 390: one H1, no horizontal page overflow; all 24 chapter links present |
| Generated guides | **24 guides**, source/code/test/figure matrix, 72 candidate figures, source-hash manifest, and index generated; `npm run book:check` passed |
| Updated figures | **199 PNGs** = seven per chapter plus 31 shared/deployment figures; PNG CRCs, dimensions, SHA-256, and file inventory verified |
| UI execution proof | All 24 default happy objectives completed through the actual UI; all 24 budget runs failed explicitly; quiz feedback and a new real Temporal completion/history captured |
| Editorial links/names | All local Markdown links resolve; every filename/folder under `docs` lowercase |
| Resource cleanup | Stopped only the three learning-project containers after verification; its named data volume is retained; the full 15-container stack remains running |

Evidence:

- [Repeated deterministic experiment](evidence/model-experiment-deterministic.json)
- [Full-stack doctor](evidence/book-doctor-full.json)
- [Learning-stack doctor](evidence/book-doctor-learning.json)
- [Learning-stack acceptance](evidence/book-learning-acceptance.json)
- [Figure validation](evidence/book-capture-validation.json)
- [Chapter/code/test/figure traceability](book/traceability.md)

Experiment isolation uses an independent in-memory SQLite database; this does
not substitute for PostgreSQL acceptance. The exact-span/substring rubric is
not a semantic-quality or security certificate. In particular, repeated
malicious text is retained as an explicit adverse observation, not averaged
away by the fixed rubric score.

**Unverified at this earlier checkpoint:** live Azure execution/quality/cost, an independent clean
machine, restore/migration drills, production identity/load/SLOs, human figure
selection/callouts, accessibility review, and final print proofs. The authored
runbooks define these gates but do not mark them passed. No Git release/tag or
signed artifact was created in this non-Git workspace.

## Follow-up: Swagger repair, Azure mode, and book screenshots

These checks were executed against the rebuilt Docker Compose application on
2026-10-20. They supplement the earlier service-separation evidence below.

| Check | Actual outcome |
|---|---|
| Swagger root cause | `/docs/` returned a 307 to `http://localhost/docs`, losing host port 8080 |
| Swagger correction | All workbench links use `/docs`; nginx preserves `$http_host` and rewrites only exact `/docs/` to the canonical backend route |
| Browser navigation | Automated click on the actual External Swagger link opened a working new tab; Swagger loaded its schema and rendered more than 20 operations |
| Direct docs routes | `/docs` and `/docs/` both returned 200 without redirects through port 8080 |
| Deployed backend regression | `docker compose exec -T backend python -m pytest -q`: **240 passed**, two existing upstream warnings, 3.92s |
| Azure-specific tests | **43 passed**: configuration validation, structured provider output, timeout/error boundaries, exact permitted quotes, and no silent fallback |
| Frontend | Production TypeScript/Vite build passed in the Docker image; edited source and capture script have no editor diagnostics |
| Remote service behavior | **34/34 non-outage checks passed** through nginx; [JSON evidence](evidence/azure-default-services.json) |
| PostgreSQL behavior | **36/36 acceptance checks passed**; [JSON evidence](evidence/azure-default-acceptance.json) |
| Chapter execution | Capture verified **48 actual HTTP paths**: all 24 grounded happy paths completed; all 24 budget scenarios stopped with `BUDGET_EXHAUSTED` |
| Assessment | Every chapter had at least seven actual quiz questions; first-question answer/explanation interaction was exercised and captured |
| Book assets | **174 persisted PNGs**, all PNG chunk CRCs/dimensions checked; 24 chapter folders with six figures each, plus 30 shared/deployment figures |
| Active configuration | Compose defaults to `MODEL_MODE=deterministic`; Azure configuration is passed only to the API/worker, not the role services |
| Real workflow | Capture started a new workflow through the UI, waited for completion, saved its actual result, and captured real Temporal UI history |
| Running deployment | All **15 containers running**; all 12 configured healthchecks healthy; worker, collector, and Temporal UI have no configured healthcheck |
| Documentation names | All filenames/folders recursively under `docs` lowercase; local Markdown links resolve |

Start with the [book screenshot atlas](screenshots/index.md). Each chapter
includes overview, components/formula, completed lab, budget failure, quiz,
and answer explanation. Lab figure JSON envelopes preserve the actual traces.
Full-viewport images are 3200 x 2200 pixels; component images retain their full
readable bounds. [Asset verification](evidence/book-capture-validation.json)
records dimensions, byte counts, and SHA-256 digests for every PNG.

The Docker figure is a browser-rendered capture of **real**
`docker compose ps --format json` output, clearly labeled as CLI evidence rather
than Docker Desktop. The [source inventory](screenshots/deployment/docker-compose-status.json)
contains only service state, health, image, and ports, not environment secrets.

**Azure live execution: NOT RUN (no credentials supplied).** Mocked HTTP tests
do not establish live deployment compatibility, availability, cost, or model
quality. Azure mode uses the configured chat deployment for grounded extraction;
64-dimensional hashed embeddings and proposal-only role services stay
deterministic. Both API and worker reject invalid Azure configuration at startup,
and provider failures never fall back to the local model silently.

## Follow-up: individual agent/MCP services and Concept Preview redesign

The revised deployment has seven individual agent containers and one MCP
container in addition to the original application/infrastructure services.
Each component maps to its own implementation file; see
[the service topology](service-topology.md). Original evidence below records
the earlier release; these results supersede its process-topology assumptions.

| Check | Actual outcome |
|---|---|
| Revised full offline suite | `docker compose exec -T backend python -m pytest -q`: **197 passed**, two upstream warnings, 2.78s |
| Individual container build/start | All seven `agent-*` images plus `mcp-safe-tools` built; each container passed its own healthcheck |
| Source/container separation and actual participation | `python3 scripts/services_smoke.py --base-url http://localhost:8080 --outages`: **38/38 checks passed** through the final nginx proxy; [captured JSON](evidence/separated-services.json) |
| Planner outage | Stopped only `agent-planner`; chapter 15 returned explicit `DEPENDENCY_UNAVAILABLE`, not an in-process fallback; restart recovered |
| MCP outage | Stopped only `mcp-safe-tools`; invocation returned HTTP 503 / `DEPENDENCY_UNAVAILABLE`; restart recovered |
| Real MCP network invocation | SDK SSE client called the separate MCP server; add(2,3) returned 5 with `transport=sse` |
| Preserved chapter behavior | **48/48 paths passed** across real services: all 24 happy paths completed and all 24 budget paths stopped; [captured matrix](evidence/separated-chapter-matrix.json) |
| PostgreSQL boundaries | Existing **36/36 acceptance checks passed** again after the service split |
| Temporal worker composition | Workflow `d9595324379e40e78b3018cce6938d40` completed via separate planner/executor/verifier, retained matching trace events and retrievable evidence |
| Internal service contracts | Tests cover service authentication, expired deadlines, wrong-role/trace/tool responses, forged authority and no remote-to-local failure fallback |

### Redesigned Concept Preview

The production React/TypeScript/Vite image built and was published on port 8080.
The page now has a navy/teal hero, roomy two-column principle cards, a six-step
interactive request walkthrough, before/after comparison, preserved diagrams,
canonical envelope and lab links. Its styles are scoped to Concept Preview.

Final browser checks against the Docker-served page:

- Correct document title and focusable route H1: `Concept Preview`.
- At 1440 x 1000, Next selects step 2; End selects step 6; the live outcome
  panel explains the investigated denial; no horizontal page overflow or alerts.
- At 390 x 844 with reduced motion enabled, Home selects step 1 and ArrowRight
  selects step 2; native progress updates to 2/6; no horizontal page overflow.
- Code Explained includes the actual `app/agents/` modules, MCP server file and
  `/api/deployment` discovery resource.
- Final container healthchecks passed for the API, frontend, database, Temporal
  and all eight individual role/MCP services; worker and collector are running.

These checks verify the current educational UI and covered service contracts,
not a comprehensive accessibility or distributed-security audit.

## Infrastructure evidence

| Check | Exact command or observation | Actual outcome |
|---|---|---|
| Compose schema | `docker compose config --quiet` | PASS, exit 0 |
| Database extension | `docker compose exec -T postgres psql -U workbench -d workbench -c "SELECT extname, extversion FROM pg_extension WHERE extname = 'vector';"` | `vector`, `0.8.0` |
| Temporal cluster | `docker compose exec -T temporal tctl --address temporal:7233 cluster health` | WorkflowService `SERVING` |
| Temporal UI | `curl -sS -o /dev/null -w '%{http_code}' http://localhost:8088` | HTTP 200 |
| Infrastructure processes | `docker compose ps` | PostgreSQL and Temporal healthy; collector and UI running |
| Deployment smoke syntax | Python AST parse of `scripts/smoke.py` | PASS |

The first infrastructure startup encountered exhausted Docker default address
pools in the shared environment. A dedicated configurable private /24 subnet
resolved it. No existing network or volume was pruned.

## Application validation

| Check | Command / procedure | Actual outcome |
|---|---|---|
| PostgreSQL HTTP acceptance | `python3 scripts/acceptance.py --base-url http://localhost:8000` | Final **36/36 checks passed**, including ACL filtering and simultaneous CAS writers; [captured JSON](evidence/http-acceptance.json) |
| ACL negative scenario | Admin-only synthetic source; reader detail, listing and retrieval; cleanup | Private identifier returns 404; private content absent from candidates/citations |
| Tool boundary | Calculate 12 / 3; divide by zero; extra argument; unknown tool | Value 4; invalid requests 422; unknown tool 404 |
| Approval and replay | Request approval, approve, change arguments, execute original, replay | Changed digest 403; original completes; replay returns same committed result ID |
| Memory lifecycle | Create TTL 1s, inspect, wait 1.2s, inspect; create/delete second record | Visible before expiry, hidden after expiry, explicit deletion absent |
| Temporal capstone activity | Start workflow, inspect API and Temporal UI | Final workflow `b16cca255089452dbf272cc4db1a214a` completed with a canonical capstone result and nonempty evidence; cited source GET returned HTTP 200 |
| Real MCP protocol | Discover `/api/mcp/tools`; invoke `add` with 2 and 3 | Actual stdio client/server returns value 5 with untrusted-tool-output marker |
| Backend deployment tests | `docker compose exec -T backend python -m pytest -q` | **170 passed**, 1 upstream deprecation warning, 2.45s in Python 3.12 image |
| All chapter HTTP shapes | `python3 scripts/smoke.py` | **30/30 checks passed**, including all 24 canonical chapter envelopes; [captured JSON](evidence/http-smoke.json) |
| Chapter behavior matrix | All 24 chapters, `happy` and `budget`, reader principal, expense-policy objective | **48 paths passed**: all happy results completed; all budget results reported `BUDGET_EXHAUSTED`; no `INTERNAL` errors; [captured matrix](evidence/chapter-http-matrix.json) |
| Numeric source conflict regression | Two current sources assert three versus five reviewers for identical synthetic subject | Final result `partial`, reason `CONFLICT`; temporary sources cleaned |
| Actual OTLP delivery | `docker compose logs --tail=12 otel-collector` | Collector reports received resource spans and span counts |
| Swagger browser | Open `http://localhost:8000/docs` | Interactive Swagger renders the published application schema |

## Frontend deployment and browser evidence

The production TypeScript/Vite build and frontend Docker image build passed.
The nginx frontend is running in the same Compose network as the backend.

| Check | Actual outcome |
|---|---|
| Frontend API proxy | All **30 smoke checks passed** through `http://localhost:8080`; [captured JSON](evidence/nginx-smoke.json) |
| Swagger proxy | `http://localhost:8080/docs` returns HTTP 200 |
| Dashboard browser | Actual health, persisted metrics, adapter/model information and architecture render; no alert |
| Quiz coverage browser | Selected all 25 sets; **each renders seven questions**, 175 total |
| Quiz interaction | Answered seven chapter-24 questions and submitted; scored feedback and explanations render |
| Knowledge navigation | About this Project, Concept Preview immediately after it, flashcards, architecture, formulas, models, code, standalone glossary, tools; Check My Understanding last within Knowledge Base |
| Abbreviations | Glossary `details` element reports `open=false` by default |
| Flashcard | First concept card toggles `aria-pressed` from false to true |
| Ingested data | Opened synthetic expense source; actual chunk, source version, ACL, digest and exact character offsets render |
| Lab interaction | Ran chapter 8 with expense-policy objective; completed result, evidence, actions, run/trace links and version manifest render |
| API Explorer | Displays **34 operations** from the live OpenAPI schema |
| Responsive layout | Concept Preview at 390 x 844: no page-level horizontal overflow; mobile navigation toggle visible |
| Concept Preview illustration | SVG practical example and four concept stages render; desktop screenshot inspected |

The quizzes and illustrations are learning aids, not validated certification
content. Code snippets are explicitly teaching examples; the backend's source
map and implementation limitations are documented in its README. No claim of
a comprehensive accessibility audit or cross-browser matrix is made.

Absence of a result means **NOT RUN**, never an implicit pass.

## Acceptance limits

The following remain separate production/editorial gates even when the local
application tests pass:

- Live LLM/provider quality, statistical retrieval benchmarks and load tests.
- Production identity federation, external policy services and real remote
  write reconciliation.
- Multi-region failover, canary rollback, database restore rehearsal, schema
  migration compatibility across releases and distributed cancellation races.
- Supply-chain vulnerability/secret scans, license audit, SBOM, provenance,
  artifact signing and deployment admission.
- Independent threat review, accessibility audit, diagram editorial review,
  learner pilot and 800-page manuscript completion.

Build success, deterministic correctness, retrieval quality evidence and
security assurance are different claims. This record only supports the checks
actually executed.
