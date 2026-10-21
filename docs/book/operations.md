# Production-readiness and recovery exercises

This is a learning reference with public local demo credentials. None of the
following gates is passed merely because containers start or synthetic tests
pass. Assign a named owner and retain actual drill evidence before production.

| Gate | Required evidence | Current boundary |
|---|---|---|
| Identity and authorization | Verified issuer/audience/expiry, tenant mapping, least privilege, negative tests | Fixed synthetic bearer principals; not enterprise identity |
| Secrets | Rotation procedure, secret-store integration, redacted logs/figures | Local environment configuration; no production secret manager |
| Schema evolution | Versioned forward migration, compatibility test, rollback/restore plan | SQLAlchemy create_all initializes tables; it is not a migration strategy |
| Backup and restore | Representative restore, integrity/behavior checks, recovery point/time objectives and operator ownership | Automated tiny synthetic logical restore exists; production RTO/RPO remain unverified |
| Durable effects | Idempotency keys, bound approvals, unknown-outcome reconciliation, replay test | Synthetic protected publications; external effects need their own contracts |
| Provider resilience | Real timeouts/throttling, concurrency limits, rate/cost controls, incident procedure | Bounded provider calls; virtual-clock chapter retries are not production backoff |
| Data lifecycle | Retention/deletion policy, backup expiry, tenant purge evidence, owner | Memory TTL and document deletion do not constitute a complete compliance program |
| Observability | Correlated traces, useful alerts, SLOs/error budget, named responders | Events and OTel collector; no full dashboard/alert/SLO platform |
| Performance | Representative load/concurrency and tail latency, resource/cost envelope | Capped local HTTP sample exists; not saturation/capacity/SLO evidence |
| Release | Versioned artifact, evidence matrix, staged rollout, rollback rehearsal | Book preview manifest; no CI/CD certification |

## Automated synthetic backup/restore and HTTP rehearsal

From the repository root, with Docker Engine/Compose available:

```bash
python3 scripts/recovery_drill.py \
  --requests 40 --concurrency 2 --max-p95-ms 2000
cd frontend
npm run book:build
npm run book:check
```

The [orchestrator](../../scripts/recovery_drill.py) uses
[the separate learning Compose project](../../compose.learning.yaml), not the
full stack's PostgreSQL. The learning project must have a free configured subnet.
It starts only its PostgreSQL service and builds the backend image. Initial
image/dependency downloads can require network access; no model provider is used.
Allow a safe lab window, because Docker builds and local queries share host
resources. No live/shared database is a dump/restore target.

### Exact safety boundary

1. Allocate a UUID and validate the source/restore database names against that
   exact UUID. Refuse existing names before creating anything. Never accept a
   caller-supplied database name or general SQL.
2. Create two fresh databases on the learning PostgreSQL service. Do not copy
   its existing `workbench` database or the full-stack database.
3. Run [the synthetic probe](../../backend/app/recovery_probe.py) with
   deterministic mode, sample seeding disabled, no external agent/MCP
   transports, no OTel exporter, and an empty additional-principals map.
   Seeding refuses nonempty record/chunk storage; later probes require the
   exact run's synthetic marker.
4. Seed public source versions, ACL/tenant-negative fixtures, active/expired/
   deleted memory, a provenance-bearing graph edge, version-2 CAS state, and
   a consumed bound approval with a synthetic publication.
5. Dump only the new source using `pg_dump --format=custom`; restore using
   `pg_restore --exit-on-error` into only the other new database. The temporary
   dump is deleted, not published.
6. Before behavior probes create audit/events, compare canonical SHA-256
   fingerprints of **every record and chunk field**, including versions,
   creation/expiry timestamps, source spans, provenance, and pgvector values.
   Then verify actual API visibility, latest-version citation grounding, graph
   traversal, TTL/deletion, stale CAS rejection, consumed approval retention,
   idempotent effect replay, and reader write denial.
7. Start a disposable Uvicorn gateway bound to a dynamically allocated
   **127.0.0.1-only** port against the restored database. Measure only its
   synthetic read-only retrieval workload.
8. Remove only allocated containers with the matching ownership label and the
   exact new database names. Never prune Docker, delete volumes/networks, or
   drop an existing `workbench` database. Return learning PostgreSQL to stopped
   if the runner started it, unless another learning service became active.
   Already-running learning PostgreSQL is left running.

The CLI rejects overlapping runs with a temporary `.book-recovery.lock`.
If an interrupted process leaves this lock, inspect its PID and Docker state
before removing only that stale lock. Do not automatically bypass it.
Ordinary errors still execute scoped cleanup. Cleanup failures are recorded and
force a nonzero exit; inspect the **exact resources named in that report**
instead of using broad cleanup commands.

### Evidence and publication

[The retained JSON report](../evidence/book-operations.json) records PostgreSQL
version, immutable backend image ID, source SHA-256 hashes, dump size/hash,
record/chunk fingerprints, individual checks, measured timings, HTTP results,
and cleanup outcomes. It contains only synthetic identifiers/metadata, not
database URLs, tokens, source dumps, or raw response bodies.

