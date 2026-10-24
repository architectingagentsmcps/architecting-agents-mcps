import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const operations = JSON.parse(await readFile(join(root, 'docs/evidence/priority-operations.json'), 'utf8'));

async function fixture(change, changedSource) {
  const directory = await mkdtemp(join(tmpdir(), 'book-publication-'));
  const paths = new Set([
    'frontend/scripts/build-book.mjs', 'frontend/scripts/book-figures.mjs', 'frontend/src/data/bookGuide.json',
    'frontend/src/data/bookRelease.json', 'frontend/src/data/chapterSpecs.generated.ts',
    'backend/app/experiment_cases.json', 'docs/evidence/priority-operations.json',
    ...Object.keys(operations.source_hashes),
  ]);
  try {
    for (const path of paths) {
      await mkdir(dirname(join(directory, path)), { recursive: true });
      await writeFile(join(directory, path), await readFile(join(root, path)));
    }
    const report = structuredClone(operations);
    change(report);
    await writeFile(join(directory, 'docs/evidence/priority-operations.json'), JSON.stringify(report));
    if (changedSource) await writeFile(join(directory, changedSource), '# changed after measurement\n');
    return spawnSync(process.execPath, ['frontend/scripts/build-book.mjs'], { cwd: directory, encoding: 'utf8' });
  } finally {
    await rm(directory, { recursive: true });
  }
}

test('publication refuses failed rehearsal or cleanup', async () => {
  for (const change of [(r) => { r.status = 'failed'; }, (r) => { r.cleanup.passed = false; }]) {
    const result = await fixture(change);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /AssertionError/);
  }
});

test('publication refuses changed measured sources and a mismatched restore', async () => {
  const stale = await fixture(() => {}, 'scripts/load_probe.py');
  assert.notEqual(stale.status, 0);
  assert.match(stale.stderr, /changed after the operational rehearsal/);
  const mismatch = await fixture((r) => { r.restored.sha256 = '0'.repeat(64); });
  assert.notEqual(mismatch.status, 0);
  assert.match(mismatch.stderr, /Restored database fingerprint differs/);
});

test('publication checks the numeric threshold, not only a passed label', async () => {
  const result = await fixture((r) => {
    r.load.latency_gate.status = 'passed';
    r.load.latency_gate.max_p95_ms = r.load.latency_ms.p95 / 2;
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Recorded p95 exceeds the supplied threshold/);
});

test('publication refuses lost/error samples and mismatched run ids', async () => {
  for (const change of [
    (r) => { r.load.successful_requests -= 1; },
    (r) => { r.load.latency_ms.samples -= 1; },
    (r) => { r.load.errors = { http_503: 1 }; },
    (r) => { r.load.run_id = '0'.repeat(32); },
  ]) {
    const result = await fixture(change);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /AssertionError/);
  }
});
