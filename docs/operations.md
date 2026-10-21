# Local operations and trust boundaries

## Model provider switch

`MODEL_MODE=deterministic` is the offline default. To opt in to Azure OpenAI,
configure `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_KEY`,
`AZURE_OPENAI_API_VERSION`, and `AZURE_OPENAI_CHAT_DEPLOYMENT` in the local
environment, set `MODEL_MODE=azure`, and recreate both API and worker:

```bash
docker compose up -d --force-recreate backend worker
docker compose ps
docker compose logs --tail=50 backend worker
```

Startup rejects incomplete/invalid Azure settings. Do not display `.env` or
resolved Compose environment values in screenshots or shared logs. Check
Knowledge Base > Models or authenticated `/api/models` for safe live metadata.
Set `MODEL_MODE=deterministic` and recreate both services to return to offline
execution. No database migration or embedding-index rebuild is needed:
embeddings remain local hashed vectors with 64 dimensions in either mode.
Each agent role service remains deterministic and proposal-only; the optional
Azure integration is the gateway's grounded chat extraction adapter.

Azure mode makes network calls to the configured Azure resource. Use approved
data and budget controls; no live Azure execution has been validated without
credentials. Provider failures are explicit, not replaced by offline answers.
See [the root configuration guide](../README.md#model-mode-deterministic-or-azure-openai).

This deployment is a **synthetic, single-machine learning lab**, not a production
security architecture or a high-availability deployment. Public ports bind to
loopback. Do not place customer documents, credentials, or personal data in it.

## Service ownership

| Service | Responsibility | Durable state |
|---|---|---|
| React / nginx | Learning UI and same-origin API proxy | Browser quiz state only |
| FastAPI | Identity boundary, validation, resource policy, chapter runtime | Application PostgreSQL |
| PostgreSQL / pgvector | Document/chunk provenance, state, evaluation and audit records | `postgres-data` volume |
| Temporal | Durable workflow history and activity scheduling | Separate Temporal databases in PostgreSQL |
| Python worker | Execute the registered workflow activities | No independent authoritative store |
| Temporal UI | Inspect actual workflow histories | Temporal service |
| OpenTelemetry collector | Batch metadata-only spans and export basic diagnostics | None; local debug exporter |
| Seven individual agent containers | Planner/executor/verifier/router/supervisor/finance/engineering proposals | Stateless; no database credentials |
| MCP server container | Allowlisted safe-tools protocol via authenticated SSE (stdio offline) | No independent durable store |

Application health and retrieval quality are different signals. A responding
health endpoint is not evidence that sources support an answer or that a
Temporal worker is available. Evaluation fixtures are not production benchmarks.

## Identity and data

The local demo adapter maps configured bearer tokens to fixed principals and
tenant context on the server. Changing a request body, model output, document
instruction, or plan must not expand authority. Demo tokens are deliberately
public development values; replace the adapter with verified identity-provider
claims and real secrets before any shared deployment. The UI token selector is
not a login system. Temporal UI has no application authorization layer; its
loopback binding is essential.

The application owns source identity, version, timestamp, chunk spans, ACL and
tenant. Retrieval must filter visibility before context exposure, and citations
must identify actual source spans. Expired memories are not valid context.
Deleting live data does not erase database backups, browser copies, Temporal
history, or previously downloaded evidence. Do not promise stronger erasure.

Events should contain correlation IDs, operation names, status, timing and
machine-readable reason codes, not raw objectives, source content, tokens or
tool arguments. The collector uses the basic debug exporter, not a searchable
observability product. Application events can be inspected in the workbench.
The lab has no automated production retention scheduler or backup policy.

## Runbooks

| Symptom | Diagnose | Safe action | Verify |
|---|---|---|---|
| Cannot connect to Docker | `docker info` | Start Docker Desktop; do not delete volumes | `docker compose ps` |
| Port already allocated | Inspect the specific port; review `.env` | Choose unused local host ports | Open the new URL |
| Docker address pools exhausted | Inspect `docker network ls` and allocated subnets | Use this project's explicit `WORKBENCH_SUBNET`; choose another unused private /24 if needed | Project network creates without pruning others |
| API unhealthy | `docker compose logs --tail=100 backend postgres` | Correct database configuration, restart backend | `/health`, `/ready`, then a retrieval query |
| Workflow queued with no activity | Inspect Temporal UI and worker logs | Restore worker with matching namespace/task queue | Workflow history advances to a terminal state |
| Agent dependency unavailable | Check the named `agent-*` container and healthcheck | Restore that role; never bypass gateway policy or silently switch to local execution | Matching lab completes and `agent.<role>.completed` event shares its trace |
| MCP discovery unavailable | Check `mcp-safe-tools` health and internal key configuration | Restore the service or matching credentials | Discovery returns add/word_count and real invocation returns the result |
| Temporal not ready | Inspect PostgreSQL and Temporal logs | Allow schema setup to finish; correct DB credentials | Temporal healthcheck passes |
| Retrieval abstains | Inspect visible documents, timestamps, chunks and candidates | Add an appropriate authorized current source; do not lower policy | Check exact source-span citations |
| Evidence conflicts | Compare source/version/quote | Correct source data or retain a qualified outcome | No unsupported confident answer |
| Approval denied or expired | Inspect action digest, identity and expiry | Create a fresh approval for unchanged arguments | Protected effect occurs only after fresh authorization |
| Ambiguous remote write timeout | Inspect idempotency and recorded outcome | Reconcile actual state before replay | No duplicate non-idempotent effect |
| Policy dependency unavailable | Inspect the stable reason code | Restore enforcement dependency; never bypass it | Denied action has no state delta |
| Collector unavailable | Inspect collector logs | Restore collector; avoid adding payload logging | Task still obeys policy; metadata spans resume |

Never paste raw access tokens into logs or incident reports. For an unresolved
lab incident, the local operator owns escalation. Record service versions,
safe correlation IDs, fixture version and exact reproduction command.

## Restart, upgrade, backup and cleanup

`docker compose restart` preserves the database volume. A Temporal workflow
history is separate from the application run record; inspect both after worker
recovery. Do not assume that retrying an arbitrary external write is safe.

Before schema-changing upgrades, stop writers and create a PostgreSQL backup:

```bash
docker compose stop backend worker
docker compose exec -T postgres pg_dumpall -U workbench > local-backup.sql
docker compose start backend worker
```

Backups may contain every ingested document and identity record; keep them
outside source control with restrictive access. This backup command is an
operator procedure, not a claim of a tested disaster-recovery guarantee.
Production migration, canary, restore, signing, SBOM and admission controls
remain separate release work.

Use `docker compose down` to stop and preserve state. **Only when all local data
is disposable**, run `docker compose down --volumes` to remove this project's
database volume. Do not delete unrelated containers, images or volumes.
