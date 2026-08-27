import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { access, mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { captureCleanInstall, capturePolicyPages, classifyNetLog, internalWebUiUrl, verifyCaptureInputs } from '../capture-clean-install.mjs';
import { analyzeNetLog } from '../netlog-analyzer.mjs';

const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const absent = (path) => assert.rejects(access(path));
const eventTypes = { 1: 'URL_REQUEST_START_JOB', 2: 'DEPENDENCY', 3: 'HOST_RESOLVER_IMPL_JOB', 4: 'DNS_TRANSACTION_QUERY', 5: 'TCP_CONNECT', 6: 'UDP_CONNECT', 7: 'CERT_VERIFIER_JOB', 8: 'OCSP_REQUEST' };
const sourceTypes = { 10: 'URL_REQUEST', 11: 'HTTP_STREAM_JOB', 12: 'HOST_RESOLVER_IMPL_JOB', 13: 'DNS_TRANSACTION', 14: 'SSL_CONNECT_JOB', 15: 'TCP_SOCKET', 16: 'UDP_SOCKET' };
const source = (type, id = type) => ({ type, id });
const netlog = (extra = []) => ({ constants: { logEventTypes: eventTypes, logSourceType: sourceTypes }, events: [
  { type: 1, source: source(10), params: { url: 'https://example.com/' } },
  { type: 2, source: source(10), params: { source_dependency: source(11) } },
  { type: 2, source: source(11), params: { source_dependency: source(12) } },
  { type: 3, source: source(12), params: { host: 'https://example.com', results: [{ endpoints: [{ address: '93.184.216.34:443' }] }], source_dependency: source(13) } },
  { type: 4, source: source(13), params: { hostname: 'example.com', source_dependency: source(16) } },
  { type: 6, source: source(16), params: { address: '192.0.2.53:53' } },
  { type: 2, source: source(11), params: { source_dependency: source(14) } },
  { type: 5, source: source(14), params: { address: '93.184.216.34:443', source_dependency: source(15) } },
  ...extra,
] });

test('classifies only graph-bound navigation, resolver, DNS, TCP, and UDP observations', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dunton-network-'));
  const result = await classifyNetLog(netlog(), root, 'same-profile-relaunch');
  assert.deepEqual(result.destinations.map(({ destination, classification }) => [destination, classification]), [
    ['https://example.com/', 'user-navigation'],
    ['udp://192.0.2.53:53', 'user-navigation'],
    ['tcp://93.184.216.34:443', 'user-navigation'],
  ]);
  assert.ok(result.destinations.every((row) => row.phase === 'same-profile-relaunch' && row.source.type));
});

test('coalesces repeated real-NetLog observations while rejecting malformed, truncated, and unknown traffic', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dunton-network-invalid-'));
  const cases = [
    ['missing constants', { events: [] }, /netlog-constants-missing/],
    ['missing events', { constants: { logEventTypes: eventTypes, logSourceType: sourceTypes } }, /netlog-events-missing/],
    ['truncated', '{"constants":', /netlog-invalid-json/],
    ['second anchor', netlog([{ type: 1, source: source(10, 99), params: { url: 'https://example.com/' } }]), /network-navigation-anchor-ambiguous/],
    ['unknown unbound host', netlog([{ type: 3, source: source(12, 99), params: { host: 'services.helium.imput.net' } }]), /network-destination-unbound/],
  ];
  for (const [label, value, expected] of cases) await assert.rejects(classifyNetLog(value, root, 'same-profile-relaunch'), expected, label);
});

test('rejects a broken dependency path', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dunton-network-real-shape-'));
  const broken = netlog(); broken.events = broken.events.filter((event) => ![15, 16].includes(event.source.type) && ![15, 16].includes(event.params?.source_dependency?.type));
  await assert.rejects(classifyNetLog(broken, root, 'same-profile-relaunch'), /network-path-broken:SOCKET/);
});

test('replays initial traffic and rejects remote observations instead of omitting that phase', () => {
  const initial = { constants: { logEventTypes: eventTypes, logSourceType: sourceTypes }, events: [{ type: 3, source: source(12, 99), params: { host: 'services.helium.imput.net' } }] };
  assert.throws(() => analyzeNetLog(initial, 'initial'), /network-destination-unbound:.*services\.helium/);
});

