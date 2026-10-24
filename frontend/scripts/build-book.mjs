import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chapterFigures, FIGURE_KINDS, renderFigure, updateWritingGuide } from './book-figures.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const check = process.argv.includes('--check');
const withWritingGuides = process.argv.includes('--with-writing-guides');
const json = async (path) => JSON.parse(await readFile(join(root, path), 'utf8'));
const guides = await json('frontend/src/data/bookGuide.json');
const release = await json('frontend/src/data/bookRelease.json');
const specSource = await readFile(join(root, 'frontend/src/data/chapterSpecs.generated.ts'), 'utf8');
const specMatch = specSource.match(/export const CHAPTER_SPECS: ChapterSpec\[\] = (\[[\s\S]*\]);/);
assert.ok(specMatch, 'Unrecognized generated chapter format; rerun extract-specs and inspect its output');
const specs = JSON.parse(specMatch[1]);
assert.equal(specs.length, 24);
assert.deepEqual(guides.map((g) => g.number), Array.from({ length: 24 }, (_, i) => i + 1));
assert.equal(new Set(guides.map((g) => g.exercise)).size, 24);
assert.equal(release.dataset, (await json('backend/app/experiment_cases.json')).version);
const generated = new Map();
const checksums = new Map();
const operations = await json('docs/evidence/priority-operations.json');
assert.equal(operations.schema_version, 1);
assert.equal(operations.status, 'passed', 'Operational rehearsal failed; inspect its report before publishing');
assert.equal(operations.cleanup.passed, true);
assert.ok(operations.checks.length >= 20 && operations.checks.every((c) => c.passed === true));
assert.deepEqual(operations.source, operations.restored, 'Restored database fingerprint differs');
assert.match(operations.source.sha256, /^[a-f0-9]{64}$/);
assert.ok(Object.keys(operations.source_hashes).length >= 10, 'Missing operational source fingerprints');
for (const [file, sha256] of Object.entries(operations.source_hashes)) {
  assert.ok(!file.includes('..') && !file.includes('\\') && (
    (file.startsWith('backend/app/') && file.endsWith('.py')) ||
    ['backend/Dockerfile', 'backend/requirements.txt', 'backend/requirements.lock', 'compose.learning.yaml',
      'deployment/init.sql', 'scripts/recovery_drill.py', 'scripts/load_probe.py'].includes(file)
  ), 'Unexpected operational source path');
  const actual = createHash('sha256').update(await readFile(join(root, file))).digest('hex');
  assert.equal(sha256, actual, `${file} changed after the operational rehearsal; rerun python3 scripts/recovery_drill.py`);
  checksums.set(file, actual);
}
const load = operations.load;
assert.equal(load.run_id, operations.run_id);
assert.equal(load.model_mode, 'deterministic');
assert.equal(load.contracts_passed, true);
assert.equal(load.successful_requests, load.request_count);
assert.equal(load.latency_ms.samples, load.request_count);
assert.deepEqual(load.errors, {});
assert.ok(Number.isInteger(load.request_count) && load.request_count >= 1 && load.request_count <= 200);
assert.ok(Number.isInteger(load.concurrency) && load.concurrency >= 1 && load.concurrency <= Math.min(8, load.request_count));
assert.ok(Number.isInteger(load.observed_peak_concurrency) && load.observed_peak_concurrency >= 1 && load.observed_peak_concurrency <= load.concurrency);
assert.ok(['passed', 'not-evaluated'].includes(load.latency_gate.status));
assert.ok(load.latency_ms.p50 <= load.latency_ms.p95 && load.latency_ms.p95 <= load.latency_ms.max);
if (load.latency_gate.status === 'passed') {
  assert.ok(Number.isFinite(load.latency_gate.max_p95_ms) && load.latency_gate.max_p95_ms > 0);
  assert.ok(load.latency_ms.p95 <= load.latency_gate.max_p95_ms, 'Recorded p95 exceeds the supplied threshold');
} else {
  assert.equal(load.latency_gate.max_p95_ms, null);
}
for (const value of [load.latency_ms.p50, load.latency_ms.p95, load.latency_ms.max,
  load.duration_seconds, operations.timings_seconds.logical_dump, operations.timings_seconds.logical_restore]) {
  assert.ok(Number.isFinite(value) && value > 0, 'Invalid operational measurement');
}
const operationalSummary = JSON.stringify({
  recorded_at: new Date(operations.recorded_at).toISOString(), run_id: operations.run_id,
  status: operations.status, checks_passed: operations.checks.length,
  record_count: operations.source.record_count, chunk_count: operations.source.chunk_count,
  fingerprint: operations.source.sha256, cleanup_passed: operations.cleanup.passed,
  dump_seconds: operations.timings_seconds.logical_dump, restore_seconds: operations.timings_seconds.logical_restore,
  load: {
    requests: load.request_count, successes: load.successful_requests, concurrency: load.concurrency,
    p50_ms: load.latency_ms.p50, p95_ms: load.latency_ms.p95, max_ms: load.latency_ms.max,
    duration_seconds: load.duration_seconds, latency_threshold_ms: load.latency_gate.max_p95_ms,
    latency_gate: load.latency_gate.status,
  },
}, null, 2) + '\n';
generated.set('docs/book/operational-summary.json', operationalSummary);
checksums.set('docs/book/operational-summary.json', createHash('sha256').update(operationalSummary).digest('hex'));
const traceRows = [];
const figureRows = [];
const figures = await json('docs/screenshots/manifest.json');
for (const guide of guides) {
  const c = specs.find((s) => s.number === guide.number);
  for (const field of ['baseline', 'decision', 'tradeoff', 'revisit', 'implemented', 'limits', 'exercise', 'objective']) {
    assert.equal(typeof guide[field], 'string', `Chapter ${c.number}: ${field}`);
    assert.ok(guide[field].trim().length >= (field === 'objective' ? 1 : 6), `Chapter ${c.number}: empty ${field}`);
  }
  assert.ok(guide.acceptance.length >= 2);
  for (const file of [...guide.files, guide.test]) {
    const bytes = await readFile(join(root, file));
    checksums.set(file, createHash('sha256').update(bytes).digest('hex'));
  }
  const images = await chapterFigures(root, figures, c.number);
  const filename = `ch${String(c.number).padStart(2, '0')}-${c.slug}.md`;
  const document = join(root, 'docs/book', filename);
  const figure = (kind) => renderFigure(root, document, c, guide, images, kind);
  const links = (files) => files.map((f) => `[${f}](../../${f})`).join(', ');
  const selected = ['implementation', 'happy', 'budget'].map((kind) => images[kind]);
  const guideText = `# Chapter ${c.number}: ${c.title}\n\nCompanion ${release.version}. Local uncommitted publication-fixes candidate; not an assertion of production readiness. Retained screenshot counters describe the baseline, not the corrected failed-run phase ledger. See [current answer-policy scope](../../README.md#model-mode-deterministic-or-azure-openai).\n\n` +
    `Figures captured ${figures.captured_at} from the deterministic companion with synthetic data. [Chapter screenshot atlas](../screenshots/${dirname(images.overview.file)}/index.md). Stable figure IDs are not final print numbering.\n\n` +
    `## Prerequisites and learning outcomes\n\nPrerequisites: ${c.dependencies}.\n\n- ${c.outcome}\n- ${c.objective}\n- Demonstrate the milestone and explain the trade-off against the simpler baseline.\n\n` +
    `## Incident and mental model\n\n${c.incident}\n\nPredict the failed assumption before running the lab. Draw the components: ${c.components.join(' -> ')}.\n\n` +
    figure('overview') +
    `## Architectural decision: why not the simpler solution?\n\n| Decision field | Chapter-specific reasoning |\n|---|---|\n| Simpler baseline | ${guide.baseline} |\n| Increment justified when | ${guide.decision} |\n| Cost / trade-off | ${guide.tradeoff} |\n| Revisit trigger | ${guide.revisit} |\n\n` +
    figure('learning-contract') +
    `## Implementation disclosure\n\n**Runs today:** ${guide.implemented}\n\n**Not established:** ${guide.limits}\n\nDefault chat extraction, hashed embeddings, and role proposals are deterministic. Azure chat is optional. Code Explained snippets are illustrative sketches; use the implementation links below for literal code. A diagram may show a design option rather than an active dependency.\n\n` +
    figure('implementation') +
    `## Runnable milestone\n\n${guide.exercise}\n\nStart the full stack using the [quickstart](quickstart.md), then open [chapter ${c.number}](http://localhost:8080/#/chapters/${c.number}). The UI defaults to the synthetic objective \`${guide.objective}\`.\n\n` +
    `\`\`\`bash\ncurl --fail-with-body http://localhost:8080/api/labs/${c.number}/run \\\n  -H 'Authorization: Bearer demo-reader' \\\n  -H 'Content-Type: application/json' \\\n  -d '${JSON.stringify({ objective: guide.objective, scenario: 'happy', max_steps: 8 })}'\n\`\`\`\n\n` +
    `Expected contract: HTTP 200 containing a terminal envelope, not merely an HTTP acknowledgement. For this synthetic happy objective in deterministic mode, expect \`status=completed\`; validate the actual result and evidence rather than copying a sample trace id.\n\n` +
    figure('happy') +
    `## Failure experiment and proof\n\nRepeat with \`scenario=budget\`. The runtime forces a one-step budget and must return \`status=failed\` and \`reason_code=BUDGET_EXHAUSTED\`. Capture the exact envelope and compare it with the happy run. Other scenarios are handler-dependent; do not assume every named scenario alters every chapter.\n\n${guide.acceptance.map((a) => `- ${a}\n`).join('')}\n` +
    figure('budget') +
    `Required PRD proof: ${c.proof}\n\n## Transfer and exit checklist\n\n${c.transfer}\n\n- [ ] I can explain the simpler alternative.\n- [ ] I retained successful and failure evidence, with mode, trace, and version.\n- [ ] I completed the practical milestone and can explain each acceptance criterion.\n- [ ] I distinguished implemented behavior from illustrative architecture.\n- [ ] I completed at least seven chapter questions and reviewed the explanations.\n\n` +
    `## Check your understanding and review the explanation\n\n` + figure('understanding') + figure('answer-explanation') +
    `## Code, tests, and figure shortlist\n\nImplementation: ${links(guide.files)}.\n\nRegression surface: ${links([guide.test])}. Test presence is traceability, not proof that the current checkout passed. Run tests as described in the [quickstart](quickstart.md).\n\n` +
    selected.map((f) => `- [${f.kind}](../screenshots/${f.file}): ${f.caption}\n`).join('') +
    `\nEditorial selection is pending. Add numbered callouts and verify legibility at the final print size. Preserve a text explanation of what the figure proves. See the [figure policy](editorial.md).\n`;
  generated.set(`docs/book/${filename}`, guideText);
  if (withWritingGuides) {
    const writingFile = resolve(root, '../../chapter-guides', `CH${String(c.number).padStart(2, '0')}-${c.slug}-writing-guide.md`);
    const original = await readFile(writingFile, 'utf8');
    const section = `## Companion application screenshots\n\n` +
      `Captured ${figures.captured_at}; deterministic mode with synthetic fixtures. These seven chapter-specific figures support the writing guide; they do not replace its required diagrams or prove all PRD requirements. Stable figure IDs below are not final print numbering.\n\n` +
      `[Companion chapter](../prds/repositories/docs/book/${filename}) | [Chapter screenshot atlas](../prds/repositories/docs/screenshots/${dirname(images.overview.file)}/index.md)\n\n` +
      FIGURE_KINDS.map((kind) => `### ${images[kind].kind}: ${c.title}\n\n` +
        renderFigure(root, writingFile, c, guide, images, kind)).join('') +
      `### Editorial boundary\n\nUse overview/contract figures for orientation, implementation for the walkthrough, successful/failure results for proof, and questions/feedback for transfer. Retain prose and editable diagrams. Review crops, callouts, accessibility, and legibility at final print size before publication.\n`;
    generated.set(relative(root, writingFile), updateWritingGuide(original, section));
  }
  traceRows.push(`| ${c.number} | [${c.title}](${filename}) | ${links(guide.files)} | ${links([guide.test])} | ${selected.map((f) => `[${f.kind}](../screenshots/${f.file})`).join(', ')} |`);
  for (const figure of selected) {
    const number = `ch${String(c.number).padStart(2, '0')}-${figure.kind}`;
    figureRows.push(`| ${number} | [PNG](../screenshots/${figure.file}) | ${figure.caption.replaceAll('|', '/')} | crop / callouts / print-size review pending |`);
  }
}
for (const file of [
  'frontend/src/data/bookGuide.json', 'frontend/src/data/bookRelease.json',
  'frontend/src/data/chapterSpecs.generated.ts', 'frontend/src/components/ChapterLearning.tsx',
  'frontend/src/views/ChapterPage.tsx', 'frontend/src/App.tsx',
  'frontend/scripts/build-book.mjs', 'frontend/scripts/capture-book.mjs',
  'frontend/package.json', 'frontend/package-lock.json',
  'backend/app/experiment_cases.json', 'backend/app/experiments.py',
  'backend/tests/test_experiments.py', 'backend/requirements.lock',
  'compose.yaml', 'compose.learning.yaml', 'scripts/doctor.py', 'scripts/test_doctor.py',
  'backend/tests/test_recovery_probe.py', 'scripts/test_recovery_drill.py', 'scripts/test_load_probe.py',
  'docs/evidence/priority-operations.json', 'docs/book/operations.md', 'docs/book/editorial.md',
  'docs/screenshots/manifest.json',
  'frontend/scripts/build-book.test.mjs',
  'frontend/scripts/book-figures.mjs', 'frontend/scripts/book-figures.test.mjs',
]) {
  checksums.set(file, createHash('sha256').update(await readFile(join(root, file))).digest('hex'));
}
generated.set('docs/book/traceability.md',
  `# Chapter / code / test / figure traceability\n\nCompanion ${release.version}. Generated from authored learning contracts, PRD-derived metadata, and the captured figure manifest. This inventory is not a current test-run certificate.\n\n| Chapter | Learning contract | Implementation | Regression surface | Candidate figures |\n|---|---|---|---|---|\n${traceRows.join('\n')}\n`);
