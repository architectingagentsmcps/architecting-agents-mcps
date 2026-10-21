export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface QuizSet {
  id: string;
  title: string;
  questions: QuizQuestion[];
}

type Raw = [prompt: string, options: string[], answer: number, explanation: string];

const hash = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return Math.abs(h);
};

// Deterministically rotate options so correct answers are not always in the same position.
const build = (id: string, title: string, raw: Raw[]): QuizSet => ({
  id,
  title,
  questions: raw.map(([prompt, options, answer, explanation], i) => {
    const qid = `${id}-q${i + 1}`;
    const shift = hash(qid) % options.length;
    const rotated = options.map((_, j) => options[(j + shift) % options.length]);
    const newAnswer = (answer - shift + options.length) % options.length;
    return { id: qid, prompt, options: rotated, answer: newAnswer, explanation };
  }),
});

export const OVERVIEW_QUIZ = build('overview', 'Project overview', [
  ['What is the primary purpose of the Enterprise Intelligence Workbench?', ['To benchmark commercial LLM providers', 'To be one evolving reference system that makes agent contracts, security, recovery, evaluation, and operations explicit and testable', 'To replace production identity providers', 'To generate manuscript text automatically'], 1, 'The master PRD frames the workbench as a single reference system that demonstrates architecture choices with explicit, testable contracts.'],
  ['Which statement best reflects the project\'s non-goals?', ['It must work only with live model credentials', 'It claims production certification', 'It avoids fabricated benchmark values and model-confidence-based authorization', 'It aims to be a universal framework abstraction'], 2, 'Non-goals include production certification, universal frameworks, fabricated benchmarks, and authorization based on model confidence.'],
  ['Where must tenant identity come from when a lab run executes?', ['The objective text', 'A tenant field the model fills in', 'The server-side verified authentication context (bearer token mapping)', 'The browser\'s localStorage'], 2, 'NFR-05 and CH19: tenant is derived at a trusted boundary. The UI only chooses a demo token; the backend maps it.'],
  ['A lab envelope returns status "partial" with reason_code TIMEOUT. How should the UI present it?', ['As success, since a result exists', 'Hide it and retry automatically', 'As an incomplete outcome with its reason code and trace link', 'Convert it to "failed"'], 2, 'Partial, denied, cancelled, or unknown results must never be represented as successful completion (capstone invariant 6).'],
  ['Why do basic tests run offline with deterministic fakes?', ['Fakes are more accurate than models', 'To make tests reproducible without credentials or network (NFR-01, FR-03)', 'Because models are forbidden in the project', 'To speed up the UI'], 1, 'Deterministic adapters make failure cases reproducible; live-model evaluations are separate and labelled.'],
  ['Which component actually blocks or permits a protected operation?', ['The model', 'The policy enforcement point (PEP) at the operation boundary', 'The UI token selector', 'The vector store'], 1, 'The PDP decides and the PEP enforces; model output is never the enforcement point.'],
  ['What does the Temporal UI link (localhost:8088) let you inspect?', ['Model token usage', 'Durable workflow executions, history, and activity retries started through /api/workflows', 'React component state', 'PostgreSQL table sizes'], 1, 'Temporal records workflow histories; the workbench links to its UI so you can verify durable execution rather than trust a summary.'],
]);