test('requires the TCP endpoint to occur in exact example.com DNS results', () => {
  const mismatched = netlog(); mismatched.events.find((event) => event.type === 3).params.results = [{ endpoints: [{ address: '203.0.113.8:443' }] }];
  assert.throws(() => analyzeNetLog(mismatched, 'same-profile-relaunch'), /network-destination-unclassified:tcp:\/\/93\.184\.216\.34:443/);
});

test('treats generic certificate verification as corroboration and emits only actual revocation fetches', () => {
  const value = netlog([{ type: 7, source: source(15), params: { host: 'example.com' } }, { type: 8, source: source(15), params: { url: 'https://ocsp.example.test/' } }]);
  const rows = analyzeNetLog(value, 'same-profile-relaunch');
  assert.equal(rows.filter((row) => row.destination === 'https://example.com/').length, 1);
  assert.equal(rows.find((row) => row.destination === 'https://ocsp.example.test/').classification, 'certificate-or-revocation');
  assert.ok(rows.every((row) => ['loopback-test-fixture', 'user-navigation', 'certificate-or-revocation'].includes(row.classification)));
});

test('captures exact raw bytes, cleans owned resources, and leaves US-02 exclusively to operator review', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dunton-capture-fixture-'));
  const runRoot = join(root, 'run');
  const profileRoot = join(runRoot, 'profile');
  const evidence = join(root, 'evidence');
  await mkdir(evidence);
  const application = join(evidence, 'application.json');
  const identity = join(evidence, 'identity-audit.json');
  const capture = join(evidence, 'clean-install-capture.json');
  const network = join(evidence, 'network-audit.json');
  await writeFile(application, '{"schema":"application"}\n');
  await writeFile(identity, `${JSON.stringify({ schema: 'identity', application_receipt_bytes_sha256: hash(await readFile(application)) })}\n`);
  let stopped = false;
  const witnesses = Object.fromEntries(['first-paint', 'local-policy-pages', 'dismissal-relaunch', 'keyboard-focus', 'browse-without-account'].map((name) => [name, Buffer.from(`${name}\n`)]));
  const result = await captureCleanInstall({ app: '/fixture/Dunton.app', runRoot, profileRoot, applicationEvidence: application, identityEvidence: identity, captureEvidence: capture, networkEvidence: network }, {
    verifyProduct: async () => ({ executable: { path: '/fixture/Dunton.app/Contents/MacOS/Dunton', bytes: 1, sha256: '1'.repeat(64) }, appTreeManifest: { path: '/fixture/tree', bytes: 1, sha256: '2'.repeat(64) } }),
    runBrowser: async ({ rawRoot }) => {
      const phases = {};
      for (const phase of ['initial', 'same-profile-relaunch']) { const path = join(rawRoot, `${phase}.json`); const value = phase === 'initial' ? { constants: { logEventTypes: eventTypes, logSourceType: sourceTypes }, events: [] } : netlog(); await writeFile(path, JSON.stringify(value)); phases[phase] = path; }
      for (const [name, bytes] of Object.entries(witnesses)) await writeFile(join(rawRoot, `${name}.json`), bytes);
      return { phases, stop: async () => { stopped = true; }, verify: async () => assert.equal(stopped, true), fixtureClosed: true, listenerClosed: true };
    },
  });
  assert.equal(stopped, true);
  assert.equal(result.capture.capture_status, 'captured');
  assert.equal(result.network.us28_status, 'pass');
  assert.ok(!JSON.stringify(result.capture).includes('US-02'));
  assert.deepEqual(Object.keys(result.capture.witnesses).sort(), Object.keys(witnesses).sort());
  assert.equal(result.capture.application_receipt_bytes_sha256, hash(await readFile(application)));
  assert.equal(result.capture.identity_audit_receipt_bytes_sha256, hash(await readFile(identity)));
  await absent(profileRoot);
  await absent(join(evidence, 'onboarding-review.json'));
});

