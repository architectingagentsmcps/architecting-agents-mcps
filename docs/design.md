# Architecture decisions and learner exercises

## Incident and mental model

Maya is preparing an expense-policy answer before a finance review. The first
search hit talks about an old policy and sounds relevant, so a naive assistant
turns it into a confident answer. The shortcut was reasonable: semantic
similarity appeared to be a sufficient relevance signal. It was not sufficient
evidence of current authority, access, or claim support.

Think of retrieval as a librarian finding material, not a judge establishing
truth. The analogy stops at the policy boundary: the software must enforce
tenant/ACL visibility and source-span provenance mechanically, not rely on the
librarian's judgment. This implementation separates those checks from ranking
and model-directed proposals.

## Pattern card

**Intent:** return inspectable, bounded, evidence-bearing outcomes.

**Context:** a synthetic multi-tenant enterprise knowledge lab with fallible
retrieval, proposed tools and asynchronous execution.

**Forces:** reproducibility versus model realism; workflow simplicity versus
adaptive planning; source relevance versus source authority; durable execution
versus duplicate effects; useful diagnostics versus payload exposure.

**Solution:** a shared request/result boundary, fixed server-resolved
principals, resource-level policy, bounded orchestration, versioned source
spans, validated tools and action-bound approvals. Use Temporal when the
demonstration needs actual durable workflow history, not as a replacement for
application authorization.

**Consequences:** the deterministic model makes covered regressions
reproducible but does not establish natural-language reasoning quality.
Persistent history helps inspection but increases retention responsibilities.
Rejecting insufficient evidence is more honest than always generating an
answer, but may frustrate a learner until sources are corrected.

**Related patterns:** ports/adapters, finite-state machine, provenance-aware
RAG, optimistic concurrency, policy enforcement point, idempotency,
human approval and circuit breaker.

## ADR: choose the least autonomous sufficient design

| Condition | First choice | Why | Revisit trigger |
|---|---|---|---|
| Fixed, known steps and deterministic validation | Workflow | Small, reviewable control flow | Legitimate inputs need substantially different safe paths |
| Unknown next action but narrow tool space | Bounded planner/executor | Plans can adapt without granting authority | Repeated budget exhaustion or unverifiable plans |
| Independent subtasks with explicit merge contract | Parallel workers / supervisor | Controlled fan-out and attributable results | Conflicts or coordination cost exceed benefit |
| Work spans worker restarts or delayed activity | Temporal workflow | Durable history and activity retry semantics | State or action compatibility changes |
| Simple local lookup | Direct tool / SQL query | Avoid needless agents and model cost | Retrieval needs evidence assembly across sources |

Do not use a supervisor just because several roles can be named. Do not use
vector ranking as a permission system. Do not use a planner's prose as a
validated executor contract.

## Formulas and their limits

| Measure | Formula | Interpretation / limit |
|---|---|---|
| Cosine similarity | `dot(q,d) / (norm(q) * norm(d))` | Ranking signal, not truth or authorization; zero vectors need explicit handling |
| Precision@k | `relevant retrieved / retrieved` | Denominator is the number actually returned; define empty-result behavior |
| Recall@k | `relevant retrieved / total labeled relevant` | Requires a labeled relevant set, not an invented denominator |
| Citation correctness | `valid supported citations / emitted citations` | Exact source identity/span checks differ from semantic entailment |
| Abstention correctness | `correctly abstained unanswerable cases / labeled unanswerable cases` | Needs explicit unanswerable fixtures |
| Task success | `successful cases / attempted cases` | Report severe failures separately; averages can hide critical regressions |
| Context budget | `sum(selected item costs) <= allowed budget` | Preserve provenance when truncating; character/word estimates are not provider token accounting |
| Optimistic update | `write only if stored_version == expected_version` | Must be enforced atomically by storage |
| Bounded retry delay | `min(cap, base * 2**attempt)` | Retry only safe operations within the original deadline |

The UI and API expose actual adapter names and evaluation definitions. These
equations are explanatory, not a claim that every metric has already been
measured. Hash-based local embeddings are not a pretrained semantic model.
Extractive source quotes do not establish general semantic entailment.

## Diagram review

The editable [architecture diagram](architecture.mmd) answers: **where are
identity, execution, evidence and durable workflow boundaries?** Notice that
the policy and executor are not model-owned, and that Temporal history is
separate from the application database records. TLS, production ingress,
replication and third-party providers are deliberately omitted.

The UI's source-to-answer illustration answers: **how does source data become
answer evidence?** Follow ingestion, identity/version, chunking, embedding,
visibility filtering, ranking, context packing and citation validation.
Its omission is an explanation of every database index or network hop.

The retrieval sequence answers: **which decisions must occur before exposing
content?** Authorization must precede context assembly; evidence validation
must precede a confident answer. The before/after comparison contrasts naive
top-hit context with source-aware support and explicit abstention.

The evaluation flow answers: **what would disprove our design?** A versioned
fixture enters the same public capability boundary, actual output is compared
with predeclared expectations, and a severe failing case must remain visible
even if the average improves. A tiny synthetic corpus does not establish a
production recall distribution.

## One-page decision worksheet

Copy these prompts into your own engineering review, not into a model's
authorization instructions:

1. What user-visible failure are we preventing, and what is its cost?
2. Which steps are known in advance? Which genuinely need adaptive choices?
3. Who establishes identity, tenant and resource authority?
4. What inputs and results are untrusted at each boundary?
5. What are the absolute deadline, step/tool/fan-out limits and stop states?
6. What exact evidence makes an answer supported? When must we abstain?
7. Which operations are read-only, idempotent, approval-bound or ambiguous?
8. What changes after a timeout, restart, duplicate request or stale approval?
9. What failure fixture will reject the design before a release?
10. What deployment/context change invalidates this decision?

## Transfer exercises

- Build five answerable and five unanswerable questions against your own
  synthetic corpus. Label relevant source IDs **before** running evaluation.
- Define a freshness policy per source class. A finance policy might expire
  sooner than a historical project retrospective; one global threshold can be
  misleading.
- Introduce contradictory same-authority sources. Require a visible conflict,
  not silent selection of whichever one ranks first.
- Change an approved action's arguments. Observe that approval for the old
  digest is not authority for the new action.
- Replace a single workflow step with an independent parallel branch. State
  the merge and late-result policy before adding concurrency.
- Compare a direct workflow and a planner on identical fixtures, budgets and
  adapters. Prefer the simpler pattern when outcomes are equivalent.

## Misconceptions to reject

- A high similarity score is not a permission or support guarantee.
- A source citation string is not proof that the quoted span exists.
- More agents do not automatically provide independent verification.
- A successful start request is not a completed Temporal activity.
- A healthy API is not an evaluation pass.
- Pinned dependencies are not a supply-chain audit.
- Offline test success is not live-model quality or production assurance.
