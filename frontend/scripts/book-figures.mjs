import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';

export const FIGURE_KINDS = [
  'overview', 'learning-contract', 'implementation', 'happy', 'budget', 'understanding', 'answer-explanation',
];
const TITLES = {
  overview: 'Incident and chapter orientation',
  'learning-contract': 'Learning contract and architectural decision',
  implementation: 'Components, algorithm, and implementation boundary',
  happy: 'Successful execution and evidence',
  budget: 'Budget exhaustion and explicit failure',
  understanding: 'Check your understanding',
  'answer-explanation': 'Answer feedback and explanation',
};
export const START_MARKER = '<!-- companion-screenshots:start -->';
export const END_MARKER = '<!-- companion-screenshots:end -->';

export async function chapterFigures(root, manifest, number) {
  const selected = manifest.images.filter((image) => image.chapter === number);
  const prefix = `chapters/ch${String(number).padStart(2, '0')}-`;
  assert.equal(selected.length, FIGURE_KINDS.length, `Chapter ${number}: expected seven figures`);
  assert.equal(new Set(selected.map((image) => image.kind)).size, FIGURE_KINDS.length,
    `Chapter ${number}: duplicate figure kind`);
  for (const kind of FIGURE_KINDS) {
    const image = selected.find((entry) => entry.kind === kind);
    assert.ok(image, `Chapter ${number}: missing ${kind} figure`);
    assert.ok(image.file.startsWith(prefix) && image.file.endsWith('.png') && image.file === image.file.toLowerCase()
      && !image.file.includes('..') && !image.file.includes('\\'), 'Invalid chapter image path');
    assert.ok(typeof image.caption === 'string' && image.caption.trim(), 'Missing figure caption');
    const bytes = await readFile(join(root, 'docs/screenshots', image.file));
    assert.ok(bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), 'Invalid PNG signature');
    assert.equal(bytes.length, image.bytes, `Image byte count differs: ${image.file}`);
    assert.equal(bytes.readUInt32BE(16), image.width, `Image width differs: ${image.file}`);
    assert.equal(bytes.readUInt32BE(20), image.height, `Image height differs: ${image.file}`);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), image.sha256,
      `Image checksum differs: ${image.file}`);
    if (kind === 'happy' || kind === 'budget') {
      const envelope = JSON.parse(await readFile(join(root, 'docs/screenshots', image.file.replace(/\.png$/, '.json')), 'utf8'));
      assert.equal(envelope.trace_id, image.trace_id, 'Figure and execution trace differ');
      assert.equal(envelope.status, kind === 'happy' ? 'completed' : 'failed', 'Unexpected captured lab result');
      assert.equal(image.status, envelope.status);
      assert.equal(envelope.reason_code, kind === 'budget' ? 'BUDGET_EXHAUSTED' : null);
      assert.equal(image.reason_code, envelope.reason_code);
    }
  }
  return Object.fromEntries(FIGURE_KINDS.map((kind) => [kind, selected.find((image) => image.kind === kind)]));
}

export function relativeAsset(root, document, asset) {
  return relative(dirname(document), join(root, 'docs/screenshots', asset)).split('\\').join('/');
}

export function renderFigure(root, document, chapter, guide, figures, kind) {
  const image = figures[kind];
  assert.ok(image && FIGURE_KINDS.includes(kind), `Unknown figure kind: ${kind}`);
  const label = `CH${String(chapter.number).padStart(2, '0')}-${kind}`;
  const alt = `Chapter ${chapter.number}: ${TITLES[kind]} for ${chapter.title}`.replace(/[[\]\\]/g, '\\$&');
  const prompts = {
    overview: `Start with the incident and learning outcome. Explain why the simpler baseline (${guide.baseline}) is worth considering before running the lab.`,
    'learning-contract': `Compare the decision and acceptance criteria with the running implementation. In particular: ${guide.limits}`,
    implementation: `Follow the component responsibilities (${chapter.components.join(' -> ')}), then inspect the displayed algorithm and invariant. Illustrative designs are not proof that every pictured dependency is active.`,
    happy: `Inspect the input objective (\`${guide.objective}\`), completed envelope, outputs, and any original citations. A successful synthetic execution is not proof of the entire PRD or live-model quality.`,
    budget: 'Compare this terminal result with the successful run. The one-step budget must stop execution with BUDGET_EXHAUSTED; this figure does not demonstrate every other chapter failure scenario.',
    understanding: 'Attempt the chapter questions before reading the feedback. Explain your reasoning and relate it to the practical milestone rather than memorizing the selected option.',
    'answer-explanation': 'Read why the first submitted answer is correct or incorrect. The capture leaves the other questions unanswered; it is an explanation example, not a completed assessment or mastery score.',
  };
  const evidence = kind === 'happy' || kind === 'budget'
    ? `\n\n[Captured execution envelope](${relativeAsset(root, document, image.file.replace(/\.png$/, '.json'))}) (trace \`${image.trace_id}\`).`
    : '';
  return `![${alt}](${relativeAsset(root, document, image.file)})\n\n` +
    `**Figure ${label} - ${TITLES[kind]}.** ${image.caption}\n\n` +
    `**What to notice:** ${prompts[kind]}${evidence}\n\n`;
}

export function updateWritingGuide(original, section) {
  const starts = original.split(START_MARKER).length - 1;
  const ends = original.split(END_MARKER).length - 1;
  assert.ok((starts === 0 && ends === 0) || (starts === 1 && ends === 1),
    'Missing or duplicate managed screenshot markers; refusing to overwrite author text');
  const block = `${START_MARKER}\n${section.trim()}\n${END_MARKER}`;
  if (starts === 0) return `${original}${original.endsWith('\n\n') ? '' : original.endsWith('\n') ? '\n' : '\n\n'}${block}\n`;
  const start = original.indexOf(START_MARKER);
  const end = original.indexOf(END_MARKER);
  assert.ok(end > start, 'Reversed screenshot markers; refusing to overwrite author text');
  return original.slice(0, start) + block + original.slice(end + END_MARKER.length);
}
