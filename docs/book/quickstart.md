# Reproduce the companion, then hand it to a new reader

Companion: `1.1.0-book-preview.1`. This is an editorial preview, not production certification.

## Prerequisites

- Docker Desktop or Docker Engine with Compose v2, running.
- Internet access for the initial pinned image/package build and Swagger CDN assets.
- Available loopback ports: 8180 for the learning stack; 8080, 8000, 8088,
  7233, and 55432 for the full stack.
- Node/npm only for editing/building the UI or regenerating book material.
  Python 3.12 only for host-side backend tests; Docker provides it otherwise.
- Run commands from the companion root. Never paste private documents or real
  credentials into a book screenshot.

## Stage A: the smallest useful stack

```bash
cp .env.example .env  # first setup only; do not overwrite an existing .env
docker compose -f compose.learning.yaml up --build -d
docker compose -f compose.learning.yaml ps
python3 scripts/doctor.py --compose-file compose.learning.yaml --base-url http://localhost:8180
```

Open http://localhost:8180. The three containers are PostgreSQL/pgvector,
FastAPI, and React/nginx. Role modules run in-process and MCP uses actual stdio.
This is an intentional transport mode, not fallback after remote failure.
Model mode is fixed to deterministic for this teaching stack.

1. Inspect Documents & chunks and the synthetic expense policy source.
2. Retrieve `expense policy`; inspect the exact quoted source offsets.
3. Run chapter 2 with budgets 1 and 3; retain the different terminal envelopes.
4. Open a chapter's learning contract and complete its milestone.
5. A Temporal workflow request must fail explicitly: this stack has no Temporal
   server or worker. Use Stage B for durable orchestration and remote services.

`LEARNING_UI_PORT` and `LEARNING_SUBNET` can avoid local conflicts. The learning
project uses its own named database volume and network, not the full-stack data.
Stop only this project when finished:

```bash
docker compose -f compose.learning.yaml stop
```

Do not use volume deletion as a troubleshooting shortcut.

## Stage B: remote boundaries and durability

```bash
docker compose up --build -d
docker compose ps
python3 scripts/doctor.py
```

Open http://localhost:8080; Swagger is http://localhost:8080/docs.
The default full stack still has all 15 containers, including seven agent
services, one MCP server, Temporal server/UI/worker, and OTel collector.
Its data is separate from Stage A. Create new synthetic examples in the chosen
environment rather than assuming data moved between stacks.

Run a workflow and wait for **completed**, then inspect real Temporal history
at http://localhost:8088. A start acknowledgement is not a completed activity.

## Verification commands

```bash
docker compose exec -T backend python -m pytest -q
python3 scripts/services_smoke.py --base-url http://localhost:8080
python3 scripts/acceptance.py --base-url http://localhost:8080
docker compose exec -T backend python -m app.experiments --repeats 3
cd frontend
npm ci
npm run build
npm run book:build
npm run book:check
npm run screenshots:book
# Refresh figure/code traceability after a new capture:
npm run book:build
```

The HTTP suites create synthetic test records; the screenshot script creates
new chapter runs/events and a real workflow. Experiments are different: they
use their own in-memory SQLite database, roll back every case, and never modify
the application database. They are not PostgreSQL acceptance tests.

## Troubleshooting

| Observation | Diagnose | Do not assume |
|---|---|---|
| Docker engine unavailable | Start Docker; inspect `docker info` locally | A Compose config check proves services are running |
| Port already allocated | Choose unused configured loopback ports | Another user's service may be stopped |
| Network pool/subnet conflict | Choose an unused `WORKBENCH_SUBNET` or `LEARNING_SUBNET` | Network/volume pruning is safe |
| API authentication error | Check configured demo tokens; doctor accepts `WORKBENCH_TOKEN` | The UI identity selector creates real users |
| Agent/MCP unavailable in full stack | Inspect that project's service health/logs | Gateway should silently switch to local transport |
| Temporal unavailable in learning stack | Switch to full stack for workflow chapters | The UI simulates durable execution |
| No seeded document | Check whether it was deliberately deleted; re-ingest synthetic data explicitly | Restart should resurrect deleted records |
| Book check says stale output | Run `npm run book:build`, review the changes, rerun check | Generated files should be edited independently |

## Clean-machine handoff gate

This environment's successful rebuild is **not** a clean-machine result.
An independent reader must record OS/architecture, Docker/Compose versions,
chosen ports, source-manifest verification, start duration, actual command
outcomes, one supported retrieval, one budget failure, and one completed
Temporal workflow. Record surprises and update this guide before publication.
Do not mark this gate passed until that evidence exists.
