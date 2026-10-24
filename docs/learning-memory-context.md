# Connect approved memory to context

Storing a value is not yet a memory policy. This Workbench development lab uses
the existing record model to demonstrate a complete, deliberately narrow path:
propose, approve, retrieve, assemble context, run, expire or delete.

It is separate from the original `/api/memory` CRUD demonstration and does not
silently change that endpoint or its UI. Run it through the development CLI.

## Run the lifecycle

After installing the Workbench dependency lock, enter `backend`:

```bash
../.venv/bin/python -m app.development_lab memory
```

The CLI creates its own in-memory database. It proposes a synthetic `concise`
presentation preference, observes that unapproved memory is absent from context,
explicitly approves it as the owner, builds the model request and completes the
scripted calculation through the actual tool loop. Another principal receives
no memory. Deletion removes the preference from subsequent context reads.
The validated preference also selects a deterministic concise display (`13`)
instead of the default explanatory sentence; it does not change the tool result.

Inspect `before_approval`, `after_approval`, `prompt_presentation`,
`other_principal` and `after_deletion`. The answer remains `13`: a style
preference must not change arithmetic or grant permission.

## Follow the code and contracts

`backend/app/learning_memory.py` implements:

- `propose`: accept only `concise` or `detailed`, a bounded source reference and
  a TTL of 1–86,400 seconds. Save owner, tenant, purpose and proposed status.
- `approve`: require the exact owner, tenant and current record version.
  A conditional update prevents stale approvals from succeeding.
- `context`: admit only approved, unexpired, same-owner preferences. Choose the
  newest created eligible preference with an ID tie-break. Carry its record ID,
  version, source reference, expiry and purpose.
- `forget`: delete the primary record so future reads no longer include it.

`prompt_messages` consumes only the validated presentation enum, in the user-data
message. It does not use stored text as a system instruction, authorization
decision, factual source or side-effect ledger. Even a tenant administrator
cannot approve another owner's preference through this lab's functions.

## Change, challenge and verify

```bash
../.venv/bin/python -m pytest -q tests/test_learning_memory.py \
  tests/test_development_lab.py
```

Change the preference to `detailed`, create a competing candidate, and inspect
which approved record wins. Test an expired record, a stale version, another
owner/tenant, an unapproved value and an instruction-bearing value. The suite
checks these boundaries; do not infer coverage from a single happy CLI run.

The memory is not a ranked semantic index, conversation summarizer or consolidation
worker. Expiry excludes a record; it does not physically erase it. Deletion does
not erase previous prompts, responses, logs or backups. A persistent application
must define those retention and cleanup policies before making a deletion promise.
Write an ADR explaining why a constrained preference was chosen before adding
free-form durable memory.
