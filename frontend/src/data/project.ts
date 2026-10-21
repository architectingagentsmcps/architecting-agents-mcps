import { CHAPTER_SPECS, type ChapterSpec } from './chapterSpecs.generated';
import { CHAPTER_EXTRAS, type ChapterExtra } from './chapterExtras';

export type ChapterContent = ChapterSpec & ChapterExtra;

export const CHAPTERS: ChapterContent[] = CHAPTER_SPECS.map((spec) => {
  const extra = CHAPTER_EXTRAS.find((e) => e.number === spec.number);
  if (!extra) throw new Error(`Missing teaching extras for chapter ${spec.number}`);
  return { ...spec, ...extra };
});

export const PARTS: { id: number; title: string; blurb: string }[] = [
  { id: 1, title: 'Part I — Foundations', blurb: 'Agent vs workflow, runtime anatomy, tool boundary, state, architecture decisions, and testing.' },
  { id: 2, title: 'Part II — Knowledge & capabilities', blurb: 'Memory, RAG, GraphRAG, tool registry, MCP, and context engineering.' },
  { id: 3, title: 'Part III — Multi-agent patterns', blurb: 'Routing, workflows, planner-executor, supervisor, shared state, and pattern selection.' },
  { id: 4, title: 'Part IV — Security & enterprise operations', blurb: 'Authorization, threat modelling, resilience, evaluation, observability, and the capstone.' },
];

export const PROJECT_GOALS = [
  'Start with the simplest viable workflow; add agent behaviour only where model-directed choices are justified.',
  'Provide deterministic tests without live model credentials, using a local sample corpus.',
  'Expose a controlled set of tools and an MCP example with explicit contracts.',
  'Compare single-agent and multi-agent designs on common fixtures.',
  'Enforce permissions in application code, independent of model decisions.',
  'Demonstrate failure injection, evaluation gates, telemetry, and runbooks.',
];

export const NON_GOALS = [
  'Production certification or universal security claims.',
  'A universal framework abstraction.',
  'Live external services required for basic tests.',
  'Fabricated benchmark values.',
  'Authorization based on model confidence or natural-language policy claims.',
];

export const TRUST_BOUNDARIES = [
  'User request and attachments',
  'Model output and tool-call proposals',
  'Retrieved documents and memory records',
  'MCP server and tool responses',
  'Identity provider / verified claims',
  'Policy decision and enforcement components',
  'Protected resources and side-effecting operations',
  'Telemetry, audit events, and evaluation datasets',
];

export const ARCHITECTURE_LAYERS: { name: string; responsibility: string; mustNot: string; chapters: number[] }[] = [
  { name: 'Gateway / API', responsibility: 'Request validation, bearer authentication, request and trace ids.', mustNot: 'Decide resource authorization on its own.', chapters: [3, 19, 24] },
  { name: 'Identity & policy (PDP/PEP)', responsibility: 'Map verified token to principal and tenant; decide and enforce allow/deny at the operation boundary.', mustNot: 'Trust tenant or role fields from the body or model.', chapters: [19, 20] },
  { name: 'Bounded runtime', responsibility: 'State machine with step/time/cost budgets and truthful terminal status.', mustNot: 'Grant authority through a plan.', chapters: [2, 4, 15] },
  { name: 'Workflows (Temporal)', responsibility: 'Durable sequential/parallel workflows with retries and history.', mustNot: 'Blindly replay non-idempotent side effects.', chapters: [14, 21] },
  { name: 'Tools & MCP', responsibility: 'Versioned registry, schema validation, risk tiers, MCP lifecycle, approvals.', mustNot: 'Treat capability discovery as permission.', chapters: [3, 10, 11] },
  { name: 'Knowledge (RAG, graph, memory)', responsibility: 'Tenant/ACL-filtered retrieval with provenance; scoped expiring memory.', mustNot: 'Let retrieved text override policy.', chapters: [7, 8, 9, 12] },
  { name: 'Multi-agent coordination', responsibility: 'Routing, supervision, shared state with version checks.', mustNot: 'Broaden authority on delegation.', chapters: [13, 16, 17, 18] },
  { name: 'Evaluation & release gate', responsibility: 'Versioned fixtures, hard gates for critical failures, reports.', mustNot: 'Average away critical failures.', chapters: [6, 22] },
  { name: 'Telemetry & audit', responsibility: 'Correlated, redacted events; separate audit from debug data.', mustNot: 'Log raw prompts, documents, or secrets by default.', chapters: [23] },
];