generated.set('docs/book/figures.md',
  `# Editorial figure shortlist\n\nCompanion ${release.version}. Three candidates per chapter, not a mandate to print all ${figureRows.length} figures. Stable identifiers below are editorial labels, not final book numbering. Human review remains pending.\n\n| Candidate ID | Asset | What the figure explains / text alternative | Editorial state |\n|---|---|---|---|\n${figureRows.join('\n')}\n`);
generated.set('docs/book/release-manifest.json', JSON.stringify({
  companion_version: release.version, status: release.status, source_control: 'No Git revision is available in this workspace; verify source hashes',
  dataset: release.dataset, files: [...checksums].sort(([a], [b]) => a.localeCompare(b)).map(([file, sha256]) => ({ file, sha256 })),
}, null, 2) + '\n');
generated.set('docs/book/index.md',
  `# Book readiness package\n\nCompanion **${release.version}** — ${release.status}.\n\n` +
  `- [Quickstart and clean-machine handoff](quickstart.md)\n- [Chapter/code/test/figure matrix](traceability.md)\n- [Editorial figure shortlist](figures.md)\n- [Editorial and accessibility policy](editorial.md)\n- [Model experiment protocol](experiments.md)\n- [Production-readiness and recovery drills](operations.md)\n- [Versioned source manifest](release-manifest.json)\n\n` +
  `## Chapter learning contracts\n\n${specs.map((c) => `- [Chapter ${c.number}: ${c.title}](ch${String(c.number).padStart(2, '0')}-${c.slug}.md)`).join('\n')}\n\n` +
  `## Publication gates\n\n${release.gates.map((g) => `- **${g.name}** — ${g.status}: ${g.evidence}.`).join('\n')}\n`);
for (const [file, content] of generated) {
  if (check) {
    assert.equal(await readFile(join(root, file), 'utf8'), content, `${file} is stale; run npm run book:build`);
  } else {
    await mkdir(dirname(join(root, file)), { recursive: true });
    await writeFile(join(root, file), content);
  }
}
console.log(`${check ? 'Verified' : 'Generated'} ${guides.length} illustrated companion chapters${withWritingGuides ? ' and 24 illustrated original writing guides' : ''}, operational evidence snapshot, traceability, figure shortlist, index, and versioned source hashes in ${relative(root, join(root, 'docs/book'))}.`);
