import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const output = join(root, 'docs/screenshots');
const base = process.env.WORKBENCH_URL ?? 'http://localhost:8080';
const capturedAt = new Date().toISOString();
const entries = [];
const chapterIndexes = [];
const browserErrors = [];
const slug = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const executablePath = process.env.PLAYWRIGHT_EXECUTABLE_PATH ?? (existsSync(chrome) ? chrome : undefined);
const browser = await chromium.launch({ headless: true, executablePath });
const context = await browser.newContext({
  viewport: { width: 1600, height: 1100 },
  deviceScaleFactor: 2,
  reducedMotion: 'reduce',
});
const page = await context.newPage();
page.on('pageerror', (error) => browserErrors.push(error.message));
page.setDefaultTimeout(30_000);

async function open(route) {
  await page.goto(`${base}/${route}`, { waitUntil: 'networkidle' });
  await page.locator('#page-title').waitFor();
  await page.locator('.health-good').waitFor();
  await page.evaluate(() => document.fonts.ready);
}

async function screenshot(file, caption, target = page, metadata = {}) {
  const path = join(output, file);
  await mkdir(dirname(path), { recursive: true });
  await target.screenshot({ path, animations: 'disabled' });
  const buffer = await readFile(path);
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  if (width < 500 || height < 200) throw new Error(`Unreadable image: ${file} (${width}x${height})`);
  const entry = { file, caption, width, height, bytes: buffer.length, sha256: createHash('sha256').update(buffer).digest('hex'), ...metadata };
  entries.push(entry);
  return entry;
}

function card(title) {
  return page.locator('section.card').filter({ has: page.getByRole('heading', { name: title, exact: true }) });
}