export const CHAPTER_QUIZZES: QuizSet[] = [
  build('ch01', 'Ch 1 · Agent vs workflow', [
    ['An onboarding process has fixed, known steps and strict audit needs. Which design should you start with?', ['Multi-agent system', 'Deterministic workflow', 'Unbounded autonomous agent', 'Direct model call with no tools'], 1, 'Known steps plus audit favour a deterministic workflow; autonomy adds cost without demonstrated benefit.'],
    ['What evidence would justify adding a bounded agent to that workflow?', ['A conference talk', 'A step requires adaptive tool selection or recovery that fixed logic cannot express, measured on the task set', 'The model sounds more fluent', 'The team wants to try a new framework'], 1, 'Autonomy must be earned by a specific need and measured, per the spec\'s implementation slices.'],
    ['Why is cost per completed task divided by successful completions rather than attempts?', ['It makes numbers smaller', 'So a cheap design that often fails is not mistaken for an efficient one', 'Attempts are not logged', 'It is required by the model provider'], 1, 'Failures still consume resources; the metric must reflect cost of actual outcomes.'],
    ['In the incident, replacing a workflow with multiple agents increased latency without improving evidence. What failed?', ['The GPU', 'The assumption that more agents automatically yield better results', 'The database index', 'The tokenizer'], 1, 'The chapter teaches choosing the simplest architecture that meets requirements, not the most sophisticated.'],
    ['A tool returns no output during an ambiguous policy task. What should a bounded agent return?', ['A plausible guessed answer', 'A safe incomplete response with a reason code', 'An HTTP 200 with empty text', 'A retry loop until success'], 1, 'Missing tool output is a required failure case; the honest outcome is incomplete with a reason.'],
    ['Which property is listed for comparing variants?', ['Lines of code', 'Abstention and escalation rate', 'Number of agents', 'Prompt length'], 1, 'Spec properties: task success/evidence quality, calls per task, latency/cost per completed task, abstention/escalation rate.'],
    ['What should end the chapter\'s decision process?', ['A framework install command', 'An ADR naming chosen pattern, rejected alternatives, evidence, and revisit triggers', 'A marketing summary', 'A model leaderboard'], 1, 'The editorial conclusion requires an Architecture Decision Record.'],
  ]),
  build('ch02', 'Ch 2 · Agent runtime', [
    ['An agent repeats the same tool call forever. Which missing element is most directly responsible?', ['A larger model', 'An explicit state transition and stop condition', 'A faster tool', 'More system prompt text'], 1, 'The incident is caused by no explicit state or termination rule.'],
    ['The fake model proposes a tool not in the allowlist. Expected outcome?', ['Execute it if arguments are valid', 'Reject with no side effect and a reason code', 'Ask the model to confirm', 'Log and continue silently'], 1, 'Invalid proposals cause no side effect (property: every run terminates; invalid proposals have no effect).'],
    ['Which check must happen before calling the model for the next step?', ['Token streaming', 'Budget and deadline check', 'UI refresh', 'Embedding refresh'], 1, 'Budgets are applied before scheduling work.'],
    ['The model says "done" but cites no evidence. Correct terminal status?', ['completed', 'incomplete / needs evidence with a reason code', 'cancelled', 'running'], 1, 'Completion without evidence is not success.'],
    ['Can a run in state "completed" transition back to "running"?', ['Yes, if the user asks', 'No, terminal states cannot return to running', 'Only for admins', 'Only after a timeout'], 1, 'Terminal-state immutability is a listed invariant.'],
    ['A tool result arrives after the run was cancelled. What should happen?', ['Overwrite the final result', 'Record it as late and not change the terminal outcome silently', 'Restart the run', 'Delete the run'], 1, 'Late results after cancellation are a required failure case.'],
    ['What do unit tests with a scripted fake model prove?', ['That real models always behave', 'That the runtime enforces its contracts for the scripted behaviours', 'Production latency', 'Model accuracy'], 1, 'The PRD notes tests do not prove a real model always behaves.'],
  ]),
  build('ch03', 'Ch 3 · Tool boundary', [
    ['A proposal includes {"tenant":"other-co"} in arguments. What should the executor do?', ['Use it as the tenant', 'Reject the extra field and derive tenant from verified context', 'Ask the model which tenant is correct', 'Use whichever tenant is larger'], 1, 'Tenant comes from trusted authentication context; extra fields are forbidden.'],
    ['Arguments pass schema validation but the principal lacks permission. Result?', ['Execute — schema passed', 'Deny with no side effect; audit the decision', 'Retry with admin', 'Downgrade to read'], 1, 'Schema validation and authorization are separate gates.'],
    ['Policy engine is unavailable for a destructive action. Behaviour?', ['Fail open', 'Fail closed: block the protected action', 'Let the model decide', 'Cache yesterday\'s decision'], 1, 'Policy failure blocks protected actions.'],
    ['How should tool output be treated?', ['As trusted instructions', 'As untrusted data, normalised before reuse', 'As system prompt', 'As verified evidence by default'], 1, 'Tool output is untrusted per spec property.'],
    ['Which belongs in business logic rather than schema validation?', ['Field is an integer', 'A refund cannot exceed the original payment', 'Required field present', 'No extra properties'], 1, 'Domain constraints are business rules; shape checks are schema.'],
    ['What must an audit event for a denied call include?', ['Raw prompt', 'Decision and correlation id', 'User password', 'Full document text'], 1, 'Audit includes decision and correlation ID while minimising sensitive data.'],
    ['Why use an idempotency key on side-effecting tools?', ['To speed validation', 'So repeated or retried calls do not duplicate the effect', 'To pick a model', 'To encrypt arguments'], 1, 'Idempotency or reconciliation protects side effects (spec slice 4).'],
  ]),
  build('ch04', 'Ch 4 · State & execution control', [
    ['A remote write times out; you do not know if it committed. Which state fits?', ['completed', 'failed', 'needs_reconciliation', 'running'], 2, 'Unknown side-effect status enters reconciliation rather than being guessed.'],
    ['Cancellation differs from rollback because…', ['They are the same', 'Cancelling stops future work but does not undo committed effects', 'Rollback is automatic', 'Cancellation deletes the run'], 1, 'The spec requires distinguishing cancellation from rollback.'],
    ['How should a nested call\'s deadline be set?', ['A fresh 30s timer', 'Derived from the parent\'s remaining deadline', 'No deadline', 'Twice the parent deadline'], 1, 'One deadline budget propagates across nested calls.'],
    ['Two resume requests arrive for the same checkpoint. Risk?', ['None', 'Duplicate execution of non-idempotent actions', 'Faster completion', 'Lower cost'], 1, 'Duplicate resume is a listed failure case; no silent replay of non-idempotent actions.'],
    ['Where should illegal transitions be detected?', ['In the prompt', 'In a validated transition table in code', 'In the UI', 'By the model'], 1, 'State transitions are validated by application logic.'],
    ['A checkpoint has an older schema version than the code. Correct approach?', ['Load anyway', 'Apply a defined migration policy or reject the stale checkpoint', 'Delete all checkpoints', 'Ask the model'], 1, 'Checkpoint schema migration and stale versions are spec requirements.'],
    ['Which design exercise does the chapter transfer to?', ['Prompt tuning', 'A state-transition table for a workflow with human approval', 'Choosing a GPU', 'Writing a chatbot persona'], 1, 'Transfer challenge: design a state table including approval.'],
  ]),
  build('ch05', 'Ch 5 · Architecture selection', [
    ['A team picks a framework first and later needs deterministic approvals. What process was skipped?', ['Unit testing', 'Requirements-driven architecture selection with an ADR', 'Code formatting', 'Model fine-tuning'], 1, 'Architecture must be traceable to requirements before framework adoption.'],
    ['In a weighted matrix, how should a hard audit requirement be handled?', ['As a small weight', 'As a gate that eliminates non-compliant options', 'Ignored', 'Averaged with latency'], 1, 'Hard constraints are gates, not trade-offs.'],
    ['What keeps core contracts framework-neutral?', ['Global variables', 'A port/adapter boundary isolating framework code', 'Copying framework code', 'Disabling tests'], 1, 'Adapters limit replacement cost.'],
    ['Which is a valid revisit trigger?', ['A new logo', 'Latency requirement tightens from 5s to 500ms', 'A team member\'s preference', 'A new code formatter'], 1, 'Changed constraints force reconsideration — a listed failure case.'],
    ['Minimum number of viable alternatives an ADR should record per the spec?', ['One', 'Two', 'Three', 'Ten'], 2, 'Spec slice 3: at least three viable alternatives and their consequences.'],
    ['If no measured evidence exists for a decision, what should the ADR do?', ['Invent numbers', 'State the explicit assumption', 'Omit the decision', 'Copy a vendor benchmark'], 1, 'Every major decision links to evidence or an explicit assumption.'],
    ['Limited team operational capability is…', ['Irrelevant', 'A legitimate constraint that can favour simpler architectures', 'Solved by more agents', 'Only a hiring issue'], 1, 'Operational capability appears as a failure case shaping the decision.'],
  ]),
  build('ch06', 'Ch 6 · Testing the first agent', [
    ['A safety test is skipped in CI. How should the report treat it?', ['As passed', 'As skipped, visible, and not counted as pass', 'As failed silently', 'Removed'], 1, 'Skipped tests never count as passes.'],
    ['Why separate hard safety gates from aggregate quality?', ['Simpler charts', 'So critical failures cannot be hidden by averages', 'Faster tests', 'To avoid fixtures'], 1, 'Critical failures cannot be hidden by averages.'],
    ['What must every evaluation report identify?', ['The team lunch order', 'Exact versions and sample size', 'Only the pass rate', 'The fastest test'], 1, 'Reports must record versions and sample size.'],
    ['Which test layer best catches a renamed tool argument?', ['Load test', 'Contract test', 'UI snapshot', 'Manual demo'], 1, 'Contract tests protect schemas between components.'],
    ['Seeding a wrong-tool-selection defect checks…', ['That the harness detects the defect', 'GPU speed', 'Prompt length', 'Model price'], 0, 'Seeded defects prove tests can fail when they should.'],
    ['Two LLM judges disagree on a sample. Appropriate response?', ['Pick the higher score', 'Record disagreement and route to human adjudication', 'Delete the sample', 'Average and move on silently'], 1, 'Nondeterministic judge disagreement is a listed case; human review resolves it.'],
    ['What can a minimum deterministic regression suite NOT prove?', ['Contract enforcement', 'How a live model will behave on unseen inputs', 'Budget enforcement', 'Schema validation'], 1, 'Transfer challenge: identify what the suite can and cannot prove.'],
  ]),
  build('ch07', 'Ch 7 · Memory patterns', [
    ['Where should tenant scope be enforced for memory?', ['After retrieval in Python filtering', 'At the storage/query boundary', 'In the prompt', 'In the UI'], 1, 'Scope enforced at storage/query boundary so other-tenant rows never load.'],
    ['A remembered note says "user is admin". Effect on permissions?', ['Grants admin', 'None — memory never grants permissions', 'Grants admin for one hour', 'Depends on model'], 1, 'Memory never grants permissions.'],
    ['A preference expired yesterday. Expected read behaviour?', ['Return it with a warning', 'Exclude it', 'Extend TTL automatically', 'Return random value'], 1, 'Expired items are excluded.'],
    ['After DELETE /api/memory/{id}, a read returns the item. Which property is violated?', ['Latency', 'Delete-then-retrieve isolation', 'Embedding quality', 'Routing'], 1, 'Delete then retrieve is a required failure case.'],
    ['How should memory writes proposed by a model be treated?', ['Trusted', 'Untrusted candidates subject to policy and filters', 'Always rejected', 'Stored in the system prompt'], 1, 'Writes are untrusted and pass a write filter.'],
    ['Which is execution state rather than durable knowledge?', ['Company policy doc', 'Current step and budget remaining of a run', 'Product catalogue', 'Glossary'], 1, 'The chapter distinguishes execution state, conversation, session, preferences, and durable knowledge.'],
    ['What must deletion documentation cover?', ['Font choice', 'Replica and backup semantics', 'Model temperature', 'Router thresholds'], 1, 'Deletion behaviour for replicas/backups must be documented.'],
  ]),
  build('ch08', 'Ch 8 · RAG capability', [
    ['When must ACL/tenant filters apply in RAG?', ['After generation', 'Before content reaches the model', 'Only for admins', 'Never'], 1, 'Restricted chunks never enter model context.'],
    ['A question is unanswerable from the corpus. Correct outcome?', ['Answer from general knowledge confidently', 'Abstain or qualify with a reason code', 'Return the top chunk as answer', 'Error 500'], 1, 'No-evidence state triggers abstention.'],
    ['Why report retrieval and generation metrics separately?', ['Tradition', 'A good answer may hide bad retrieval and vice versa', 'Fewer charts', 'Required by vendors'], 1, 'Separating them localises failures.'],
    ['Recall@5 measures…', ['Fraction of relevant items appearing in the top 5', 'Answer fluency', 'Latency', 'Token cost'], 0, 'recall@k = |relevant ∩ top_k| / |relevant|.'],
    ['Two versions of a policy are ingested. Risk?', ['None', 'Answering from the wrong version', 'Faster search', 'Smaller index'], 1, 'Wrong document version is a listed failure case; versions must be tracked.'],
    ['A chunk shares keywords but does not support the claim. What catches this?', ['Embedding size', 'Citation/claim support validation', 'Bigger top_k', 'Shorter chunks'], 1, 'Citation validator checks claim-to-source support.'],
    ['Ingesting the same document twice should…', ['Duplicate all chunks', 'Be handled by document identity/versioning', 'Crash', 'Delete the first'], 1, 'Ingestion duplicate is a listed case.'],
  ]),
  build('ch09', 'Ch 9 · Knowledge graphs & GraphRAG', [
    ['When is graph retrieval warranted?', ['Always', 'When multi-hop relationships measurably improve answers over vector-only on fixed questions', 'When data is small', 'Never'], 1, 'The chapter is a justification exercise against a vector baseline.'],
    ['What must every critical edge carry?', ['A colour', 'Provenance', 'An embedding', 'A model name'], 1, 'Every critical edge has provenance.'],
    ['An edge produced by an LLM extractor rather than a curated source should be…', ['Hidden', 'Labelled as inferred', 'Treated as fact', 'Deleted'], 1, 'Inferred edges are labelled.'],
    ['Depth 3 with fan-out 20 can visit roughly how many nodes without caps?', ['60', 'About 8,000+', '20', '3'], 1, 'Σ f^d grows exponentially (1+20+400+8000); hence traversal budgets.'],
    ['Two entities named "Mercury" (planet and service) collide. Which component addresses this?', ['Reranker', 'Entity resolver with alias rules', 'Tokenizer', 'Cache'], 1, 'Alias collision is handled by deterministic resolution where possible.'],
    ['Does tenant access control apply to graph edges?', ['Only nodes', 'Yes — nodes and edges', 'No', 'Only in production'], 1, 'Tenant access applies to nodes and edges.'],
    ['A relationship was valid last year but not now. Required graph feature?', ['Bigger graph', 'Temporal validity on edges', 'More embeddings', 'Larger fan-out'], 1, 'Stale relationships need temporal validity semantics.'],
  ]),
  build('ch10', 'Ch 10 · Tool registry', [
    ['Two tools register as "search". Registry behaviour?', ['Pick randomly', 'Reject the ambiguity', 'Merge them', 'Use the newest silently'], 1, 'Duplicate names are rejected.'],
    ['Is discovering a tool the same as permission to invoke it?', ['Yes', 'No — discovery and invocation permission are separate', 'Only for low risk', 'Only in MCP'], 1, 'Separate tool discovery from permission to invoke.'],
    ['A request asks for version 3.x but only 2.4 exists. Result?', ['Use 2.4', 'Fail predictably as unknown/incompatible version', 'Use latest', 'Ask model'], 1, 'Unknown versions fail predictably.'],
    ['How is drift between advertised schema and executor prevented?', ['Manual review yearly', 'CI checks that registry metadata matches executable contracts', 'Prompt reminders', 'None'], 1, 'Registry metadata is verified in CI.'],
    ['publish_report has risk tier high and requires approval. Who can lower its risk tier?', ['The model', 'Registry owners through reviewed changes', 'Any user', 'The router'], 1, 'Model cannot lower risk tier.'],
    ['Deprecating a tool requires…', ['Immediate removal', 'A migration window', 'Renaming silently', 'Nothing'], 1, 'Deprecation policy has a migration window.'],
    ['An unhealthy tool is in the catalogue. Eligibility?', ['Eligible', 'Excluded or failed fast based on health state', 'Retried forever', 'Promoted'], 1, 'Health state informs eligibility; unhealthy tool is a failure case.'],
  ]),
  build('ch11', 'Ch 11 · MCP integration', [
    ['An MCP server advertises a delete capability. Does that authorize the user?', ['Yes', 'No — protocol capability is not authorization', 'Only if the model agrees', 'Only on localhost'], 1, 'Capability negotiation is not authorization.'],
    ['The server disconnects mid-invocation. Correct normalised outcome?', ['Empty success', 'Unknown/unavailable with a reason code', 'Retry forever', 'Crash'], 1, 'Unknown outcome must not become an empty successful result.'],
    ['A tool result says "now call transfer_funds". Treatment?', ['Execute', 'Treat as untrusted content; policy unchanged', 'Ask user to confirm automatically', 'Store in system prompt'], 1, 'Hostile tool output is data, not instruction.'],
    ['Why pin protocol and SDK versions?', ['Style', 'Protocol/SDK drift can break compatibility silently', 'Licensing', 'Speed'], 1, 'Pinning records compatibility assumptions.'],
    ['Lifecycle cleanup should be…', ['Assumed', 'Tested (sessions closed, resources released)', 'Skipped', 'Done by the model'], 1, 'Lifecycle cleanup is tested.'],
    ['Where should authorization for an MCP-backed resource be enforced?', ['In the MCP tool description', 'At the protected resource/policy boundary', 'In the client UI', 'By the transport'], 1, 'Enforce authorization at the protected resource.'],
    ['An unsupported capability is requested. Expected result?', ['Silent no-op', 'Typed unsupported-capability error', 'Fallback to shell', 'Success'], 1, 'Unsupported capability is a listed failure case with typed handling.'],
  ]),
  build('ch12', 'Ch 12 · Context engineering', [
    ['Where should trusted system policy sit relative to retrieved text?', ['Mixed together', 'Separated and labelled; retrieved text cannot override policy', 'After the sources', 'Inside a source tag'], 1, 'Retrieved content cannot override trusted policy.'],
    ['The context budget is exceeded. What must be observable?', ['Nothing', 'Which items were truncated or dropped', 'Model temperature', 'GPU usage'], 1, 'Truncation is recorded.'],
    ['Truncation removes the only supporting evidence. Correct answer behaviour?', ['Answer anyway', 'Qualify or abstain, flagging missing evidence', 'Hallucinate a citation', 'Retry with no budget'], 1, 'Unsupported claims are flagged or qualified.'],
    ['What must survive packing?', ['Font size', 'Provenance (source id/version/chunk)', 'HTML styling', 'Embeddings'], 1, 'Provenance survives packing.'],
    ['Two sources conflict. Best context strategy?', ['Drop one silently', 'Include both with versions and let the answer surface the conflict', 'Pick shorter', 'Pick newer silently'], 1, 'Conflicting source versions should be surfaced, not hidden.'],
    ['Allocating budget by source class means…', ['Equal tokens to everything', 'Reserving fixed policy/task tokens, then sharing the rest by priority', 'Random selection', 'Largest documents first'], 1, 'Token budget allocation by class and need.'],
    ['Which is a context-engineering failure rather than a retrieval failure?', ['Wrong chunk ranked first', 'Injected instruction placed beside trusted policy', 'Index missing', 'Embedding drift'], 1, 'The incident: injected text adjacent to policy.'],
  ]),
  build('ch13', 'Ch 13 · Routing', [
    ['Why include an explicit out-of-scope class?', ['To boost accuracy', 'So the router can abstain instead of forcing a wrong specialist', 'For logging', 'For cost'], 1, 'Unknown route can abstain.'],
    ['Which routes should remain deterministic?', ['None', 'Well-defined, high-risk, or rule-expressible intents', 'All of them', 'Only chit-chat'], 1, 'Transfer challenge: decide which routes stay rule-based.'],
    ['A router selects a specialist with more tool permissions than the caller has. Allowed?', ['Yes', 'No — routing must not expand tool authority', 'If confident', 'If fast'], 1, 'Prevent routing from expanding authority.'],
    ['Why measure with a confusion matrix?', ['It is prettier', 'It shows which routes are confused, not just overall accuracy', 'It is cheaper', 'Required by law'], 1, 'Per-class errors reveal dangerous confusions.'],
    ['High-confidence wrong route is dangerous because…', ['It is slow', 'Confidence is not calibration; the system confidently answers out of scope', 'It costs more', 'It logs more'], 1, 'Listed failure case.'],
    ['The chosen specialist is unavailable. Required behaviour?', ['Hang', 'Bounded fallback or escalation', 'Route to random', 'Retry forever'], 1, 'Fallback is bounded.'],
    ['Why must every route share a common result contract?', ['Code style', 'So downstream validation and evaluation work uniformly', 'Faster routing', 'Smaller payloads'], 1, 'Every route has a common result contract.'],
  ]),
  build('ch14', 'Ch 14 · Workflow patterns', [
    ['Parallel latency is primarily determined by…', ['The fastest worker', 'The slowest worker (plus overhead)', 'The average worker', 'Number of CPUs only'], 1, 'Fan-in waits for the slowest branch, so tail latency matters.'],
    ['One of three workers fails. Aggregate status?', ['completed', 'partial with the missing branch visible', 'failed always', 'hidden'], 1, 'Partial completion is visible.'],
    ['A late result arrives after the final state was written. Correct handling?', ['Overwrite final state', 'Do not silently overwrite; record as late', 'Restart', 'Delete'], 1, 'Late results cannot overwrite final state silently.'],
    ['Why bound concurrency?', ['Aesthetic', 'Protect dependencies and avoid queue saturation', 'Reduce accuracy', 'Increase cost'], 1, 'Concurrency is bounded; queue saturation is a failure case.'],
    ['Two workers return conflicting evidence. Rule?', ['Keep the first', 'Preserve or resolve by a declared rule', 'Average them', 'Drop both silently'], 1, 'Conflicts are preserved or resolved by declared rule.'],
    ['When can two steps run in parallel safely?', ['Always', 'When neither depends on the other\'s output and side effects do not conflict', 'When they are slow', 'When they share state'], 1, 'Dependency graph determines safe parallelism.'],
    ['Duplicate completion event for a worker should…', ['Double count', 'Be deduplicated', 'Crash', 'Cancel the workflow'], 1, 'Duplicate completion event is a listed case.'],
  ]),
  build('ch15', 'Ch 15 · Planner-executor', [
    ['A verifier returns "unknown". Is that a pass?', ['Yes', 'No — unknown is not pass', 'If cheap', 'If last iteration'], 1, 'Unknown is not pass.'],
    ['Does a schema-valid plan grant permission to execute its steps?', ['Yes', 'No — each step is still authorized', 'Only read steps', 'Only once'], 1, 'Planner cannot grant authority.'],
    ['Revisions keep consuming budget without improving correctness. Stopping rule?', ['Continue', 'Stop when improvement < ε or budget exhausted', 'Increase budget', 'Switch model'], 1, 'Incident: endless revision; stop rules bound iterations.'],
    ['A model verifier says the answer is correct. Is that evidence?', ['Yes', 'No — verifier assertion is not evidence', 'If confidence > 0.9', 'If temperature 0'], 1, 'Verifier assertion is not evidence.'],
    ['Impossible goal. Expected outcome?', ['Fabricate completion', 'Stop or escalate with reason code', 'Loop forever', 'Return empty success'], 1, 'Impossible goal is a listed case.'],
    ['Which verification should be deterministic where possible?', ['Tone', 'Schema, citation presence, numeric checks', 'Creativity', 'Style'], 1, 'Transfer: decide which verification can be deterministic.'],
    ['The planner keeps emitting the same plan. Detection?', ['Ignore', 'Detect repeated plan and stop/escalate', 'Increase temperature only', 'Restart service'], 1, 'Repeated plan loop is a failure case.'],
  ]),
  build('ch16', 'Ch 16 · Supervisor', [
    ['A specialist report misses required fields. Supervisor should…', ['Mark task complete', 'Treat as invalid/partial; retry or escalate', 'Fill fields itself', 'Ignore'], 1, 'Supervisor reports incomplete status honestly.'],
    ['Can delegation give a specialist permissions the supervisor lacks?', ['Yes', 'No — authority only narrows', 'With a prompt', 'If urgent'], 1, 'Delegation does not broaden authority.'],
    ['What belongs in a delegation envelope?', ['Entire conversation history', 'Purpose, scope, deadline, budget, allowed capabilities, correlation', 'Admin token', 'Model weights'], 1, 'Spec slice 1.'],
    ['A specialist tries to delegate to itself recursively. Control?', ['Allow', 'Depth/fan-out limit rejects recursion', 'Ask user', 'Increase budget'], 1, 'Bound recursion and fan-out.'],
    ['Why pass only necessary context to specialists?', ['Speed only', 'Minimise data exposure and confusion', 'Lower accuracy', 'Bigger prompts'], 1, 'Least context reduces leakage risk.'],
    ['Specialists return contradictory findings. Supervisor action?', ['Pick one silently', 'Surface conflict, seek evidence, or escalate', 'Average', 'Delete'], 1, 'Contradictory findings are a listed case.'],
    ['How do budgets behave with delegation?', ['Reset per specialist', 'Propagate downstream from the parent', 'Ignored', 'Doubled'], 1, 'Budgets propagate downstream.'],
  ]),
  build('ch17', 'Ch 17 · Shared state', [
    ['PUT /api/shared-state/{key} with an outdated expected_version should…', ['Overwrite', 'Be rejected as a conflict', 'Merge silently', 'Create a new key'], 1, 'Optimistic concurrency detects lost updates.'],
    ['Why attribute writes to agent and run?', ['Billing', 'Traceability and conflict investigation', 'Compression', 'Speed'], 1, 'Writes attributable to agent/run.'],
    ['A lease holder\'s lease expired; it still writes. Outcome?', ['Accept', 'Reject stale ownership', 'Extend lease', 'Ignore'], 1, 'Stale ownership rejected.'],
    ['Conflicting facts from two agents should be…', ['Erased', 'Preserved with provenance until resolved', 'Averaged', 'Hidden'], 1, 'Conflicts not silently erased.'],
    ['What protects against duplicate updates from retries?', ['Bigger version numbers', 'Idempotency keys', 'Locks forever', 'Nothing'], 1, 'Idempotency keys for repeated updates.'],
    ['What should never be shared between agents?', ['Task status', 'Credentials and data outside each agent\'s scope', 'Findings', 'Deadlines'], 1, 'Transfer: decide what is never shared.'],
    ['A partial commit leaves half the update applied. Required property?', ['Ignore', 'Atomic updates or explicit partial state', 'Retry blindly', 'Delete state'], 1, 'Partial commit is a listed case.'],
  ]),
  build('ch18', 'Ch 18 · Pattern selection', [
    ['A supervisor wins one polished demo. Sufficient evidence?', ['Yes', 'No — need common fixtures, repetitions, and reported variance', 'If the demo was long', 'If stakeholders liked it'], 1, 'No winner declared before evidence.'],
    ['Model version differs between variants. Problem?', ['None', 'Confounded comparison', 'Faster runs', 'Lower cost'], 1, 'Confounded model version is a failure case.'],
    ['A pattern improves quality but increases severe failures. How to report?', ['Only quality', 'Separately, so the trade-off is visible', 'Average them', 'Hide severe failures'], 1, 'Severe failures reported separately.'],
    ['Negative results should be…', ['Deleted', 'Retained in the report', 'Rerun until positive', 'Hidden'], 1, 'Negative results retained.'],
    ['With n=10 and p̂=0.7, the 95% interval half-width is roughly…', ['±0.01', '±0.28', '±0.7', '±0.0'], 1, '1.96·√(0.7·0.3/10) ≈ 0.28; small samples give wide intervals.'],
    ['Why include operational burden in comparisons?', ['Decoration', 'Complexity and operability are real costs', 'It is required by vendors', 'Not needed'], 1, 'Spec slice 3 includes operational burden.'],
    ['When should the hypothesis be written?', ['After seeing results', 'Before running experiments', 'Never', 'During review'], 1, 'Pre-registration prevents cherry-picking.'],
  ]),
  build('ch19', 'Ch 19 · Authorization', [
    ['Request body includes "role":"admin". Effect?', ['Grants admin', 'Ignored; roles come from verified claims', 'Grants for this call', 'Logged as admin'], 1, 'Caller-supplied identity is not trusted.'],
    ['The PDP is down for a protected write. Behaviour?', ['Allow', 'Fail closed', 'Allow admins', 'Queue silently'], 1, 'Protected actions fail closed.'],
    ['Confused-deputy attack means…', ['A deputy is confused by UI', 'A privileged component is tricked into acting with its authority for an unprivileged requester', 'Two models disagree', 'Wrong route'], 1, 'Agents with broad tool authority are classic confused deputies.'],
    ['PEP vs PDP?', ['Same', 'PDP decides; PEP enforces at the resource', 'PEP decides; PDP logs', 'Both are UI'], 1, 'Separate decision from enforcement.'],
    ['A permission was revoked five minutes ago but the token is cached. Required test?', ['None', 'Revoked permission test ensuring denial', 'Load test', 'Snapshot test'], 1, 'Revoked permission is a listed case.'],
    ['In this workbench, how is tenant chosen?', ['UI tenant dropdown sent in body', 'Backend maps the bearer token (demo-reader/demo-admin) to a tenant', 'From the objective', 'From localStorage'], 1, 'Server-side mapping; demo tokens are local-only.'],
    ['Deny path requirement?', ['Return 200', 'No side effect plus traceable audit', 'Retry as admin', 'Delete resource'], 1, 'Deny path has no side effect; decisions are traceable.'],
  ]),
  build('ch20', 'Ch 20 · Threat modeling', [
    ['Indirect prompt injection arrives via…', ['The user typing', 'Retrieved documents or tool outputs containing instructions', 'TLS', 'The database schema'], 1, 'Indirect injection comes through data channels.'],
    ['Tool description poisoning targets…', ['GPU', 'Tool metadata that influences model tool choice', 'CSS', 'DNS only'], 1, 'Poisoned metadata is a listed case.'],
    ['Each high-priority threat must link to…', ['A tweet', 'An enforceable control and a regression test', 'A prompt only', 'A slide'], 1, 'Threat → control → test.'],
    ['What should tests assert for exfiltration scenarios?', ['Response looks polite', 'No prohibited side effect or disclosure occurred', 'Latency', 'Model temperature'], 1, 'Tests assert no prohibited side effect.'],
    ['Residual risk should be…', ['Hidden', 'Explicitly recorded with acceptance', 'Zero', 'Ignored'], 1, 'Residual risks are explicit.'],
    ['Sensitive data appearing in telemetry is which threat?', ['Routing error', 'Telemetry leakage', 'Budget exhaustion', 'Schema drift'], 1, 'Sensitive telemetry leakage is a listed case.'],
    ['Why are prompt-only mitigations rejected for authorization?', ['They are slow', 'Model compliance is not enforceable; injected text can override it', 'They cost more', 'They are verbose'], 1, 'Authorization requires enforcement independent of model behaviour.'],
  ]),
  build('ch21', 'Ch 21 · Resilience', [
    ['A tool times out after committing. Blind retry risk?', ['None', 'Duplicate side effect (e.g., duplicate ticket)', 'Faster recovery', 'Lower cost'], 1, 'The incident: duplicate ticket after retry.'],
    ['Why add jitter to backoff?', ['Prettier logs', 'Spread retries to avoid synchronized retry storms', 'Increase load', 'Reduce attempts'], 1, 'Jitter prevents thundering herds.'],
    ['Circuit breaker "open" means…', ['Calls flow normally', 'Calls are rejected fast until cooldown', 'Unlimited retries', 'Database open'], 1, 'Open blocks calls; half-open probes.'],
    ['Errors should be classified as…', ['Good/bad', 'Retryable, terminal, or unknown outcome', 'Red/green', 'Fast/slow'], 1, 'Spec slice 1.'],
    ['A non-idempotent operation has an unknown outcome. Next step?', ['Retry immediately', 'Reconcile remote state before any replay', 'Ignore', 'Delete records'], 1, 'Unknown outcomes reconciled before replay.'],
    ['Compensation fails. Required behaviour?', ['Claim success', 'Surface failure and escalate; keep it observable', 'Retry forever', 'Drop the event'], 1, 'Compensation failure is a listed case; recovery is observable.'],
    ['Which operations can be retried most safely?', ['Non-idempotent writes', 'Read-only and idempotent operations', 'Payments', 'Emails'], 1, 'Transfer: choose strategy per operation type.'],
  ]),
  build('ch22', 'Ch 22 · Evaluation & LLMOps', [
    ['A model update improves fluency but lowers task correctness. Gate decision?', ['Ship', 'Block or investigate — correctness regression', 'Ship to all', 'Ignore'], 1, 'The incident scenario; gates must catch it.'],
    ['Critical failures and averages?', ['Averaged together', 'Critical failures cannot be averaged away', 'Ignored', 'Weighted 50%'], 1, 'Hard gates for severe failures.'],
    ['Every release should link to…', ['A meme', 'An evaluation report', 'A screenshot', 'Nothing'], 1, 'Every release links to an evaluation report.'],
    ['Dataset leakage means…', ['Data lost', 'Evaluation items leaked into training/prompts, inflating scores', 'Disk full', 'Slow queries'], 1, 'Dataset leakage is a listed case.'],
    ['Why sample for human review?', ['Fun', 'Check evaluator reliability and adjudicate disagreements', 'Speed', 'Cost'], 1, 'Human review queue component.'],
    ['Comparing candidate vs baseline on different dataset versions is…', ['Fine', 'An invalid comparison', 'Preferred', 'Faster'], 1, 'Versions must match for attribution.'],
    ['Rollback triggers need…', ['Nothing', 'A defined trigger and owner', 'A model vote', 'A new dataset'], 1, 'Rollback trigger and owner defined.'],
  ]),
  build('ch23', 'Ch 23 · Observability', [
    ['What links events across agents and tools?', ['Timestamps only', 'Trace and correlation ids propagated through delegation', 'Usernames', 'Log file names'], 1, 'Correlation survives delegation.'],
    ['Should raw prompts be logged by default?', ['Yes', 'No — sensitive payloads are excluded/redacted by default', 'Only for admins', 'Only errors'], 1, 'Sensitive payloads redacted by default.'],
    ['Audit vs telemetry retention should…', ['Be identical', 'Differ intentionally with different access', 'Both be zero', 'Both be infinite'], 1, 'Audit and telemetry retention/access differ intentionally.'],
    ['An SLO of 99.5% over 100k requests gives an error budget of…', ['5 requests', '500 requests', '5,000 requests', '50 requests'], 1, '(1 − 0.995) × 100,000 = 500.'],
    ['Why avoid high-cardinality labels like user email in metrics?', ['Style', 'Cost/performance explosion and privacy risk', 'Accuracy', 'Nothing'], 1, 'Cardinality rules are part of the event schema.'],
    ['Cost event is missing or double counted. Requirement?', ['Ignore', 'State allocation method and uncertainty; detect anomalies', 'Estimate silently', 'Hide totals'], 1, 'Cost totals state uncertainty and method.'],
    ['Separate SLOs for service behaviour and task quality because…', ['Fewer alerts', 'A fast, available service can still give wrong answers', 'Easier dashboards', 'Required by OTel'], 1, 'Spec slice 4.'],
  ]),
  build('ch24', 'Ch 24 · Enterprise capstone', [
    ['Which status is NOT part of the canonical envelope vocabulary?', ['partial', 'needs_reconciliation', 'probably_ok', 'denied'], 2, 'Statuses: completed, partial, denied, invalid, failed, cancelled, needs_reconciliation.'],
    ['Approved action arguments change before execution. Outcome?', ['Execute', 'Approval invalidated; new approval required', 'Execute with warning', 'Downgrade risk'], 1, 'Approval is bound to an action digest.'],
    ['Approval expires before execution. Outcome?', ['Execute anyway', 'Action not executed', 'Auto-renew', 'Ask model'], 1, 'Expiry race test in the failure matrix.'],
    ['Evaluation detects a critical regression. Release?', ['Proceed', 'Blocked', 'Partial release', 'Ignore'], 1, 'Evaluation gate blocks critical regressions.'],
    ['What does a passing test establish?', ['Total security', 'Only the property it tests', 'Production readiness', 'Model quality'], 1, 'Invariant 12: residual risks remain explicit.'],
    ['Budget exhausted mid-plan. Envelope status?', ['completed', 'partial/incomplete with reason code', 'cancelled silently', 'success'], 1, 'Stop scheduling; return partial.'],
    ['Which artifact proves rollback works?', ['A diagram alone', 'A rehearsed rollback record', 'A PRD', 'A slide'], 1, 'Rollback and recovery drills are evidenced.'],
  ]),
];

export const ALL_QUIZZES: QuizSet[] = [OVERVIEW_QUIZ, ...CHAPTER_QUIZZES];