test('rejects receipt provenance or current packaged-tree divergence before launch', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dunton-capture-provenance-')), app = join(root, 'Dunton.app'), executablePath = join(app, 'Contents/MacOS/Dunton'), treePath = join(root, 'tree.json');
  await mkdir(join(app, 'Contents/MacOS'), { recursive: true }); await writeFile(executablePath, 'browser');
  const executable = { path: executablePath, bytes: 7, sha256: hash(Buffer.from('browser')) };
  const entries = [{ path: 'Contents', type: 'directory', mode: '755' }, { path: 'Contents/MacOS', type: 'directory', mode: '755' }, { path: 'Contents/MacOS/Dunton', type: 'file', mode: '644', sha256: executable.sha256 }];
  await writeFile(treePath, `${JSON.stringify({ schema: 'dunton-browser-app-tree-manifest/v1', root: 'Dunton.app', entries })}\n`); const treeBytes = await readFile(treePath); const appTree = { path: treePath, bytes: treeBytes.length, sha256: hash(treeBytes) };
  const shared = { baseline: { coreCommit: 'a', packagingCommit: 'b' }, post_overlay_source_tree_sha256: '1'.repeat(64), product_contract_semantic_sha256: '2'.repeat(64), onboarding_contract_semantic_sha256: '3'.repeat(64), network_allowlist_contract_semantic_sha256: '4'.repeat(64), patch_set_sha256: '5'.repeat(64), asset_set_sha256: '6'.repeat(64), executable, app_tree_manifest: appTree };
  const application = { schema: 'dunton-browser-application-receipt/v1', application_input_bytes: 1, application_input_bytes_sha256: '7'.repeat(64), ...shared, assertions: [{ id: 'application', status: 'pass' }] }; const applicationBytes = Buffer.from(`${JSON.stringify(application)}\n`);
  const identity = { schema: 'dunton-browser-identity-audit-receipt/v1', application_receipt_bytes_sha256: hash(applicationBytes), ...shared, plist: {}, profile: {}, strings: {}, policy: {}, cleanup: {}, signing: {}, assertions: [{ id: 'identity-audit', status: 'pass' }] };
  await assert.doesNotReject(verifyCaptureInputs({ app }, applicationBytes, Buffer.from(`${JSON.stringify(identity)}\n`)));
  identity.executable = { ...executable, sha256: '0'.repeat(64) };
  await assert.rejects(verifyCaptureInputs({ app }, applicationBytes, Buffer.from(`${JSON.stringify(identity)}\n`)), /capture-identity-executable-mismatch/);
  identity.executable = executable; await writeFile(executablePath, 'changed');
  await assert.rejects(verifyCaptureInputs({ app }, applicationBytes, Buffer.from(`${JSON.stringify(identity)}\n`)), /capture-executable-mismatch|capture-app-tree-mismatch/);
});

test('maps public Dunton WebUI routes to Chromium internal URLs', () => {
  assert.equal(internalWebUiUrl('dunton://setup'), 'chrome://setup/');
  assert.equal(internalWebUiUrl('dunton://policy/privacy'), 'chrome://policy/privacy');
  assert.equal(internalWebUiUrl('dunton://support'), 'chrome://support/');
  assert.throws(() => internalWebUiUrl('https://example.com/'), /capture-public-webui-url-invalid/);
});

test('navigates public policy links and observes their Chromium internal URLs', async () => {
  const navigated = [], observations = []; let current = 'chrome://setup/';
  const result = await capturePolicyPages(async (method, params) => {
    const pages = { 'dunton://policy/privacy': ['Dunton Privacy', ['dunton://policy/terms', 'dunton://support']], 'dunton://policy/terms': ['Dunton Terms', ['dunton://policy/privacy', 'dunton://support']], 'dunton://support': ['Dunton Support', ['dunton://policy/privacy', 'dunton://policy/terms']] };
    if (params.expression.includes('const link=')) { const publicUrl = Object.keys(pages).find((url) => params.expression.includes(JSON.stringify(url))); navigated.push(publicUrl); current = internalWebUiUrl(publicUrl); return { result: { value: true } }; }
    if (params.expression === 'location.href') return { result: { value: current } };
    const publicUrl = navigated.at(-1); observations.push(current); return { result: { value: { url: current, title: pages[publicUrl][0], text: 'local', links: pages[publicUrl][1] } } };
  }, async () => {});
  assert.deepEqual(navigated, ['dunton://policy/privacy', 'dunton://policy/terms', 'dunton://support']);
  assert.deepEqual(result.map((row) => row.public_url), navigated);
  assert.deepEqual(result.map((row) => row.committed_url), navigated.map(internalWebUiUrl));
  assert.equal(observations.length, 3);
});
