import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { chapterFigures, FIGURE_KINDS, renderFigure, updateWritingGuide, START_MARKER, END_MARKER } from './book-figures.mjs';

async function fixture(run) {
  const root = await mkdtemp(join(tmpdir(), 'chapter-figures-'));
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a75sAAAAASUVORK5CYII=', 'base64');
  const images = [];
  try {
    await mkdir(join(root, 'docs/screenshots/chapters/ch01-fixture'), { recursive: true });
    for (const [index, kind] of FIGURE_KINDS.entries()) {
      const file = `chapters/ch01-fixture/${index + 1}-${kind}.png`;
      await writeFile(join(root, 'docs/screenshots', file), png);
      const image = { file, chapter: 1, kind, caption: `Observed ${kind} fixture.`, bytes: png.length,
        width: 1, height: 1, sha256: createHash('sha256').update(png).digest('hex') };
      if (kind === 'happy' || kind === 'budget') {
        Object.assign(image, { status: kind === 'happy' ? 'completed' : 'failed',
          reason_code: kind === 'budget' ? 'BUDGET_EXHAUSTED' : null, trace_id: 'a'.repeat(32) });
        await writeFile(join(root, 'docs/screenshots', file.replace(/\.png$/, '.json')), JSON.stringify(image));
      }
      images.push(image);
    }
    await run(root, { images });
  } finally {
    await rm(root, { recursive: true });
  }
}

test('seven chapter figures validate, with relative images, captions and actual envelope links', async () => {
  await fixture(async (root, manifest) => {
    const figures = await chapterFigures(root, manifest, 1);
    assert.deepEqual(Object.keys(figures), FIGURE_KINDS);
    const chapter = { number: 1, title: 'Architecture [selection]', components: ['controller', 'verifier'] };
    const guide = { baseline: 'fixed workflow', limits: 'Not a live model.', objective: 'expense policy' };
    const text = renderFigure(root, join(root, 'docs/book/ch01.md'), chapter, guide, figures, 'happy');
    assert.match(text, /!\[Chapter 1: Successful execution and evidence/);
    assert.match(text, /\(\.\.\/screenshots\/chapters\/ch01-fixture\/4-happy.png\)/);
    assert.match(text, /Figure CH01-happy/);
    assert.match(text, /4-happy.json/);
    assert.match(text, /not proof of the entire PRD/);
    const writing = renderFigure(root, join(root, 'chapter-guides/ch01.md'), chapter, guide, figures, 'overview');
    assert.match(writing, /\(\.\.\/docs\/screenshots\/chapters\/ch01-fixture/);
  });
});

test('missing, duplicate, mismatched and unsafe figure mappings are rejected', async () => {
  await fixture(async (root, manifest) => {
    await assert.rejects(chapterFigures(root, { images: manifest.images.slice(1) }, 1), /seven figures/);
    const duplicate = structuredClone(manifest);
    duplicate.images[1].kind = 'overview';
    await assert.rejects(chapterFigures(root, duplicate, 1), /duplicate figure kind/);
    const wrong = structuredClone(manifest);
    wrong.images[0].file = 'chapters/ch02-other/overview.png';
    await assert.rejects(chapterFigures(root, wrong, 1), /Invalid chapter image path/);
    const unsafe = structuredClone(manifest);
    unsafe.images[0].file = 'chapters/ch01-fixture/../../outside.png';
    await assert.rejects(chapterFigures(root, unsafe, 1), /Invalid chapter image path/);
  });
});

test('changed PNG bytes or captured execution traces cannot pass', async () => {
  await fixture(async (root, manifest) => {
    const image = manifest.images[0];
    const path = join(root, 'docs/screenshots', image.file);
    const original = await readFile(path);
    const modified = Buffer.from(original);
    modified[modified.length - 1] ^= 1;
    await writeFile(path, modified);
    await assert.rejects(chapterFigures(root, manifest, 1), /checksum differs/);
    await writeFile(path, original);
    const happy = manifest.images.find((entry) => entry.kind === 'happy');
    await writeFile(join(root, 'docs/screenshots', happy.file.replace(/\.png$/, '.json')),
      JSON.stringify({ ...happy, trace_id: 'not-the-captured-trace' }));
    await assert.rejects(chapterFigures(root, manifest, 1), /execution trace differ/);
  });
});

test('managed guide updates preserve author text, suffix and repeated-run stability', () => {
  const original = '# Original author text\n\nKeep this exact wording.\n';
  const first = updateWritingGuide(original, '## Screenshots\n\nFirst version.');
  assert.ok(first.startsWith(original));
  assert.equal(updateWritingGuide(first, '## Screenshots\n\nFirst version.'), first);
  const withSuffix = `${first}\n## Later author notes\n\nKeep these too.\n`;
  const updated = updateWritingGuide(withSuffix, '## Screenshots\n\nNew version.');
  assert.ok(updated.startsWith(original));
  assert.ok(updated.endsWith('\n## Later author notes\n\nKeep these too.\n'));
  assert.equal(updated.split(START_MARKER).length - 1, 1);
  assert.match(updated, /New version/);
  assert.doesNotMatch(updated, /First version/);
  for (const broken of [START_MARKER, END_MARKER, `${END_MARKER}\n${START_MARKER}`,
    `${START_MARKER}${START_MARKER}${END_MARKER}`]) {
    assert.throws(() => updateWritingGuide(broken, 'replacement'), /markers/);
  }
});
