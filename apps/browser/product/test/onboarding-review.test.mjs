import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { access, mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';

const execute = promisify(execFile);
const recorder = resolve(import.meta.dirname, '../record-onboarding-review.mjs');
const names = ['first-paint', 'local-policy-pages', 'dismissal-relaunch', 'keyboard-focus', 'browse-without-account'];
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'dunton-review-'));
  const evidence = join(root, 'evidence'); await mkdir(evidence);
  const application = join(evidence, 'application.json'), identity = join(evidence, 'identity-audit.json'), capture = join(evidence, 'clean-install-capture.json'), input = join(evidence, 'onboarding-review-input.json'), output = join(evidence, 'onboarding-review.json');
  await writeFile(application, 'application bytes\n'); await writeFile(identity, 'identity bytes\n');
  const witnesses = {};
  for (const name of names) { const path = join(root, `${name}.json`); await writeFile(path, `${name} bytes\n`); const bytes = await readFile(path); witnesses[name] = { path, bytes: bytes.length, sha256: hash(bytes) }; }
  await writeFile(capture, `${JSON.stringify({ schema: 'dunton-browser-capture-receipt/v1', application_receipt_bytes_sha256: hash(await readFile(application)), identity_audit_receipt_bytes_sha256: hash(await readFile(identity)), witnesses })}\n`);
  const value = { schema: 'dunton-onboarding-review-input/v1', application_receipt_bytes_sha256: hash(await readFile(application)), identity_audit_bytes_sha256: hash(await readFile(identity)), capture_receipt_bytes_sha256: hash(await readFile(capture)), witness_bytes_sha256: Object.fromEntries(names.map((name) => [name, witnesses[name].sha256])), assertions: Object.fromEntries(names.map((name) => [name, 'pass'])), reviewed_at: '2026-08-27T10:15:30+03:00', reviewer: { id: 'operator-1', role: 'product-owner' } };
  await writeFile(input, `${JSON.stringify(value)}\n`);
  return { application, identity, capture, input, output, value };
}

const run = (f) => execute(process.execPath, [recorder, '--input', f.input, '--capture-evidence', f.capture, '--application-evidence', f.application, '--identity-evidence', f.identity, '--output', f.output]);

test('capture alone cannot create or claim a passing operator review', async () => {
  const f = await fixture();
  await assert.rejects(access(f.output));
  assert.doesNotMatch(await readFile(f.capture, 'utf8'), /US-02|satisfied/);
});

test('records US-02 only from a closed, all-pass, exact-byte operator input', async () => {
  const f = await fixture(); const result = await run(f); const receipt = JSON.parse(result.stdout);
  assert.equal(receipt.schema, 'dunton-onboarding-review-receipt/v1');
  assert.equal(receipt['US-02'], 'satisfied');
  assert.deepEqual(receipt.assertions, f.value.assertions);
  assert.deepEqual(JSON.parse(await readFile(f.output, 'utf8')), receipt);
});

test('rejects fabricated, stale, incomplete, non-pass, unknown, and overwrite inputs without creating a passing receipt', async () => {
  const cases = [
    ['application', (v) => { v.application_receipt_bytes_sha256 = '0'.repeat(64); }],
    ['identity', (v) => { v.identity_audit_bytes_sha256 = '0'.repeat(64); }],
    ['capture', (v) => { v.capture_receipt_bytes_sha256 = '0'.repeat(64); }],
    ['witness', (v) => { v.witness_bytes_sha256['first-paint'] = '0'.repeat(64); }],
    ['missing assertion', (v) => { delete v.assertions['keyboard-focus']; }],
    ...names.map((name) => [`non-pass ${name}`, (v) => { v.assertions[name] = 'fail'; }]),
    ['unknown key', (v) => { v.unknown = true; }],
  ];
  for (const [label, mutate] of cases) {
    const f = await fixture(); mutate(f.value); await writeFile(f.input, `${JSON.stringify(f.value)}\n`);
    await assert.rejects(run(f), undefined, label); await assert.rejects(access(f.output), undefined, label);
  }
  const f = await fixture(); await writeFile(f.output, 'existing\n'); await assert.rejects(run(f)); assert.equal(await readFile(f.output, 'utf8'), 'existing\n');
});
