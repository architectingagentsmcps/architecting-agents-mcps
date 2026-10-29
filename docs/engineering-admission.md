# Authenticated API Start-Rate Admission

This local teaching extension is disabled by default. In the existing private
Compose environment set `REQUEST_RATE_LIMIT_ENABLED=true`, then rebuild/recreate
the backend with the same project and retained database configuration. Both
`compose.yaml` and `compose.learning.yaml` pass the setting to the backend.

`backend/app/core.py::principal` authenticates the configured token first and
derives its tenant. `backend/app/admission.py::TokenBucket` then admits protected
API requests using that trusted tenant: ten initial tokens, one refilled per
second. A caller cannot select a fresh bucket with `X-Tenant`, a prompt, or an
unverified role. Users in the same tenant share a bucket.

HTTP 429 includes `Retry-After` in seconds. A bounded table of at most 1,024
active keys rejects further new keys with 503 when no fully replenished key can
be reclaimed. Unknown callers remain 401. Health/readiness endpoints stay
outside this authenticated gate. No credential, prompt, or document is stored
in the bucket table.

From the locked backend environment:

```bash
python -m pytest -q -p no:cacheprovider tests/test_admission.py
python -m pytest -q -p no:cacheprovider
```

The focused suite exercises refill, tenant isolation, concurrent starts, bounded
key capacity, invalid configuration, authentication and HTTP retry headers.
It uses an injected clock instead of waiting. It does not measure throughput.

Admission counts authenticated HTTP attempts, including requests that later fail
input validation, authorization, or dependency checks. It is not a successful-job
counter. Internal model/tool retries need their own shared per-run allowances.
Do not blindly retry uncertain writes because a timer expired; reconcile the
stable effect identity first. Rate admission grants no extra tool permissions.

## Production Boundary

State and synchronization are process-local and reset on restart. Multiple API
replicas each have their own bucket; this is not fleet-wide rate limiting.
Use a reviewed gateway or atomic shared quota store for a production deployment,
define unavailable-store behavior, and separately bound concurrency, queue size,
provider/model quotas, tool calls and spend. Keep attributable effect audit records
separate from operational logs. This module is not IAM, an immutable audit store,
a production certification, or proof of legal compliance.
