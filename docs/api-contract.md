# Public API contract and usage

The generated OpenAPI document is authoritative for field types, defaults and
validation constraints. Open it in the workbench's API Explorer or Swagger at
`/docs`; fetch it at `/openapi.json` for generated clients. Do not maintain an
independent handwritten schema in a frontend component.

## Boundary rules

- Version 1 is the local lab contract. New optional response fields are additive;
  clients should ignore fields they do not use. Breaking changes require a new
  major contract and explicit migration.
- Authentication maps a configured bearer token to a fixed server principal.
  Tenant or role text in a prompt is not identity.
- Collection endpoints return JSON arrays. Resource reads and writes return
  documented JSON objects; validation failures use explicit HTTP error responses.
- Machine-readable reason codes distinguish insufficient evidence, conflicts,
  denied authority, dependency failure and exhausted budgets.
- Correlation IDs are observability handles, never authorization credentials.
- User-visible errors must not include credentials, raw connection strings or
  unrestricted provider exception payloads.

## Examples

### Inspect the model provider

Authenticated `GET /api/models` returns a direct array of safe chat and embedding
metadata. `GET /api/overview` contains the same inventory in `models` and mode
information in `version_manifest`. Chat fields include `id`, `mode`,
`provider`, `deployment`, `network_required`, and `role_services`. Embedding
metadata includes its fixed `dimensions: 64`. Neither endpoint returns the
Azure endpoint nor credentials.

`MODEL_MODE=deterministic` is the default. `MODEL_MODE=azure` requires a
configured Azure OpenAI chat deployment supporting strict structured outputs.
Exact permitted source-span citations are still validated by the gateway.
Invalid model output returns HTTP 502 / `MODEL_OUTPUT_INVALID`, unavailable
provider returns 503 / `MODEL_PROVIDER_UNAVAILABLE`, and provider timeout returns
504 / `MODEL_TIMEOUT`; chapter runs retain the canonical terminal envelope.
Provider failure never silently selects the deterministic model. See the
[configuration guide](../README.md#model-mode-deterministic-or-azure-openai).

Use the administrator only for operations that require its role. Replace
`demo-admin` and `demo-reader` if you changed the local demo configuration.

### Ingest a synthetic source

```bash
curl -sS http://localhost:8000/api/documents \
  -H 'Authorization: Bearer demo-admin' \
  -H 'Content-Type: application/json' \
  -d '{
    "source_id":"learning-policy",
    "title":"Synthetic learning policy",
    "version":1,
    "acl":["reader"],
    "content":"The synthetic project requires two reviewers before release."
  }'
```

Inspect the response identifier, then use `GET /api/documents/{id}` to view its
stored version, source metadata and chunk records. A source is not authorized
merely because its text says it is public.

Chapter fixtures persist under `scope: lab` and a fixture-run identifier so old
citations remain resolvable. They are excluded from ordinary corpus listing
and retrieval. Use `GET /api/documents?include_labs=true` to inspect permitted
lab sources; direct source access still checks tenant, ACL and fixture owner.

### Retrieve evidence

```bash
curl -sS http://localhost:8000/api/retrieve \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"query":"How many reviewers does the synthetic project require?","top_k":5}'
```

Inspect `status`, `answer`, `citations`, `candidates` and `reason_code`.
Candidates are ranking evidence, not automatically valid answer claims.
Unsupported queries must not receive invented citations.

### Run a failure experiment

```bash
curl -sS http://localhost:8000/api/labs/2/run \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"Explain the release policy","scenario":"budget","max_steps":1}'
```

The UI can display the structured non-success outcome, not just a generic
"request finished" notification. Inspect recorded actions to establish that
the runtime did not schedule work after the limit.

### Persist expiring memory

```bash
curl -sS http://localhost:8000/api/memory \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"key":"preferred-output","value":"short summaries","ttl_seconds":300}'
```

Expiration is a visibility rule; physical backup erasure is not implied.
Inspect the record ID and delete it through `DELETE /api/memory/{id}`.

### Compare-and-swap state

```bash
curl -sS http://localhost:8000/api/shared-state/review \
  -X PUT \
  -H 'Authorization: Bearer demo-admin' \
  -H 'Content-Type: application/json' \
  -d '{"value":"first review complete","expected_version":0}'
```

Read the stored version before updating an existing key. A stale expected
version must return conflict rather than silently overwriting the latest
finding. Version `0` denotes a create expectation, not permission to reset an
existing record.

### Start durable work

```bash
curl -sS http://localhost:8000/api/workflows \
  -H 'Authorization: Bearer demo-reader' \
  -H 'Content-Type: application/json' \
  -d '{"objective":"What is the expense policy?","idempotency_key":"expense-review-001"}'
```

Use the returned identifier in `GET /api/workflows/{id}` and Temporal UI.
Starting, running, completing and failing are different observable states.
The optional `idempotency_key` binds tenant, principal and objective to one
workflow ID. Reusing it with a different objective returns `409 CONFLICT`.
Without a key each POST is a new operation (backward compatibility).
A connection failure before dispatch returns `503 DEPENDENCY_UNAVAILABLE`
without creating a record. Once dispatch might have happened, the record is
persisted first: a timeout/transport error returns the workflow record with
`needs_reconciliation` / `OUTCOME_UNKNOWN`, not a definite failure. POST retries
with the same key and GET status query Temporal; they never redispatch an
uncertain start, even if describe returns NOT_FOUND. An explicit server rejection
returns a persisted `failed` record. POST responses remain HTTP 201; inspect the
record status, not just HTTP success. A successful describe updates the status;
a failed describe preserves the last persisted state. Resolve prolonged unknown
starts against Temporal history operationally; do not invent a new key to retry.
The UI retains its key while mounted and the objective is unchanged; API clients
must persist keys across process/page restarts.

### Lab phase accounting and safe diagnostics

`steps` counts admitted graph phases, including a phase that fails during its
body. Completed phases retain the original `{phase, status: "completed"}` action
shape. A failed admission adds a failed action with `admitted: false` and a reason
code; it does not consume a step. Admitted failures have status `failed`.
Phase metadata survives savepoint rollback, while graph side effects roll back
and `result` is null. Completed phases describe execution, not committed effects.
Unexpected errors emit metadata-only diagnostics with exception type, stack
locations (no source lines/locals), operation and run/trace correlation. Exception
messages, payloads and credentials are never rendered by this diagnostic logger.

## Semantics

| Operation | Semantics | Recovery consideration |
|---|---|---|
| List/read resources | Read-only | Recheck identity/ACL on every read |
| Ingest document | Versioned mutation | Do not overwrite a duplicate version silently |
| Delete document/memory | Scoped mutation | No claim of erasure from backups or old exports |
| Run lab | Creates an execution record; selected labs may mutate scoped lab state | Inspect actions before replay |
| Invoke tool | Depends on descriptor; write tools enforce separate policy/approval | A tool name or model proposal is not permission |
| Shared-state update | Atomic optimistic mutation | Resolve conflict using current version |
| Approve action | Identity-, action-, digest- and expiry-bound mutation | Changed arguments need fresh approval |
| Run evaluation | Read fixture workload; persist report | Report actual case outcomes and fixture version |
| Start workflow | Durable scheduling | Inspect history and reconcile unknown start outcomes |

The demo MCP subprocess runs an allowlisted local capability, not an arbitrary
network MCP marketplace. A valid MCP message does not confer application
authority. Live provider and remote side-effect integrations need their own
identity, timeout, idempotency and reconciliation review.
