import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { access, chmod, mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { captureBrowserArguments, captureCleanInstall, capturePolicyPages, captureSetupRequestIsolation, classifyNetLog, closeOwnedBrowser, internalWebUiUrl, verifyCaptureInputs } from '../capture-clean-install.mjs';
import { analyzeNetLog } from '../netlog-analyzer.mjs';

const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const absent = (path) => assert.rejects(access(path));
const eventTypes = { 1: 'URL_REQUEST_START_JOB', 2: 'DEPENDENCY', 3: 'HOST_RESOLVER_IMPL_JOB', 4: 'DNS_TRANSACTION_QUERY', 5: 'TCP_CONNECT', 6: 'UDP_CONNECT', 7: 'CERT_VERIFIER_JOB', 8: 'OCSP_REQUEST', 9: 'DOH_URL_REQUEST', 10: 'SOCKET_CONNECT', 11: 'UDP_LOCAL_ADDRESS', 12: 'HTTP2_SESSION', 13: 'HOST_RESOLVER_MANAGER_REQUEST', 14: 'HOST_RESOLVER_MANAGER_CACHE_HIT', 15: 'TRANSPORT_CONNECT_JOB_CONNECT_ATTEMPT', 16: 'TCP_CONNECT_ATTEMPT', 17: 'UDP_TCP_CONNECT_ATTEMPT', 18: 'HTTP_STREAM_REQUEST_BOUND_TO_JOB', 19: 'SOCKET_POOL_BOUND_TO_CONNECT_JOB', 20: 'TCP_UNRELATED_CONNECT', 21: 'UDP_BYTES_SENT' };
const sourceTypes = { 10: 'URL_REQUEST', 11: 'HTTP_STREAM_JOB', 12: 'HOST_RESOLVER_IMPL_JOB', 13: 'DNS_TRANSACTION', 14: 'SSL_CONNECT_JOB', 15: 'TCP_SOCKET', 16: 'UDP_SOCKET', 17: 'DNS_OVER_HTTPS', 18: 'UDP_CLIENT_SOCKET', 19: 'SOCKET', 20: 'HTTP2_SESSION', 21: 'NETWORK_QUALITY_ESTIMATOR' };
const source = (type, id = type) => ({ type, id });
const netlog = (extra = []) => ({ constants: { logEventTypes: eventTypes, logSourceType: sourceTypes }, events: [
  { type: 1, source: source(10), params: { url: 'https://example.com/' } },
  { type: 18, source: source(10), params: { source_dependency: source(11) } },
  { type: 2, source: source(11), params: { source_dependency: source(12) } },
  { type: 3, source: source(12), params: { host: 'https://example.com', results: [{ endpoints: [{ address: '93.184.216.34:443' }] }], source_dependency: source(13) } },
  { type: 4, source: source(13), params: { hostname: 'example.com', source_dependency: source(16) } },
  { type: 6, source: source(16), params: { address: '192.0.2.53:53' } },
  { type: 19, source: source(11), params: { source_dependency: source(14) } },
  { type: 13, source: source(14), params: { host: 'https://example.com' } },
  { type: 14, source: source(14), params: { results: { ip_endpoints: [{ endpoint_address: '93.184.216.34', endpoint_port: 0 }] } } },
  { type: 15, source: source(14), params: { address: '93.184.216.34:443', source_dependency: source(19) } },
  { type: 16, source: source(19), params: { address: '93.184.216.34:443' } },
  ...extra,
] });

test('classifies only graph-bound navigation, resolver, DNS, TCP, and UDP observations', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dunton-network-'));
  const result = await classifyNetLog(netlog([
    { type: 1, source: source(10, 99), params: { url: '' } },
    { type: 9, source: source(17, 99), params: { hostname: '(probe)' } },
  ]), root, 'same-profile-relaunch');
  assert.deepEqual(result.destinations.map(({ destination, classification }) => [destination, classification]), [
    ['https://example.com/', 'user-navigation'],
    ['udp://192.0.2.53:53', 'user-navigation'],
    ['tcp://93.184.216.34:443', 'user-navigation'],
  ]);
  assert.ok(result.destinations.every((row) => row.phase === 'same-profile-relaunch' && row.source.type));
});

