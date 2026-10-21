# One agent / one MCP server per container

The implementation separates **named runtime roles**, not the 24 chapters.
Chapters are learning experiments composed from these capabilities.

| Role / server | Implementation file | Compose service | Called by |
|---|---|---|---|
| Planner | `backend/app/agents/planner.py` | `agent-planner` | Chapter 15 and capstone |
| Executor | `backend/app/agents/executor.py` | `agent-executor` | Chapter 15 and capstone |
| Verifier | `backend/app/agents/verifier.py` | `agent-verifier` | Chapter 15 and capstone |
| Router | `backend/app/agents/router.py` | `agent-router` | Routing labs and evaluation |
| Supervisor | `backend/app/agents/supervisor.py` | `agent-supervisor` | Chapter 16 |
| Finance specialist | `backend/app/agents/finance.py` | `agent-finance` | Router and supervisor |
| Engineering specialist | `backend/app/agents/engineering.py` | `agent-engineering` | Router and supervisor |
| Safe-tools MCP server | `backend/app/mcps/safe_tools.py` | `mcp-safe-tools` | MCP API, registry and Chapter 11 |

There is **one existing MCP server**, exposing two tools, `add` and `word_count`.
Tools are not separate MCP servers. The old `app/mcp_server.py` is only a
backward-compatible offline entrypoint, not another server implementation.

Each agent module defines its own deterministic role logic and independently
runnable FastAPI `app`. Common strict contracts, service authentication and
HTTP client code live beside them to avoid duplicating transport logic.
Agents share a Docker build context/dependency layer, **not a process**.
Compose launches a distinct command and container for every row above.

## Actual execution path

```text
React -> FastAPI gateway / Temporal activity
  -> agent-planner:8100/execute        (plan proposal)
  -> agent-executor:8100/execute       (bounded search proposal)
  -> gateway retrieval                (verified principal + tenant + ACL)
  -> agent-verifier:8100/execute       (source-snapshot comparison)
  -> gateway independent verification (original persisted source)
  -> canonical run envelope + redacted correlated events

Router -> chosen finance or engineering role -> gateway retrieval
Supervisor -> engineering and finance roles -> gateway evidence merge
MCP adapter -> mcp-safe-tools:8101/sse -> real MCP SDK discovery/invocation
```

The gateway remains the identity, authorization, transaction and persistence
owner. Roles are **proposal-only**, have no database credentials, cannot choose
a caller's tenant or grant permissions, and expose no arbitrary code/tool
execution. The executor proposes an allowlisted read; the gateway executes it
under the original principal. The verifier checks supplied visible-source
snapshots, while the gateway also checks the original persisted spans/digests.
Remote verifier output cannot independently establish authorization or truth.

The new `/api/deployment` resource documents configured modules, containers
and transports in Swagger and the API Explorer. It reports configuration, not
measured live dependency health. Inspect Compose healthchecks to determine
whether each container is healthy. Metadata events such as
`agent.planner.completed` retain the parent trace ID without logging objectives.

## Authentication, deadlines and failure behavior

- Internal endpoints are not published to host ports. Agents expose port 8100
  inside the Compose network; MCP exposes 8101.
- `INTERNAL_SERVICE_KEY` authenticates the internal RPC and both SSE/message
  MCP endpoints. The public demo bearer tokens are not accepted in its place.
  Its `.env.example` value is public local-lab configuration, **not a secret**.
  Replace it before any shared deployment; production needs managed,
  independently scoped workload identity/TLS, not this shared development key.
- Agent requests have a strict versioned schema, correlation ID, absolute
  deadline and bounded task/evidence arrays. Payloads are size-limited.
- HTTP calls are bounded by the remaining original runtime deadline and a
  five-second per-call ceiling. Remote failures return explicit unavailable,
  timeout or schema-incompatible outcomes.
- If remote transport is configured, there is **no silent in-process fallback**.
  A stopped planner cannot produce a falsely successful plan.
- MCP connections use the real SDK's authenticated SSE transport, finite
  connect/read deadlines, and lifecycle cleanup.
- Agent health endpoints expose no credentials or task payloads. They measure
  liveness, not retrieval quality or end-to-end readiness.

The backend image contains the shared application source for reproducible
builds; this is process/container isolation, not a claim that source code is
hidden from sibling images. Shared Docker networking is also not a
production zero-trust boundary.

## Run and inspect

From the repository root:

```bash
docker compose up --build -d
docker compose ps
docker compose logs --tail=30 agent-planner agent-verifier mcp-safe-tools
curl -sS http://localhost:8000/api/deployment \
  -H 'Authorization: Bearer demo-reader'
```

Agent OpenAPI is available internally, for example:

```bash
docker compose exec -T backend python -c \
  "import urllib.request; print(urllib.request.urlopen('http://agent-planner:8100/openapi.json').read().decode())"
```

Rebuild/restart a specific role without changing another role's process:

```bash
docker compose up --build -d agent-finance
```

Removing a service or changing its protocol requires updating the matching
client contract and tests. Do not point the server-side URL configuration at
untrusted hosts.

## Offline tests and development

Without `AGENT_URL_TEMPLATE`, the client imports the same per-role module and
executes it directly. Without `MCP_SERVER_URL`, the actual MCP subprocess uses
stdio. This explicit offline mode keeps the deterministic suite independent of
Docker; it is not an automatic recovery from a broken remote deployment.

Compose sets these variables for **both** the API and Temporal worker:

```text
AGENT_URL_TEMPLATE=http://agent-{role}:8100
MCP_SERVER_URL=http://mcp-safe-tools:8101/sse
INTERNAL_SERVICE_KEY=<local configured service credential>
```

The seven agents are existing deterministic role implementations, not seven
hosted generative models. Their extraction does not establish distributed
consensus, semantic entailment, or production availability guarantees.