export const MODEL_NOTES: { name: string; role: string; notes: string }[] = [
  { name: 'Deterministic extractive model (default mode)', role: 'Offline adapter — e.g. offline-extractive-v1; check live mode below', notes: 'Extracts and assembles text from retrieved evidence; it is not a generative LLM and needs no network. This makes failure cases reproducible without credentials (FR-03, NFR-01). Results describe application correctness, not language-model quality (NFR-09).' },
  { name: 'Hashed token embeddings (active)', role: 'Offline retrieval scoring — e.g. sha256-token-hash-64-v1', notes: 'Tokens are hashed into a small fixed-dimension vector. Deterministic and stable for tests, but NOT a pretrained semantic embedding: synonyms and paraphrases are not understood, and retrieval scores do not transfer to learned embedding models.' },
  { name: 'Azure chat deployment (optional configured mode)', role: 'Check the live inventory for mode=azure, provider and deployment', notes: 'Configured Azure mode uses a networked chat model for evidence-based answers; role services remain deterministic proposal-only. Without Azure configuration, deterministic extraction is the default. Record the actual deployment and manifest; never infer that Azure is active from this design description.' },
  { name: 'Classifier / router model', role: 'Design option for routing (CH13) — rules first', notes: 'Use only where rules cannot express intent; tune abstention thresholds on held-out labelled data.' },
  { name: 'LLM-as-judge', role: 'Design option for evaluation (CH22) — not active here', notes: 'Judges disagree and drift; track agreement and route disputes to human adjudication.' },
];

export const TOOLS_FRAMEWORKS: { name: string; category: string; use: string; caution: string }[] = [
  { name: 'Python + FastAPI', category: 'Backend', use: 'Typed HTTP API, OpenAPI schema at /openapi.json and Swagger UI at /docs.', caution: 'Request models validate shape only; authorization is separate.' },
  { name: 'Pydantic', category: 'Contracts', use: 'Tool argument schemas, envelopes, and strict extra-field rejection.', caution: 'Schema validity is not permission.' },
  { name: 'LangGraph (bounded runtime)', category: 'Agent runtime', use: 'Explicit state graph with enforced budgets and terminal states.', caution: 'Keep framework behind an adapter (CH05).' },
  { name: 'Temporal', category: 'Durable workflows', use: 'Workflow history, retries, and timers; UI at localhost:8088.', caution: 'Activities must be idempotent or reconciled.' },
  { name: 'PostgreSQL / SQLite', category: 'Storage', use: 'Documents, chunks, memory, shared state with version columns.', caution: 'Tenant scoping must be in queries.' },
  { name: 'Model Context Protocol SDK', category: 'Interop', use: 'Client/server tool exposure with capability negotiation.', caution: 'Pin protocol versions; treat results as untrusted.' },
  { name: 'OpenTelemetry Collector', category: 'Observability', use: 'Traces and structured events correlated by trace_id.', caution: 'Redact payloads; control cardinality.' },
  { name: 'pytest', category: 'Testing', use: 'Deterministic unit, contract, integration, and fault-injection tests.', caution: 'Skipped is not passed.' },
  { name: 'React + TypeScript + Vite', category: 'Frontend', use: 'This workbench: learning content plus live API console.', caution: 'UI never fabricates metrics; it renders what the API returns.' },
  { name: 'Docker Compose + nginx', category: 'Deployment', use: 'Local stack; nginx proxies /api, /docs, /openapi.json to backend:8000.', caution: 'Demo tokens are local-only fixtures, not production auth.' },
];

export const SCENARIOS: { id: string; label: string; expect: string }[] = [
  { id: 'happy', label: 'Happy path', expect: 'Expect completed with evidence references — if evidence is missing, the status should say so.' },
  { id: 'invalid', label: 'Invalid input', expect: 'Expect invalid with a validation reason code and no side effects.' },
  { id: 'timeout', label: 'Timeout', expect: 'Expect partial, failed, or needs_reconciliation — never completed.' },
  { id: 'unauthorized', label: 'Unauthorized', expect: 'Expect denied; actions should show no protected side effect.' },
  { id: 'conflict', label: 'Conflict', expect: 'Expect a version/ownership conflict surfaced, not silently overwritten.' },
  { id: 'stale', label: 'Stale data', expect: 'Expect stale evidence detected and qualified or rejected.' },
  { id: 'budget', label: 'Budget exhausted', expect: 'Expect partial with a budget reason code once max_steps is reached.' },
];