test('classifies generic UDP socket connections only when anchored to the navigation DNS transaction', () => {
  const rows = analyzeNetLog(netlog([
    { type: 2, source: source(13), params: { source_dependency: source(18) } },
    { type: 10, source: source(18), params: { address: '1.1.1.1:53' } },
  ]), 'same-profile-relaunch');
  assert.deepEqual(rows.find((row) => row.destination === 'udp://1.1.1.1:53')?.classification, 'user-navigation');
});

test('rejects graph-bound UDP DNS traffic for an unrelated domain', () => {
  const value = netlog([
    { type: 3, source: source(12), params: { host: 'https://unrelated.test', source_dependency: source(13, 90) } },
    { type: 4, source: source(13, 90), params: { hostname: 'unrelated.test', source_dependency: source(16, 91) } },
    { type: 6, source: source(16, 91), params: { address: '198.51.100.53:53' } },
  ]);
  assert.throws(() => analyzeNetLog(value, 'same-profile-relaunch'), new Error('network-destination-unclassified:udp://198.51.100.53:53'));
});

test('coalesces graph-bound UDP connect and send observations on the same socket', () => {
  const rows = analyzeNetLog(netlog([
    { type: 21, source: source(16), params: { address: '192.0.2.53:53', byte_count: 29 } },
  ]), 'same-profile-relaunch').filter((row) => row.destination === 'udp://192.0.2.53:53');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].classification, 'user-navigation');
});

test('excludes graph-bound UDP local bind addresses by event semantics', () => {
  const rows = analyzeNetLog(netlog([
    { type: 11, source: source(16), params: { address: '192.168.50.159:65199' } },
  ]), 'same-profile-relaunch');
  assert.equal(rows.some((row) => row.destination.includes('192.168.50.159')), false);
});

test('does not treat host metadata as observed traffic', () => {
  const rows = analyzeNetLog(netlog([
    { type: 12, source: source(20), params: { host: 'example.com:443' } },
    { type: 13, source: source(21), params: { host: 'https://example.com' } },
  ]), 'same-profile-relaunch');
  assert.equal(rows.filter((row) => row.destination.startsWith('http://')).length, 0);
});

const realisticHttps = (anchored = true) => ({ constants: { logEventTypes: eventTypes, logSourceType: sourceTypes }, events: [
  { type: 1, source: source(10, 14), params: { url: 'https://example.com/' } },
  ...(anchored ? [{ type: 18, source: source(10, 14), params: { source_dependency: source(11, 18) } }] : []),
  { type: 19, source: source(11, 18), params: { source_dependency: source(14, 31) } },
  { type: 13, source: source(14, 31), params: { host: 'https://example.com' } },
  { type: 14, source: source(14, 31), params: { results: { ip_endpoints: [{ endpoint_address: '172.66.147.243', endpoint_port: 0 }] } } },
  { type: 15, source: source(14, 31), params: { address: '172.66.147.243:443', source_dependency: source(19, 32) } },
  { type: 16, source: source(19, 32), params: { address: '172.66.147.243:443' } },
  { type: 5, source: source(19, 32), params: { local_address: '192.168.50.159:55108', remote_address: '172.66.147.243:443' } },
] });

test('coalesces duplicate same-address observations on a directed and corroborated HTTPS socket chain', () => {
  const rows = analyzeNetLog(realisticHttps(), 'same-profile-relaunch').filter((row) => row.destination === 'tcp://172.66.147.243:443');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].classification, 'user-navigation');
});

test('rejects an unanchored HTTPS socket chain despite port and resolver metadata', () => {
  assert.throws(() => analyzeNetLog(realisticHttps(false), 'same-profile-relaunch'), new Error('network-destination-unbound:tcp://172.66.147.243:443'));
});

test('rejects an explicit navigation anchor emitted by a non-URL-request source', () => {
  const value = realisticHttps();
  value.events[0].source.type = 21;
  value.events[1].source.type = 21;
  assert.throws(() => analyzeNetLog(value, 'same-profile-relaunch'), new Error('network-navigation-anchor-ambiguous'));
});

