# Enterprise Intelligence Workbench — Frontend

React 18 + TypeScript + Vite UI (lucide-react icons, plain CSS). It has two parts:

- **A static, offline-capable Knowledge Base** for all 24 chapters. The left menu lists, in order: About this Project, Concept Preview, All concepts at a glance (flip cards), Architecture, Formulas & Algorithms, Models, Code Explained, Term glossary (abbreviations collapsed), Tools & Frameworks, and Check My Understanding (7 overview questions + 7 × 24 chapter questions, with scoring, explanations, and reset).
- **A live workbench** with chapter labs, runs, documents and chunks, retrieval and context packing, graph and architecture decisions, Temporal workflows (with a link to the Temporal UI on :8088), events and traces, evaluations, memory, tools and MCP, approvals, shared state, and an API explorer. The explorer is built from `/openapi.json` at runtime and links to Swagger at `/docs`.

## Run

```bash
npm ci
npm run dev        # http://localhost:5173, proxies /api /docs /openapi.json /health /ready -> http://localhost:8000
npm run build      # tsc type-check + vite build -> dist/
```

To point the dev server at a different backend, set `VITE_BACKEND_URL`. To regenerate the chapter data from the PRDs, run `npm run extract-specs`.

## Docker

`Dockerfile` builds the app with Node 22 and serves `dist/` from nginx on port 80. `nginx.conf` proxies `/api/`, `/openapi.json`, `/docs`, `/redoc`, `/health`, and `/ready` to `backend:8000` (the Compose service name) and falls back to the SPA for other routes. `/healthz` answers locally.

## Auth

The top-bar selector sends `Authorization: Bearer demo-reader|demo-admin`. These tokens work for local demos only. The server maps each token to a tenant and role; the UI never sends a tenant.

## Data honesty

- Every live number is shown exactly as the API returns it. There are no fallback or mock metrics.
- Each API call shows an explicit loading, offline, 401/403, or 503 (dependency unavailable) state.
- Non-`completed` envelopes are labelled honestly.
- Every response can be opened in a raw JSON inspector.

## Limitations

- `GET /api/models` reports the actual model mode, provider and deployment without keys or endpoints. Default deterministic mode uses offline source-text extraction (not generative); configured Azure mode uses a networked chat deployment. Role services remain deterministic proposal-only, and embeddings remain 64-dimension hashed tokens (not pretrained semantic embeddings).
- Chapter code snippets are illustrative teaching code, not the backend source.
- The UI depends on the backend for Temporal and MCP. Only MCP-exposed tools (e.g. `add`, `word_count`) are callable through `/api/mcp/invoke`.
- The Temporal UI deep links assume the `default` namespace.