`npm run book:build` derives [the book's operational summary](operational-summary.json)
from this report. Both
build/check refuse a failed report, failed cleanup, fingerprint differences,
or changed backend/harness source hashes. Re-run the rehearsal after those
sources change. The summary is a publication record, **not live health**. Book Readiness has
been removed from both learner and admin navigation/routing; evidence remains
in these documentation files. Earlier screenshots are historical captures,
not current menu references.

The executed sample restored 18 records and four 64-dimensional vector chunks
with identical fingerprints. Read its timestamp and actual timings in the
report rather than treating numbers in a screenshot as current.

## Bounded HTTP measurement: interpreting the numbers

[The HTTP probe](../../scripts/load_probe.py) has hard ceilings of **200 requests,
eight workers, and a ten-second timeout per request**; the integrated rehearsal
uses a five-second request timeout. Defaults are 40 requests and two workers.
It accepts only a numeric loopback HTTP address with an explicit port, disables
proxies/redirects, and requires the exact synthetic fixture manifest. Before
sending load it checks readiness, deterministic model mode, the two expected
public document IDs, source ID, latest version, content, and digest.

Each measured response must complete with the expected value, latest document,
source/version/digest, and exact source span. HTTP errors, transport timeouts,
malformed/oversized JSON, and invalid answer contracts remain explicit failed
samples. No retries or warm-up requests are hidden.

- `duration_seconds`: wall-clock measured request window, excluding startup,
  preflight, backup/restore, and cleanup.
- `successful_requests_per_second`: valid responses / measured wall time,
  not an estimate of sustainable production throughput.
- `latency_ms`: all measured requests, including errors; nearest-rank
  percentile = `sorted(samples)[ceil(q * n) - 1]`.
- `successful_latency_ms`: valid responses only; missing samples yield null,
  never a fabricated zero latency.
- `latency_gate`: only compares observed p95 with the caller's explicit
  `--max-p95-ms`. Omit it and the gate is `not-evaluated`. The example's
  2000 ms is a deliberately chosen rehearsal threshold, **not a derived SLO**.
- Invalid answer contracts or a failed supplied latency gate produce a nonzero
  exit **after preserving measured evidence**.

The standalone HTTP probe requires `WORKBENCH_TOKEN`, `--base-url`, `--fixture`,
and `--output`. It is an advanced diagnostic for an existing disposable fixture;
prefer the integrated orchestrator, which owns the database/gateway lifecycle
and never publishes its temporary fixture manifest.

This is a tiny closed-loop local dataset/window, without nginx, remote agents,
MCP traffic, Temporal, external effects, live Azure, long-running soak, resource
budgets, or representative tenant distributions. Do not extrapolate a production
capacity, provider cost, tail-latency guarantee, RTO, or RPO from it.

## Regression checks for the rehearsal

```bash
python3 -m unittest discover -s scripts -p 'test_*.py' -v
cd backend
.venv/bin/python -m pytest tests/test_recovery_probe.py -q
cd ../frontend
node --test scripts/build-book.test.mjs
```

The unit tests cover target/name guards, marker/nonempty-store rejection,
fingerprint sensitivity, restored API contracts, request/concurrency bounds,
actual loopback HTTP, redirect refusal, error/sample accounting, quantile
formula, explicit threshold failures, ownership-scoped cleanup, existing/new
learning activity, overlapping-run exclusion, and credential redaction.
Publication tests alter only temporary fixture copies and prove that stale
sources, failed cleanup, a mismatched restore, lost/error samples, run-ID
mismatches, and a numerically failed threshold cannot publish a passed snapshot.

## Migration/release drill

Design migrations before changing persisted schemas. Rehearse forward migration
on a restored synthetic copy; verify old/new client compatibility and integrity.
Document whether rollback is a reverse migration, application rollback with
compatible schema, or restore. Never call create_all a migration tool.

The release manifest hashes named source/test files. Verify it after updates
using `npm run book:check`. It is a source inventory, not a signed artifact or
Git release. A published release/tag, independent reproduction, and artifact
signing remain publication/deployment tasks.

## Unknown-outcome and outage exercises

- Use chapter 21 `conflict` to inspect needs_reconciliation and replayed=false.
  Its clock/backoff is simulated; do not claim real wait-time measurements.
- The full-stack `scripts/services_smoke.py --outages` stops/restarts only that
  Compose project's planner/MCP. Run it only during a safe lab window.
- With real external effects, verify resource state before retrying a timed-out
  write; preserve the idempotency key and exact approved payload.
- Record detection, containment, diagnosis, reconciliation, recovery, and
  post-incident follow-up separately.

## Publication exit rule

Unassigned owners, missing measurements, unexecuted drills, and illustrative
controls remain explicitly **not verified**. A synthetic pass rate cannot
average away a tenant leak, unauthorized effect, or invalid source claim.