test('rejects parallel typed branches that do not form the exact directed HTTPS chain', () => {
  const value = realisticHttps();
  value.events.find((event) => event.source.type === 11).params.source_dependency = source(19, 32);
  value.events.splice(2, 0, { type: 2, source: source(10, 14), params: { source_dependency: source(14, 31) } });
  assert.throws(() => analyzeNetLog(value, 'same-profile-relaunch'), new Error('network-destination-unclassified:tcp://172.66.147.243:443'));
});

test('rejects right-typed HTTPS dependencies emitted by untrusted edge events', () => {
  for (const edgeType of [18, 19, 15]) {
    const value = realisticHttps();
    value.events.find((event) => event.type === edgeType).type = 2;
    assert.throws(() => analyzeNetLog(value, 'same-profile-relaunch'), undefined, `edge ${edgeType}`);
  }
});

test('rejects an unpinned address-bearing connect event on a proven socket', () => {
  const value = realisticHttps();
  value.events.push({ type: 20, source: source(19, 32), params: { address: '172.66.147.243:443' } });
  assert.throws(() => analyzeNetLog(value, 'same-profile-relaunch'), new Error('network-address-event-unclassified:TCP_UNRELATED_CONNECT:SOCKET:32'));
});

test('requires a same-address explicit TCP attempt for the generic transport attempt', () => {
  const missing = realisticHttps();
  missing.events = missing.events.filter((event) => event.type !== 16);
  assert.throws(() => analyzeNetLog(missing, 'same-profile-relaunch'));
  const wrong = realisticHttps();
  wrong.events.find((event) => event.type === 16).params.address = '104.20.23.154:443';
  assert.throws(() => analyzeNetLog(wrong, 'same-profile-relaunch'));
});

test('rejects SSL host and IP proof fabricated on generic dependency events', () => {
  const value = realisticHttps();
  for (const event of value.events.filter((candidate) => [13, 14].includes(candidate.type))) event.type = 2;
  assert.throws(() => analyzeNetLog(value, 'same-profile-relaunch'), new Error('network-destination-unclassified:tcp://172.66.147.243:443'));
});

test('rejects generic TCP corroboration from a non-socket dependency', () => {
  const value = realisticHttps();
  for (const event of value.events.filter((candidate) => candidate.source.id === 32 || candidate.params?.source_dependency?.id === 32)) {
    if (event.source.id === 32) event.source.type = 21;
    if (event.params?.source_dependency?.id === 32) event.params.source_dependency.type = 21;
  }
  assert.throws(() => analyzeNetLog(value, 'same-profile-relaunch'), new Error('network-transport-unclassified:TRANSPORT_CONNECT_JOB_CONNECT_ATTEMPT:SSL_CONNECT_JOB:31'));
});

test('rejects address observations with unknown or contradictory transport signals', () => {
  for (const [event, message] of [
    [{ type: 10, source: source(19), params: { address: '1.1.1.1:53', source_dependency: source(13) } }, 'network-address-event-unclassified:SOCKET_CONNECT:SOCKET:19'],
    [{ type: 5, source: source(18), params: { address: '1.1.1.1:53', source_dependency: source(13) } }, 'network-address-event-unclassified:TCP_CONNECT:UDP_CLIENT_SOCKET:18'],
    [{ type: 17, source: source(19), params: { address: '1.1.1.1:53', source_dependency: source(13) } }, 'network-address-event-unclassified:UDP_TCP_CONNECT_ATTEMPT:SOCKET:19'],
  ]) assert.throws(() => analyzeNetLog(netlog([event]), 'same-profile-relaunch'), new Error(message));
});

test('coalesces repeated real-NetLog observations while rejecting malformed, truncated, and unknown traffic', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dunton-network-invalid-'));
  const cases = [
    ['missing constants', { events: [] }, /netlog-constants-missing/],
    ['missing events', { constants: { logEventTypes: eventTypes, logSourceType: sourceTypes } }, /netlog-events-missing/],
    ['truncated', '{"constants":', /netlog-invalid-json/],
    ['second anchor', netlog([{ type: 1, source: source(10, 99), params: { url: 'https://example.com/' } }]), /network-navigation-anchor-ambiguous/],
    ['unknown unbound address', netlog([{ type: 10, source: source(19, 99), params: { address: '203.0.113.8:443' } }]), /network-address-event-unclassified/],
  ];
  for (const [label, value, expected] of cases) await assert.rejects(classifyNetLog(value, root, 'same-profile-relaunch'), expected, label);
});