try {
  await mkdir(output, { recursive: true });
  await open('#/chapters');
  const response = await context.request.get(`${base}/api/chapters`, {
    headers: { Authorization: 'Bearer demo-reader' },
  });
  if (!response.ok()) throw new Error(`Chapter metadata: HTTP ${response.status()}`);
  const chapters = await response.json();
  if (!Array.isArray(chapters) || chapters.length !== 24) throw new Error('Expected exactly 24 chapters');
  const overviewResponse = await context.request.get(`${base}/api/overview`, {
    headers: { Authorization: 'Bearer demo-reader' },
  });
  if (!overviewResponse.ok()) throw new Error('Cannot verify model mode');
  const overview = await overviewResponse.json();
  if (overview.version_manifest.model_mode !== 'deterministic') {
    throw new Error('Book capture requires MODEL_MODE=deterministic to keep fixtures reproducible');
  }

  for (const chapter of chapters) {
    const prefix = `chapters/ch${String(chapter.id).padStart(2, '0')}-${slug(chapter.title)}`;
    const before = entries.length;
    await open(`#/chapters/${chapter.id}`);
    await page.getByRole('button', { name: 'Run lab', exact: true }).waitFor({ state: 'visible' });
    await page.evaluate(() => window.scrollTo(0, 0));
    await screenshot(`${prefix}/01-overview.png`,
      `Chapter ${chapter.id}: ${chapter.title}. The incident and mental model introduce ${chapter.concept.toLowerCase()}.`,
      page, { chapter: chapter.id, kind: 'overview' });
    await screenshot(`${prefix}/02-implementation.png`,
      `Components, implementation slices, formula, and practical example. Algorithm: ${chapter.algorithm}. Invariant: ${chapter.invariant}.`,
      card('3 · The implementation — components and slices'), { chapter: chapter.id, kind: 'implementation' });
    await screenshot(`${prefix}/07-learning-contract.png`,
      'Chapter learning outcomes, simpler baseline, architectural trade-offs, implementation disclosure, practical milestone, acceptance criteria, and transfer exercise.',
      card('Learning contract & architectural decision'), { chapter: chapter.id, kind: 'learning-contract' });

    const lab = card('Run the lab (POST /api/labs/{chapter_id}/run)');
    for (const scenario of ['happy', 'budget']) {
      await page.getByLabel('Scenario', { exact: true }).selectOption(scenario);
      const completed = page.waitForResponse((r) =>
        r.url().endsWith(`/api/labs/${chapter.id}/run`) && r.request().method() === 'POST');
      await page.getByRole('button', { name: 'Run lab', exact: true }).click();
      const result = await completed;
      if (!result.ok()) throw new Error(`Chapter ${chapter.id}/${scenario}: HTTP ${result.status()}`);
      const envelope = await result.json();
      await page.getByRole('button', { name: 'Run lab', exact: true }).waitFor({ state: 'visible' });
      await lab.getByText(envelope.reason_code ?? envelope.status, { exact: true }).first().waitFor();
      if (scenario === 'happy' && envelope.status !== 'completed') {
        throw new Error(`Chapter ${chapter.id}: happy path returned ${envelope.status}/${envelope.reason_code}`);
      }
      if (scenario === 'budget' && (!['partial', 'failed'].includes(envelope.status) || envelope.reason_code !== 'BUDGET_EXHAUSTED')) {
        throw new Error(`Chapter ${chapter.id}: expected explicit budget exhaustion`);
      }
      const name = scenario === 'happy' ? '03-happy-path' : '04-budget-boundary';
      await writeFile(join(output, prefix, `${name}.json`), JSON.stringify(envelope, null, 2) + '\n');
      await screenshot(`${prefix}/${name}.png`,
        `${scenario === 'happy' ? 'Real successful lab execution' : 'Deliberately exhausted execution budget'}: ${envelope.status}${envelope.reason_code ? ` / ${envelope.reason_code}` : ''}. Inspect the result, evidence, actions, trace, and version manifest; this is an actual HTTP response, not a mock.`,
        lab, { chapter: chapter.id, kind: scenario, status: envelope.status, reason_code: envelope.reason_code, trace_id: envelope.trace_id });
    }

    await open(`#/kb/check/ch${String(chapter.id).padStart(2, '0')}`);
    const questions = await page.locator('.quiz-item').count();
    if (questions < 7) throw new Error(`Chapter ${chapter.id}: only ${questions} quiz questions`);
    await screenshot(`${prefix}/05-understanding.png`,
      `Chapter-specific understanding check: ${questions} questions test the concept, contract, failure boundary, and transfer. Select answers, then Check answers to reveal explanations.`,
      page, { chapter: chapter.id, kind: 'understanding', questions });
    await page.locator('.quiz-item').first().getByRole('radio').first().check();
    await page.getByRole('button', { name: 'Check answers', exact: true }).click();
    await page.locator('.quiz-item').first().locator('.quiz-explain').waitFor();
    await screenshot(`${prefix}/06-answer-explanation.png`,
      'Example first-question feedback after selecting the first option and submitting. The interface explains why the answer is correct or incorrect; the remaining questions were deliberately left unanswered for this illustration.',
      page.locator('.quiz-item').first(), { chapter: chapter.id, kind: 'answer-explanation' });
    const images = entries.slice(before);
    await writeFile(join(output, prefix, 'index.md'),
      `# Chapter ${chapter.id}: ${chapter.title}\n\n${chapter.summary}\n\nCaptured from the running Docker Compose application at ${capturedAt}. Default deterministic mode; synthetic lab fixtures.\n\n` +
      images.map((e) => `## ${e.kind}\n\n${e.caption}\n\n![${e.kind}](${e.file.split('/').at(-1)})\n\n`).join(''));
    chapterIndexes.push({ chapter: chapter.id, title: chapter.title, path: `${prefix}/index.md`, images: images.length });
    console.log(`Chapter ${chapter.id}: ${images.length} verified screenshots`);
  }

  const shared = [
    ['#/', 'dashboard', 'Live service summary and chapter learning paths.'],
    ['#/kb/about', 'about', 'Project purpose, learning sequence, and trust boundaries.'],
    ['#/kb/concept-preview', 'concept-preview', 'Illustrated enterprise question-to-evidence walkthrough.'],
    ['#/kb/concepts', 'concept-flashcards', 'Interactive concept flashcards with chapter links.'],
    ['#/kb/architecture', 'architecture', 'System components, responsibilities, and trust boundaries.'],
    ['#/kb/formulas', 'formulas', 'Chapter formulas and algorithm explanations.'],
    ['#/kb/models', 'models', 'Current model mode and safe deployment metadata from the backend.'],
    ['#/kb/code', 'code-explained', 'One module/container per agent and MCP server, with code walkthroughs.'],
    ['#/kb/glossary', 'glossary', 'Searchable terms; abbreviations are collapsed by default.'],
    ['#/kb/tools', 'frameworks', 'Technologies used and their integration boundaries.'],
    ['#/workbench/documents', 'ingested-documents', 'Ingested synthetic documents, versions, ACLs, and source inspection.'],
    ['#/workbench/retrieval', 'retrieval', 'Evidence-based retrieval with provenance and scoped context.'],
    ['#/workbench/graph', 'graph', 'Knowledge relationships and architecture decision records.'],
    ['#/workbench/runs', 'runs', 'Persisted real lab runs and bounded terminal outcomes.'],
    ['#/workbench/workflows', 'temporal-workflows', 'Durable workflow controls and links to Temporal history.'],
    ['#/workbench/events', 'events-traces', 'Correlated, redacted events from real lab executions.'],
    ['#/workbench/evaluations', 'evaluations', 'Versioned evaluation cases and release-gate controls.'],
    ['#/workbench/memory', 'memory', 'Scoped memory with expiry and deletion controls.'],
    ['#/workbench/tools', 'tools-mcp', 'Tool registry and real MCP discovery/invocation controls.'],
    ['#/workbench/approvals', 'approvals', 'Human review of bound side-effect proposals.'],
    ['#/workbench/shared-state', 'shared-state', 'Versioned shared state with compare-and-swap controls.'],
    ['#/workbench/api', 'api-explorer', 'Live OpenAPI catalog and authenticated request builder.'],
  ];
  for (const [route, name, caption] of shared) {
    await open(route);
    await screenshot(`shared/${name}.png`, caption, page, { kind: 'shared', route });
  }
  const documentsResponse = await context.request.get(`${base}/api/documents`, {
    headers: { Authorization: 'Bearer demo-reader' },
  });
  if (!documentsResponse.ok()) throw new Error('Cannot inspect ingested source');
  const documents = await documentsResponse.json();
  if (!Array.isArray(documents) || !documents.length) throw new Error('No source available for chunk screenshot');
  const source = documents.find((d) => d.source_id === 'sample-expense-policy-v1');
  if (!source) throw new Error('Book capture requires the seeded synthetic sample expense policy source');
  await open(`#/workbench/documents/${encodeURIComponent(source.id)}`);
  await card(`Document ${source.id}`).locator('.chunk').first().waitFor();
  await screenshot('shared/ingested-source-chunks.png',
    'Persisted source inspection: document version, ACL, digest, original chunk text, and exact character offsets checked against the source.',
    card(`Document ${source.id}`), { kind: 'document-detail', document_id: source.id });

  await open('#/kb/models');
  await screenshot('shared/active-model-metadata.png',
    'Safe live configuration reports the active mode, provider, deployment, and deterministic proposal-only agent roles; no endpoint or credential is exposed.',
    card('Active runtime configuration'), { kind: 'model-metadata' });

  await open('#/workbench/retrieval');
  await page.getByLabel('Query', { exact: true }).fill('expense policy');
  const retrieval = page.waitForResponse((r) => r.url().endsWith('/api/retrieve') && r.request().method() === 'POST');
  await page.getByRole('button', { name: 'Retrieve', exact: true }).click();
  const retrievalResponse = await retrieval;
  if (!retrievalResponse.ok()) throw new Error('Retrieval capture failed');
  const answer = await retrievalResponse.json();
  if (answer.status !== 'completed' || !answer.citations?.length) throw new Error('Expected grounded retrieval with citations');
  await card('Answer').getByText('completed', { exact: true }).waitFor();
  await screenshot('shared/retrieval-citations.png',
    'Real retrieval answer with permitted source citations, exact quoted spans, candidate scores, and honest terminal status.',
    card('Answer'), { kind: 'retrieval-result' });

  await open('#/workbench/tools');
  const mcp = page.waitForResponse((r) => r.url().endsWith('/api/mcp/invoke') && r.request().method() === 'POST');
  await page.getByRole('button', { name: 'Call via MCP', exact: true }).click();
  const mcpResponse = await mcp;
  if (!mcpResponse.ok() || (await mcpResponse.json()).status !== 'completed') throw new Error('MCP execution did not complete');
  await card('MCP invoke (POST /api/mcp/invoke)').getByText('completed', { exact: true }).first().waitFor();
  await screenshot('shared/mcp-live-result.png',
    'Actual authenticated MCP SSE invocation returns the addition result from the separate safe-tools server container.',
    card('MCP invoke (POST /api/mcp/invoke)'), { kind: 'mcp-result' });

  await open('#/workbench/workflows');
  await page.getByLabel('Objective', { exact: true }).fill('expense policy');
  const started = page.waitForResponse((r) => r.url().endsWith('/api/workflows') && r.request().method() === 'POST');
  await page.getByRole('button', { name: 'Start workflow', exact: true }).click();
  const startResponse = await started;
  if (!startResponse.ok()) throw new Error('Temporal workflow start failed');
  let workflow = await startResponse.json();
  const workflowId = workflow.id;
  if (!workflowId) throw new Error('Workflow response omitted its persisted id');
  for (let attempt = 0; attempt < 60 && workflow.status !== 'completed'; attempt++) {
    const result = await context.request.get(`${base}/api/workflows/${encodeURIComponent(workflowId)}`, {
      headers: { Authorization: 'Bearer demo-reader' },
    });
    if (!result.ok()) throw new Error(`Workflow inspection failed: HTTP ${result.status()}`);
    workflow = await result.json();
    if (['failed', 'cancelled', 'terminated'].includes(workflow.status)) {
      throw new Error(`Temporal workflow ended as ${workflow.status}`);
    }
    if (workflow.status !== 'completed') await page.waitForTimeout(500);
  }
  if (workflow.status !== 'completed') throw new Error('Workflow did not complete within the capture deadline');
  await writeFile(join(output, 'shared/temporal-workflow-result.json'), JSON.stringify(workflow, null, 2) + '\n');
  await open(`#/workbench/workflows/${encodeURIComponent(workflowId)}`);
  await card(`Workflow ${workflowId}`).getByText('completed', { exact: true }).waitFor();
  await screenshot('shared/temporal-completed-result.png',
    'A workflow started through the real UI completed on the Temporal worker. The persisted detail reports actual status, task queue, bounded result, and a link to durable history.',
    card(`Workflow ${workflowId}`), { kind: 'workflow-result', workflow_id: workflow.workflow_id });
  const temporal = new URL(base);
  temporal.port = process.env.TEMPORAL_UI_PORT ?? '8088';
  temporal.pathname = `/namespaces/default/workflows/${encodeURIComponent(workflow.workflow_id)}`;
  await page.goto(temporal.href, { waitUntil: 'networkidle' });
  await page.getByText('Completed', { exact: true }).first().waitFor();
  await screenshot('shared/temporal-ui-history.png',
    'Actual Temporal Web UI history for a completed workbench workflow, including durable events; not a simulated workbench diagram.',
    page, { kind: 'temporal-ui', workflow_id: workflow.workflow_id });

  await open('#/workbench/api');

  const popup = page.waitForEvent('popup');
  await page.locator('a.nav-link[href="/docs"]').click();
  const swagger = await popup;
  await swagger.waitForLoadState('networkidle');
  await swagger.locator('.swagger-ui .info .title').waitFor();
  await swagger.goto(`${base}/docs/`, { waitUntil: 'networkidle' });
  if (new URL(swagger.url()).port !== new URL(base).port) throw new Error('Swagger navigation lost the host port');
  await swagger.locator('.swagger-ui .info .title').waitFor();
  if (await swagger.locator('.swagger-ui .opblock').count() < 20) throw new Error('Swagger operations did not render');
  await screenshot('shared/swagger-ui.png', 'Real Swagger UI rendered through the same-origin nginx proxy, including the live API operations.', swagger, { kind: 'swagger', url: swagger.url() });
  await swagger.close();

  const raw = execFileSync('docker', ['compose', 'ps', '--format', 'json'], { cwd: root, encoding: 'utf8' }).trim();
  const services = (raw.startsWith('[') ? JSON.parse(raw) : raw.split('\n').map((s) => JSON.parse(s)))
    .map((s) => ({ service: s.Service, state: s.State, health: s.Health || 'not configured', image: s.Image, ports: s.Ports }))
    .sort((a, b) => a.service.localeCompare(b.service));
  if (services.length !== 15 || services.some((s) => s.state !== 'running' || ['unhealthy', 'starting'].includes(s.health))) {
    throw new Error('Expected all 15 Compose services running, with configured healthchecks healthy');
  }
  await mkdir(join(output, 'deployment'), { recursive: true });
  await writeFile(join(output, 'deployment/docker-compose-status.json'), JSON.stringify({ captured_at: new Date().toISOString(), command: 'docker compose ps --format json', services }, null, 2) + '\n');
  await page.setContent(`<!doctype html><html lang="en"><meta charset="utf-8"><title>Actual Docker Compose status</title>
    <style>body{background:#101b2f;color:#e6eefc;font:20px system-ui;margin:48px}h1{font-size:34px}p{color:#acbed8}table{border-collapse:collapse;width:100%;font:17px ui-monospace,monospace}td,th{text-align:left;padding:14px 12px;border-bottom:1px solid #31415c}th{color:#a7c8ff}td:nth-child(2){color:#8eebc6}.note{font-size:17px}</style>
    <h1>Docker Compose | live status snapshot</h1>
    <p>enterprise-intelligence-workbench · ${escape(new Date().toISOString())}</p>
    <p><code>$ docker compose ps --format json</code> · ${services.length} running containers</p>
    <table><thead><tr><th>Service</th><th>State</th><th>Healthcheck</th><th>Image</th></tr></thead><tbody>
    ${services.map((s) => `<tr><td>${escape(s.service)}</td><td>${escape(s.state)}</td><td>${escape(s.health)}</td><td>${escape(s.image)}</td></tr>`).join('')}
    </tbody></table><p class="note">Browser-rendered real CLI output, not Docker Desktop. "Not configured" means the service has no healthcheck; it is not a health claim. No environment variables or secrets are shown.</p></html>`);
  await screenshot('deployment/docker-compose-running.png',
    'Actual docker compose ps output: all seven agents, safe-tools MCP, PostgreSQL, API, React/nginx, Temporal server/UI/worker, and OTel collector running. Browser-rendered CLI snapshot, not a Docker Desktop screenshot.',
    page, { kind: 'deployment', source: 'docker compose ps --format json', services: services.length });

  if (browserErrors.length) throw new Error(`Browser errors: ${browserErrors.join('; ')}`);
  await writeFile(join(output, 'manifest.json'), JSON.stringify({
    captured_at: capturedAt, base_url: base, model_mode: 'deterministic',
    viewport: { width: 1600, height: 1100 }, scale: 2, images: entries,
  }, null, 2) + '\n');
  await writeFile(join(output, 'index.md'),
    `# Book screenshot atlas\n\nCaptured: ${capturedAt}\n\n${entries.length} actual screenshots from the running application. PNGs use a 1600 x 1100 CSS-pixel viewport and 2x pixel density (3200 pixels wide for full viewport captures). Component captures crop to the full readable card. All files and folders are lowercase.\n\n` +
    `## Reproduce\n\nStart the stack with \`docker compose up --build -d\`. In \`frontend\`, run \`npm ci\`, then \`npm run screenshots:book\`. Uses installed Chrome on macOS; elsewhere run \`npx playwright install chromium\` first or set \`PLAYWRIGHT_EXECUTABLE_PATH\`. Optional \`WORKBENCH_URL\` changes the origin; \`TEMPORAL_UI_PORT\` overrides 8088. Requires the public local demo-reader token, the seeded synthetic expense policy, and Docker CLI. Use synthetic data only. The script runs two labs per chapter and starts a real Temporal workflow, persisting new runs/events/history. It aborts on missing chapters/questions, wrong lab outcomes, broken Swagger, browser errors, or unhealthy containers.\n\n` +
    `## Editorial notes\n\nThese are captured deterministic executions, not live Azure experiments. Each lab figure has a sibling JSON envelope for traceability. Shared screens illustrate controls; chapter figures demonstrate real successful and budget-limited execution. Do not interpret empty list screens as completed workflows. Docker status is a browser-rendered capture of real CLI output, not Docker Desktop. The files retain their native resolution; crop for print rather than shrinking dense interfaces to an unreadable full-page image. Repeated captures overwrite matching filenames, not unrelated assets.\n\n` +
    `## Chapters\n\n| Chapter | Topic and illustrated functionality | Figures |\n|---|---|---|\n` +
    chapterIndexes.map((c) => `| ${c.chapter} | [${c.title}](${c.path}) | ${c.images} |\n`).join('') +
    `\n## Shared surfaces and deployment\n\n` +
    entries.filter((e) => !e.chapter).map((e) => `- [${e.file}](${e.file}): ${e.caption}\n`).join('') +
    `\n[Machine-readable image manifest](manifest.json) · [Actual Docker status evidence](deployment/docker-compose-status.json)\n`);
  console.log(`Saved ${entries.length} screenshots to ${relative(root, output)}; all assertions passed.`);
} finally {
  await browser.close();
}