test('rejects a broken dependency path', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dunton-network-real-shape-'));
  const broken = netlog(); broken.events = broken.events.filter((event) => ![16, 19].includes(event.source.type) && ![16, 19].includes(event.params?.source_dependency?.type));
  await assert.rejects(classifyNetLog(broken, root, 'same-profile-relaunch'), /network-path-broken:SOCKET/);
});

test('replays initial traffic and rejects remote observations instead of omitting that phase', () => {
  const initial = { constants: { logEventTypes: eventTypes, logSourceType: sourceTypes }, events: [{ type: 16, source: source(19, 99), params: { address: '203.0.113.8:443' } }] };
  assert.throws(() => analyzeNetLog(initial, 'initial'), new Error('network-destination-unbound:tcp://203.0.113.8:443'));
});

test('requires the TCP endpoint to occur in exact example.com DNS results', () => {
  const mismatched = netlog(); mismatched.events.find((event) => event.type === 14).params.results = { ip_endpoints: [{ endpoint_address: '203.0.113.8', endpoint_port: 0 }] };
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
  const root = await mkdtemp(join(tmpdir(), 'dunton-capture-provenance-')), app = join(root, 'Dunton.app'), executablePath = join(app, 'Contents/MacOS/Dunton'), treePath = join(root, 'tree.json'),toolchainPath=join(root,'build-toolchain.json');
  await mkdir(join(app, 'Contents/MacOS'), { recursive: true }); await writeFile(executablePath, 'browser');
  const executable = { path: executablePath, bytes: 7, sha256: hash(Buffer.from('browser')) };
  const entries = [{ path: 'Contents', type: 'directory', mode: '755' }, { path: 'Contents/MacOS', type: 'directory', mode: '755' }, { path: 'Contents/MacOS/Dunton', type: 'file', mode: '644', sha256: executable.sha256 }];
  await writeFile(treePath, `${JSON.stringify({ schema: 'dunton-browser-app-tree-manifest/v1', root: 'Dunton.app', entries })}\n`); const treeBytes = await readFile(treePath); const appTree = { path: treePath, bytes: treeBytes.length, sha256: hash(treeBytes) };
  const toolchainBytes=Buffer.from('{"actool_path":"/Applications/Xcode.app/Contents/Developer/usr/bin/actool","mac_deployment_target":"12.0","macos_sdk_version":"26.6","schema":"dunton-browser-toolchain-evidence/v1","xcodebuild_version":"Xcode 26.6\\nBuild version 17G86"}\n');await writeFile(toolchainPath,toolchainBytes,{mode:0o600});await chmod(toolchainPath,0o600);const toolchain_evidence={path:toolchainPath,bytes:toolchainBytes.length,sha256:hash(toolchainBytes)};
  const shared = { baseline: { coreCommit: 'a', packagingCommit: 'b' }, post_overlay_source_tree_sha256: '1'.repeat(64), product_contract_semantic_sha256: '2'.repeat(64), onboarding_contract_semantic_sha256: '3'.repeat(64), network_allowlist_contract_semantic_sha256: '4'.repeat(64), patch_set_sha256: '5'.repeat(64), asset_set_sha256: '6'.repeat(64),toolchain_evidence, executable, app_tree_manifest: appTree };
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
  assert.equal(internalWebUiUrl('dunton://policy/privacy'), 'chrome://dunton-policy/privacy');
  assert.equal(internalWebUiUrl('dunton://support'), 'chrome://support/');
  assert.throws(() => internalWebUiUrl('https://example.com/'), /capture-public-webui-url-invalid/);
});

test('navigates public policy links and observes their Chromium internal URLs', async () => {
  const navigated = [], observations = [], calls = []; let current = 'chrome://setup/', selected;
  const result = await capturePolicyPages(async (method, params) => {
    calls.push([method, params]);
    const pages = { 'dunton://policy/privacy': ['Dunton Privacy', ['dunton://policy/terms', 'dunton://support']], 'dunton://policy/terms': ['Dunton Terms', ['dunton://policy/privacy', 'dunton://support']], 'dunton://support': ['Dunton Support', ['dunton://policy/privacy', 'dunton://policy/terms']] };
    if (method === 'Runtime.evaluate' && params.expression.includes('getBoundingClientRect')) { selected = Object.keys(pages).find((url) => params.expression.includes(JSON.stringify(url))); return { result: { value: { x: 20, y: 30 } } }; }
    if (method === 'Input.dispatchMouseEvent') { if (params.type === 'mouseReleased') { navigated.push(selected); current = internalWebUiUrl(selected); } return {}; }
    if (params.expression === 'location.href') return { result: { value: current } };
    const publicUrl = navigated.at(-1); observations.push(current); return { result: { value: { url: current, title: pages[publicUrl][0], text: 'local', links: pages[publicUrl][1] } } };
  }, async () => {});
  assert.deepEqual(navigated, ['dunton://policy/privacy', 'dunton://support', 'dunton://policy/terms']);
  assert.deepEqual(result.map((row) => row.public_url), navigated);
  assert.deepEqual(result.map((row) => row.committed_url), navigated.map(internalWebUiUrl));
  assert.equal(observations.length, 3);
  assert.equal(calls.filter(([method, params]) => method === 'Input.dispatchMouseEvent' && params.type === 'mousePressed').length, 3);
  assert.equal(calls.filter(([method, params]) => method === 'Input.dispatchMouseEvent' && params.type === 'mouseReleased').length, 3);
  assert.ok(calls.filter(([method, params]) => method === 'Runtime.evaluate' && params.expression?.startsWith('({url:')).every(([, params]) => params.expression.includes('getAttribute("href")')));
});

test('requires exact CSP violations for blocked setup fetch, XHR, and media requests', async () => {
  const calls = [];
  const violation = (directive) => ({ blocked_url: 'dunton', disposition: 'enforce', effective_directive: directive, violated_directive: directive });
  const expected = {
    attempted_url: 'dunton://policy/privacy',
    attempts: [
      { operation: 'fetch', outcome: 'blocked', violations: [violation('connect-src')] },
      { operation: 'xhr', outcome: 'blocked', violations: [violation('connect-src')] },
      { operation: 'media', outcome: 'blocked', violations: [violation('media-src')] },
    ],
  };
  const result = await captureSetupRequestIsolation(async (method, params) => {
    calls.push([method, params]);
    return { result: { value: expected } };
  });
  assert.deepEqual(result, expected);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], 'Runtime.evaluate');
  assert.equal(calls[0][1].awaitPromise, true);
  assert.equal(calls[0][1].returnByValue, true);
  assert.match(calls[0][1].expression, /fetch\(target,/);
  assert.match(calls[0][1].expression, /new XMLHttpRequest\(\)/);
  for (const mutation of [
    (value) => { value.attempts[0].outcome = 'loaded'; },
    (value) => { value.attempts[0].outcome = 'exception'; },
    (value) => { value.attempts[0].outcome = 'timeout'; },
    (value) => { value.attempts[1].violations = []; },
    (value) => { value.attempts[1].violations[0].blocked_url = value.attempted_url; },
    (value) => { value.attempts[2].violations[0].effective_directive = 'default-src'; },
    (value) => { value.attempts[0].violations.push(violation('connect-src')); },
  ]) {
    const invalid = structuredClone(expected);
    mutation(invalid);
    await assert.rejects(
      captureSetupRequestIsolation(async () => ({ result: { value: invalid } })),
      /capture-setup-request-isolation-failed/,
    );
  }
});

test('terminates the owned browser group when macOS keeps the app resident after CDP close', async () => {
  const calls = [], stopped = [], child = { pid: 41 };
  await closeOwnedBrowser(async (method) => calls.push(method), child, {
    waitForExit: async () => 'timeout',
    stop: async (owned) => stopped.push(owned.pid),
  });
  assert.deepEqual(calls, ['Browser.close']);
  assert.deepEqual(stopped, [41]);
});

test('uses Chromium mock keychain only for deterministic unsigned macOS capture', () => {
  assert.deepEqual(captureBrowserArguments('/owned/profile', '/owned/netlog.json'), [
    '--user-data-dir=/owned/profile',
    '--remote-debugging-address=127.0.0.1',
    '--remote-debugging-port=0',
    '--use-mock-keychain',
    '--log-net-log=/owned/netlog.json',
    '--net-log-capture-mode=Everything',
  ]);
});
