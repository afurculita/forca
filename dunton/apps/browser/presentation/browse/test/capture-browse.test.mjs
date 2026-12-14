import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, realpath, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { canonicalJson } from '../lib.mjs';
import { captureBrowse, createCanonicalHostRecord, createRealWakeLock, launchInNewSession, loadDefaultMacOSAdapters, parseCaptureArgs, runCaptureCli, terminateOwnedProcesses, validateBrowserState, validateCompletedRuns, validateCumulativeEvidence, validateHostRecord, validateJournalRecord, validateNativeAction, validateRawManifest, validateTimepoint, validateInputPaths, isLiveProcess } from '../capture-browse.mjs';

const values = ['/Dunton.app','/application.json','/private/raw','/evidence/capture.json'];
const argv = () => ['--dunton-app',values[0],'--dunton-application-evidence',values[1],'--raw-parent',values[2],'--capture-evidence',values[3]];

describe('capture browse CLI', () => {
  test('accepts optional bound lifecycle events and rejects unknown or stale event bindings', () => {
    const output=finalizedOutput(); const row=output.journals['dunton'].find(({sample})=>sample==='address-entry'); const active=row.after.target_observations.find(({active})=>active);
    row.effect.events=[{ordinal:0,method:'Page.lifecycleEvent',target_id:active.target_id,session_id:active.session_id,sample:row.sample,observed_at:row.action_started_at,params:{frame_id:'main',loader_id:'loader',name:'load',timestamp:1}}];
    expect(validateJournalRecord(row,contract,output.fixtureUrls)).toBe(row);
    const unknown=structuredClone(row); unknown.effect.events[0].extra=true; expect(()=>validateJournalRecord(unknown,contract,output.fixtureUrls)).toThrow('lifecycle event');
    const stale=structuredClone(row); stale.effect.events[0].session_id='stale'; expect(()=>validateJournalRecord(stale,contract,output.fixtureUrls)).toThrow('invalid lifecycle event');
  });
  test('closes cumulative evidence and cross-binds manifest members to completed runs', () => {
    const at = (n) => ({ wall: `2026-09-02T18:17:${String(n).padStart(2, '0')}.000Z`, monotonic_ns: String(n) });
    const cumulative = {
      processes: [{ schema: 'dunton-browser-process-sample/v1', run_id: digest, subject: 'dunton', sequence: 0, observed_at: at(1).wall, root: { pid: 11, ppid: 1, pgid: 11, sid: 11, start: at(0).wall, executable: '/Dunton', executable_sha256: digest }, rows: [{ pid: 11, ppid: 1, pgid: 11, sid: 11, start: at(0).wall, executable: '/Dunton', executable_sha256: digest, command: '/Dunton', first_seen_sequence: 0, last_seen_sequence: 0 }] }],
      ipc: { schema: 'dunton-browser-ipc-observation/v1', subject: 'dunton', endpoints: [], forbidden_matches: [] },
      network: { schema: 'dunton-browser-network-observation/v1', subject: 'dunton', destinations: [], forbidden_matches: [] },
      authority: { schema: 'dunton-browser-authority-observation/v1', subject: 'dunton', authorities: ['runtime','agent-gateway','browser-lease-store'].map((name) => ({ name, observer: 'none', status: 'not-provable', observations: [] })) },
      account_gate: { schema: 'dunton-browser-account-gate-observation/v1', subject: 'dunton', observer: 'none', status: 'not-provable', observations: [] },
    };
    expect(validateCumulativeEvidence(cumulative, contract, 'dunton')).toBe(cumulative);
    const forgedIpc = structuredClone(cumulative); forgedIpc.ipc.endpoints.push({ transport: 'unix', owner_pid: 11, local_address: '', local_port: null, path: '/tmp/lease.sock', state: 'listen', first_seen_sequence: 0 });
    expect(() => validateCumulativeEvidence(forgedIpc, contract, 'dunton')).toThrow('forbidden IPC record mismatch');
    const forgedNetwork = structuredClone(cumulative); forgedNetwork.network.destinations.push({ event_index: 0, phase: 'fresh-launch', scheme: 'https', host: 'model.test', port: 443, classification: 'other', raw_event_sha256: digest });
    expect(() => validateCumulativeEvidence(forgedNetwork, contract, 'dunton')).toThrow('forbidden network record mismatch');
    const tx = (run_id) => createHash('sha256').update(canonicalJson({ run_id, sequence: 0, sample: 'fresh-launch' })).digest('hex');
    const sample = { sequence: 0, sample: 'fresh-launch', transaction_id: tx(digest), action_started_at: null, observation_started_at: at(1), evidence_completed_at: at(2), journal_record_sha256: digest, geometry_member_sha256: digest, screenshot_member_sha256: digest, accessibility_member_sha256: digest };
    const runs = [{ run_id: digest, subject: 'dunton', started_at: at(1).wall, completed_at: at(2).wall, samples: [sample] }];
    expect(validateCompletedRuns(runs, { ...contract, samples: ['fresh-launch'] })).toBe(runs);
    const members = ['host.json','subjects/dunton/accessibility/0.json','subjects/dunton/geometry/0.json','subjects/dunton/screens/0.png'].sort().map((path) => ({ path, kind: path.endsWith('.png') ? 'png' : 'json', bytes: 1, sha256: digest }));
    const canonical_payload_sha256 = createHash('sha256').update(canonicalJson({ members, runs })).digest('hex');
    expect(validateRawManifest({ schema: 'dunton-browser-browse-raw-manifest/v1', members, runs, canonical_payload_sha256 }, { ...contract, samples: ['fresh-launch'] }).runs).toBe(runs);
  });

  test('validateCompletedRuns rejects an overlapping second run when two subjects are supplied', () => {
    const at = (n) => ({ wall: `2026-09-02T18:17:${String(n).padStart(2, '0')}.000Z`, monotonic_ns: String(n) });
    const tx = (run_id, sequence = 0) => createHash('sha256').update(canonicalJson({ run_id, sequence, sample: 'fresh-launch' })).digest('hex');
    const firstSample = { sequence: 0, sample: 'fresh-launch', transaction_id: tx(digest), action_started_at: null, observation_started_at: at(1), evidence_completed_at: at(4), journal_record_sha256: digest, geometry_member_sha256: digest, screenshot_member_sha256: digest, accessibility_member_sha256: digest };
    const secondRun = 'b'.repeat(64);
    const secondSample = { ...firstSample, transaction_id: tx(secondRun), observation_started_at: at(3), evidence_completed_at: at(5) };
    const twoSubjectContract = { ...contract, subjects: ['first-subject','dunton'], samples: ['fresh-launch'] };
    const runs = [{ run_id: digest, subject: 'first-subject', started_at: at(1).wall, completed_at: at(4).wall, samples: [firstSample] }, { run_id: secondRun, subject: 'dunton', started_at: at(3).wall, completed_at: at(5).wall, samples: [secondSample] }];
    expect(() => validateCompletedRuns(runs, twoSubjectContract)).toThrow('baseline/candidate run overlap');
  });
  test('validates closed timepoints, browser states, and exact multi-step native actions', () => {
    const at = (n) => ({ wall: `2026-09-02T18:17:2${n}.000Z`, monotonic_ns: String(n) });
    expect(validateTimepoint(at(0))).toEqual(at(0));
    expect(() => validateTimepoint({ ...at(0), extra: true })).toThrow('timepoint');
    const state = { active_target_id: 't', target_observations: [{ target_id: 't', session_id: 's', type: 'page', url: 'https://fixture/a', title: 'Browse A', visibility: 'visible', active: true }], url: 'https://fixture/a', title: 'Browse A', history: { current_index: 0, entries: [{ id: 1, url: 'https://fixture/a', title: 'Browse A', transition_type: 'typed' }] }, downloads: null };
    expect(validateBrowserState(state).active_target_id).toBe('t');
    expect(() => validateBrowserState({ ...state, unexpected: 1 })).toThrow('browser state');
    const binding = { pid: 1, start: at(0).wall, executable: '/Browser', executable_sha256: digest, sid: 1, frontmost_pid: 1, cg_window_id: 2, cg_window_owner_pid: 1 };
    const receipt = (step_index, kind, input, n) => ({ step_index, kind, input, pre_step_at: at(n), binding, executed_at: at(n), result: 'dispatched', action_id: 'address-entry', sample: 'address-entry', transaction_id: digest });
    const action = { id: 'address-entry', steps: [receipt(0, 'key-chord', { modifiers: ['command'], key: 'l' }, 1), receipt(1, 'insert-text', { text: 'https://fixture/b' }, 2), receipt(2, 'key-press', { key: 'return' }, 3)] };
    expect(validateNativeAction(action, 'address-entry', digest).steps).toHaveLength(3);
    expect(validateNativeAction(action, 'address-entry', digest, { address_entry: 'https://fixture/b', download: 'https://fixture/download' }).steps).toHaveLength(3);
    expect(() => validateNativeAction(action, 'address-entry', digest, { address_entry: 'https://fixture/a', download: 'https://fixture/download' })).toThrow('exact fixture URL');
    expect(() => validateNativeAction({ ...action, steps: [action.steps[1], action.steps[0], action.steps[2]] }, 'address-entry', digest)).toThrow('step receipt');
    expect(() => validateNativeAction({ ...action, extra: true }, 'address-entry', digest)).toThrow('native action');
  });

  test('requires byte, path, digest, and version bindings for every host tool', () => {
    const binding = (path) => ({ path, bytes: 1, sha256: digest });
    const host = { schema: 'dunton-browser-browse-host/v1', captured_at: '2026-09-02T18:17:20Z', invocation: { argv: ['capture-browse.mjs'], cwd: '/repo', environment: [{ name: 'LANG', value: 'en_US.UTF-8' }, { name: 'LC_ALL', value: 'en_US.UTF-8' }, { name: 'PATH', value: '/usr/bin' }] }, contract: binding('/contract.json'), harness: [binding('/capture-browse.mjs')], analyzer: binding('/analyzer.mjs'), inputs: [{ id: 'dunton-application', ...binding('/application.json') }], tools: ['bun','codesign','lsof','node','osascript','ps','screencapture','shasum','swVers','swift','tar','uname','xcodebuild'].sort().map((name) => ({ name, ...binding(`/usr/bin/${name}`), version: '1' })) };
    expect(validateHostRecord(host)).toBe(host);
    const invalid = structuredClone(host); delete invalid.tools[0].bytes;
    expect(() => validateHostRecord(invalid)).toThrow('tool binding');
  });
  test('generates canonical host bindings from exact files and tool executables', async () => {
    const binding = async (path) => ({ path, bytes: 1, sha256: digest });
    const host = await createCanonicalHostRecord({ argv: ['capture-browse.mjs'], cwd: '/repo', environment: { LANG: 'C', LC_ALL: 'C', PATH: '/bin' }, capturedAt: '2026-09-02T18:17:20Z', contractPath: '/contract.json', harnessPaths: ['/verdict.mjs','/capture-browse.mjs'], analyzerPath: '/analyzer.mjs', inputs: [{ id: 'dunton-application', path: '/application.json' }] }, { fileBinding: binding, resolveTool: async (name) => `/tools/${name}`, toolVersion: async (name) => `${name}-v` });
    expect(host.harness.map(({ path }) => path)).toEqual(['/capture-browse.mjs','/verdict.mjs']);
    expect(host.tools.map(({ name }) => name)).toEqual([...host.tools.map(({ name }) => name)].sort());
    expect(validateHostRecord(host)).toBe(host);
  });
  test('accepts exactly the four named absolute arguments', () => {
    expect(parseCaptureArgs(argv())).toEqual({ duntonApp: values[0], duntonApplicationEvidence: values[1], rawParent: values[2], captureEvidence: values[3] });
  });

  test.each([
    [['--wat','/x',...argv().slice(2)], 'unknown option'],
    [[...argv().slice(0,6),'--raw-parent','/other'], 'repeated option'],
    [[...argv().slice(0,-2)], 'exactly four'],
    [[...argv().slice(0,1),'relative',...argv().slice(2)], 'absolute canonical'],
    [[...argv().slice(0,3),values[0],...argv().slice(4)], 'distinct'],
  ])('rejects malformed CLI %#', (input, message) => expect(() => parseCaptureArgs(input)).toThrow(message));

  test('enforces existing inputs and new non-symlink outputs outside the repository', async () => {
    const root = await mkdtemp(join(await realpath(tmpdir()), 'browse-inputs-'));
    const repository = join(root, 'repository'); const outside = join(root, 'outside');
    await mkdir(repository); await mkdir(outside);
    for (const name of ['Dunton.app']) await mkdir(join(outside, name));
    for (const name of ['application.json']) await writeFile(join(outside, name), '{}');
    const valid = { duntonApp: join(outside, 'Dunton.app'), duntonApplicationEvidence: join(outside, 'application.json'), rawParent: join(outside, 'raw'), captureEvidence: join(outside, 'capture.json') };
    await expect(validateInputPaths(valid, repository)).resolves.toBeDefined();
    await mkdir(valid.rawParent);
    await expect(validateInputPaths(valid, repository)).rejects.toThrow('must be new');
    const link = join(outside, 'evidence-link.json'); await symlink(valid.duntonApplicationEvidence, link);
    await expect(validateInputPaths({ ...valid, rawParent: join(outside, 'new-raw'), duntonApplicationEvidence: link }, repository)).rejects.toThrow('symlink');
    await expect(validateInputPaths({ ...valid, rawParent: join(repository, 'raw') }, repository)).rejects.toThrow('outside repository');
    await expect(validateInputPaths({ ...valid, rawParent: join(outside, 'new-raw'), captureEvidence: join(outside, 'new-raw', 'capture.json') }, repository)).rejects.toThrow('outside rawParent');
  });

  test('runs the CLI through an explicitly bound adapter set', async () => {
    const deps = dependencies();
    const packet = await runCaptureCli({ argv: argv(), contract, repositoryRoot: '/repo', dependencies: deps });
    expect(packet.schema).toBe('dunton-browser-browse-capture/v1');
    expect(deps.events.at(-1)).toBe('publish');
  });

  test('fails loud when the executable macOS adapter module is unavailable', async () => {
    await expect(loadDefaultMacOSAdapters({ platform: 'linux' })).rejects.toThrow('requires macOS');
    await expect(loadDefaultMacOSAdapters({ platform: 'darwin', moduleUrl: new URL('./missing-native-adapter.mjs', import.meta.url) })).rejects.toThrow('native macOS capture adapter unavailable');
  });

  test('the real wake lock pins caffeinate to the running process and detaches it', () => {
    const calls = []; const child = { unref: () => calls.push('unref') };
    const spawnImplementation = (command, arguments_, spawnOptions) => { calls.push({ command, arguments_, spawnOptions }); return child; };
    const result = createRealWakeLock({ spawn: spawnImplementation, pid: 4242 });
    expect(result).toBe(child);
    expect(calls).toEqual([
      { command: '/usr/bin/caffeinate', arguments_: ['-d', '-i', '-s', '-u', '-w', '4242'], spawnOptions: { stdio: 'ignore' } },
      'unref',
    ]);
  });
});

const contract = { subjects: ['dunton'], samples: ['fresh-launch','address-entry','tab-close','download'], forbiddenProcessMarkers: ['agent'], forbiddenIpcMarkers: ['lease'], forbiddenNetworkHosts: ['model.test'] };
const digest = 'a'.repeat(64);
const inputBindings = () => {
  const file = (path) => ({ path, bytes: 1, sha256: digest });
  const tools = ['bun','codesign','lsof','node','osascript','ps','screencapture','shasum','swVers','swift','tar','uname','xcodebuild'].sort().map((name) => ({ name, ...file(`/usr/bin/${name}`), version: null }));
  const canonicalArgv = argv();
  return { argvSha256: createHash('sha256').update(canonicalJson(canonicalArgv)).digest('hex'), contractSha256: digest, harnessSha256: { 'capture-browse.mjs': digest, 'lib.mjs': digest, 'verdict.mjs': digest }, netLogAnalyzerSha256: digest, inputEvidenceSha256: { duntonApplicationEvidence: digest }, hostEvidence: { swVers: 'x', uname: 'x', bun: 'x', node: 'x', xcodebuild: 'x', codesign: 'x', osascript: 'x', swift: 'x', ps: 'x', lsof: 'x', screencapture: 'x', shasum: 'x', tar: 'x' }, canonical: { argv: canonicalArgv, contract: file('/contract.json'), harness: ['/capture-browse.mjs','/lib.mjs','/verdict.mjs'].sort().map(file), analyzer: file('/analyzer.mjs'), inputs: [{ id: 'dunton-application', ...file('/application.json') }], tools } };
};
const identity = (subject) => ({ pid: 22, ppid: 1, pgid: 22, sid: 22, start: `start-${subject}`, executable: `/${subject}`, executableRealpath: `/${subject}`, executableSha256: digest });
const finalizedOutput = () => {
  const fixtureUrls = { address_entry: 'https://fixture.test/page', download: 'https://fixture.test/file' };
  const at = (subject, value) => ({ wall: `2026-09-02T18:17:${String((subject === 'dunton' ? 30 : 0) + value).padStart(2, '0')}.000Z`, monotonic_ns: String((subject === 'dunton' ? 1_000 : 0) + value) });
  const state = (subject, sample) => ({ active_target_id: `${subject}-target`, target_observations: [{ target_id: `${subject}-target`, session_id: `${subject}-session`, type: 'page', url: `https://fixture.test/${sample}`, title: sample, visibility: 'visible', active: true }], url: `https://fixture.test/${sample}`, title: sample, history: { current_index: 0, entries: [{ id: 0, url: `https://fixture.test/${sample}`, title: sample, transition_type: 'typed' }] }, downloads: null });
  const runs = contract.subjects.map((subject, subjectIndex) => {
    const run_id = subjectIndex ? 'b'.repeat(64) : digest;
    const samples = contract.samples.map((sample, sequence) => {
      const started = at(subject, sequence * 2 + 1); const completed = at(subject, sequence * 2 + 2);
      return { sequence, sample, transaction_id: createHash('sha256').update(canonicalJson({ run_id, sequence, sample })).digest('hex'), action_started_at: sequence ? started : null, observation_started_at: sequence ? null : started, evidence_completed_at: completed, journal_record_sha256: digest, geometry_member_sha256: digest, screenshot_member_sha256: digest, accessibility_member_sha256: digest };
    });
    return { run_id, subject, started_at: samples[0].observation_started_at.wall, completed_at: samples.at(-1).evidence_completed_at.wall, samples };
  });
  const journals = Object.fromEntries(runs.map((run) => [run.subject, run.samples.map((sample) => {
    const root = identity(run.subject); const binding = { root_pid: root.pid, process_start: at(run.subject, 0).wall, executable_path: root.executable, executable_sha256: digest, ppid: root.ppid, pgid: root.pgid, sid: root.sid, frontmost_pid: root.pid, cg_window_id: 7, cg_window_owner_pid: root.pid };
    const stepBinding = { pid: root.pid, start: binding.process_start, executable: root.executable, executable_sha256: digest, sid: root.sid, frontmost_pid: root.pid, cg_window_id: 7, cg_window_owner_pid: root.pid };
    const definitions = { 'address-entry': [['key-chord',{ modifiers: ['command'], key: 'l' }],['insert-text',{ text: fixtureUrls.address_entry }],['key-press',{ key: 'return' }]], 'tab-close': [['key-chord',{ modifiers: ['control'], key: 'tab' }],['key-chord',{ modifiers: ['command'], key: 'w' }]], download: [['key-chord',{ modifiers: ['command'], key: 'l' }],['insert-text',{ text: fixtureUrls.download }],['key-press',{ key: 'return' }]] };
    const action = sample.sequence === 0 ? null : { id: sample.sample, steps: definitions[sample.sample].map(([kind, input], step_index) => ({ step_index, kind, input, pre_step_at: { ...sample.action_started_at, monotonic_ns: String(BigInt(sample.action_started_at.monotonic_ns) + BigInt(step_index * 2)) }, binding: stepBinding, executed_at: { ...sample.action_started_at, monotonic_ns: String(BigInt(sample.action_started_at.monotonic_ns) + BigInt(step_index * 2 + 1)) }, result: 'dispatched', action_id: sample.sample, sample: sample.sample, transaction_id: sample.transaction_id })) };
    const member = (folder, extension) => ({ path: `subjects/${run.subject}/${folder}/${sample.sequence}.${extension}`, bytes: 1, sha256: digest });
    const download = sample.sample === 'download' ? { realpath: `/private/raw/${run.subject}/downloads/file`, bytes: 1, sha256: digest, copied_member: { path: `subjects/${run.subject}/downloads/${sample.sequence}/file`, bytes: 1, sha256: digest } } : null;
    const after = state(run.subject, sample.sample); const target_observations = after.target_observations.map((target) => ({ ...target, domains: ['Page','Runtime'] }));
    const events = sample.sample === 'download' ? [{ guid: 'download-guid', url: fixtureUrls.download, suggested_filename: 'file', state: 'completed', received_bytes: 1, total_bytes: 1 }] : [];
    const row = { schema: 'dunton-browser-native-action/v1', run_id: run.run_id, transaction_id: sample.transaction_id, sequence: sample.sequence, sample: sample.sample, observed_at: sample.evidence_completed_at.wall, action_started_at: sample.action_started_at, observation_started_at: sample.observation_started_at, evidence_completed_at: sample.evidence_completed_at, subject: run.subject, binding, action, cdp: { browser_websocket: 'ws://127.0.0.1/devtools/browser/test', domains: ['Browser','Page','Runtime','Target'], target_observations }, before: sample.sequence ? state(run.subject, contract.samples[sample.sequence - 1]) : { status: 'not-launched', root_pid: null, target_observations: [] }, effect: { events, intermediate_states: sample.sample === 'tab-close' ? [{ after_step: 0, state: state(run.subject, sample.sample) }] : [], download }, after, capture: { geometry_member: member('geometry','json'), screenshot_member: member('screens','png'), accessibility_member: member('accessibility','json') } };
    sample.journal_record_sha256 = createHash('sha256').update(canonicalJson(row)).digest('hex'); return row;
  })]));
  const cumulative = Object.fromEntries(runs.map((run) => { const root = identity(run.subject); const processRoot = { pid: root.pid, ppid: 1, pgid: root.pid, sid: root.pid, start: at(run.subject, 0).wall, executable: root.executable, executable_sha256: digest }; return [run.subject, { processes: [{ schema: 'dunton-browser-process-sample/v1', run_id: run.run_id, subject: run.subject, sequence: 0, observed_at: at(run.subject, 1).wall, root: processRoot, rows: [{ ...processRoot, command: root.executable, first_seen_sequence: 0, last_seen_sequence: 0 }] }], ipc: { schema: 'dunton-browser-ipc-observation/v1', subject: run.subject, endpoints: [], forbidden_matches: [] }, network: { schema: 'dunton-browser-network-observation/v1', subject: run.subject, destinations: [], forbidden_matches: [] }, authority: { schema: 'dunton-browser-authority-observation/v1', subject: run.subject, authorities: ['runtime','agent-gateway','browser-lease-store'].map((name) => ({ name, observer: 'none', status: 'not-provable', observations: [] })) }, account_gate: { schema: 'dunton-browser-account-gate-observation/v1', subject: run.subject, observer: 'none', status: 'not-provable', observations: [] } }]; }));
  const members = ['host.json', ...runs.flatMap((run) => run.samples.flatMap((sample) => [...[['geometry','json'],['screens','png'],['accessibility','json']].map(([folder, extension]) => `subjects/${run.subject}/${folder}/${sample.sequence}.${extension}`), ...(sample.sample === 'download' ? [`subjects/${run.subject}/downloads/${sample.sequence}/file`] : [])]))].sort().map((path) => ({ path, kind: path.endsWith('.png') ? 'png' : path.includes('/downloads/') ? 'binary' : 'json', bytes: 1, sha256: digest }));
  const manifest = { schema: 'dunton-browser-browse-raw-manifest/v1', members, runs, canonical_payload_sha256: createHash('sha256').update(canonicalJson({ members, runs })).digest('hex') };
  const file = (path) => ({ path, bytes: 1, sha256: digest });
  const host = { schema: 'dunton-browser-browse-host/v1', captured_at: at('dunton', 0).wall, invocation: { argv: argv(), cwd: '/repo', environment: ['LANG','LC_ALL','PATH'].map((name) => ({ name, value: '' })) }, contract: file('/contract.json'), harness: ['/capture-browse.mjs','/lib.mjs','/verdict.mjs'].sort().map(file), analyzer: file('/analyzer.mjs'), inputs: [{ id: 'dunton-application', ...file('/application.json') }], tools: ['bun','codesign','lsof','node','osascript','ps','screencapture','shasum','swVers','swift','tar','uname','xcodebuild'].sort().map((name) => ({ name, ...file(`/usr/bin/${name}`), version: null })) };
  const manifestBinding = file('/private/raw/manifest.json'); const capture = { schema: 'dunton-browser-browse-capture/v1', captured_at: at('dunton', 29).wall, contract: file('/contract.json'), archive: { path: '/evidence/raw/archive.tar', bytes: 1, sha256: digest, manifest: manifestBinding }, host: file('/private/raw/host.json'), subjects: runs.map((run) => ({ id: run.subject, run_id: run.run_id, started_at: run.started_at, completed_at: run.completed_at, evidence_prefix: `subjects/${run.subject}`, bundle_before_sha256: digest, bundle_after_sha256: digest, sample_count: contract.samples.length })), assertions: ['raw-archive-complete','bundle-stable','teardown-complete'].map((id) => ({ id, status: 'pass', evidence_sha256: digest })) };
  return { manifest, journals, fixtureUrls, cumulative, host, capture, manifestBinding };
};
const dependencies = (mutate = {}) => {
  const events = []; let clock = 0;
  const call = (name) => { events.push(name); return ++clock; };
  return { events,
    pathInfo: async (path) => ({ exists: !path.includes('/private/raw') && !path.includes('/evidence/capture.json'), type: path.endsWith('.app') ? 'directory' : 'file', symlink: false, realpath: path }),
    canonicalizeInputs: async () => (call('inputs'), inputBindings()),
    verifyApp: async (subject, phase) => (call(`verify:${subject}:${phase}`), { subject, executableSha256: digest, treeSha256: digest, signature: 'valid' }),
    createPrivateRoot: async (subject, kind) => (call(`root:${subject}:${kind}`), { path: `/private/raw/${subject}/${kind}`, mode: 0o700 }),
    beginTransaction: async (subject, sample, sequence) => { const sampleStartedAt = call(`begin:${subject}:${sample}`); return { id: `${subject}:${sequence}`, runId: `${subject}:run`, subject, sample, sequence, sampleStartedAt, actionStartedAt: sample === 'fresh-launch' ? null : sampleStartedAt }; },
    launch: async (subject) => (call(`launch:${subject}`), identity(subject)),
    capturePrelaunch: async (subject, transaction) => ({ subject, transactionId: transaction.id, browserRunning: false }),
    inspectGui: async (subject, sample, process, transaction) => { const observedAt = call(`inspect:${subject}:${sample}`); return { id: `${transaction.id}:receipt`, subject, sample, sequence: transaction.sequence, transactionId: transaction.id, observedAt, identity: identity(subject), frontmostPid: identity(subject).pid, window: { id: 7, ownerPid: identity(subject).pid } }; },
    dispatch: async (subject, sample, receipt, transaction, hooks = {}) => { const startedAt = call(`dispatch:${subject}:${sample}`); const intermediate = sample === 'tab-close' ? await hooks.afterStep?.(0) : null; return { id: `${transaction.id}:execution`, subject, sample, sequence: transaction.sequence, transactionId: transaction.id, action: sample, step: sample, input: sample, result: 'completed', receiptId: receipt.id, startedAt, completedAt: call(`dispatch-complete:${subject}:${sample}`), receipt, intermediate }; },
    observeTargets: async (subject, sample, process, transaction) => { const observedAt = call(`targets:${subject}:${sample}`); return [{ subject, sample, sequence: transaction.sequence, transactionId: transaction.id, observationSequence: 0, observedAt, targetId: `${subject}-${sample}`, sessionId: `${subject}-${sample}-session`, visible: true, active: true, domains: ['Page','Runtime'] }]; },
    captureAfterState: async (subject, sample) => (call(`state:${subject}:${sample}`), { subject, sample }),
    captureIntermediate: async (subject, sample) => (call(`intermediate:${subject}:${sample}`), { kind: 'tab-close', closed: true }),
    captureGeometry: async (subject, sample) => (call(`geometry:${subject}:${sample}`), { subject, sample }),
    captureScreenshot: async (subject, sample) => (call(`screenshot:${subject}:${sample}`), { subject, sample }),
    captureAccessibility: async (subject, sample) => (call(`accessibility:${subject}:${sample}`), { subject, sample }),
    proveDownload: async (subject) => (call(`download:${subject}`), { realpath: `/private/raw/${subject}/downloads/file`, sha256: digest, size: 5, copySha256: digest }),
    completeTransaction: async (transaction) => ({ ...transaction, evidenceCompletedAt: call(`complete:${transaction.sample}`) }),
    collectCumulativeEvidence: async (subject) => (call(`cumulative:${subject}`), { processes: [], services: [], ipc: [], network: [], accountGate: { status: 'not-provable', observer: null }, authority: {} }),
    requestBrowserClose: async (subject) => call(`close:${subject}`), teardown: async (subject) => ({ survivors: [], exitedAt: call(`teardown:${subject}`) }),
    closeHandles: async (subject) => ({ listenerSurvivors: [], fixtureSurvivors: [], rawHandleSurvivors: [], closedAt: call(`handles:${subject}`) }), readNetLog: async (subject) => ({ subject, parsedAt: call(`netlog:${subject}`) }),
    finalizeRaw: async () => (call('finalize'), finalizedOutput()), publish: async (packet) => (call('publish'), packet),
    ...mutate,
  };
};

describe('capture lifecycle', () => {
  test('launches through setsid/execve semantics and verifies the isolated root', async () => {
    let invocation; let observations = 0;
    const executable = await realpath(process.execPath);
    const expected = { ...identity('dunton'), executable, executableRealpath: executable };
    const observed = await launchInNewSession(executable, ['--flag'], {
      spawnProcess: (command, args, options) => (invocation = { command, args, options }, { pid: expected.pid }),
      waitForSpawn: async () => {}, observeIdentity: async (pid) => {
        expect(pid).toBe(expected.pid);
        return ++observations === 1 ? { ...expected, executableRealpath: '/usr/bin/python3' } : expected;
      },
    });
    expect(observed).toEqual(expected);
    expect(observations).toBe(2);
    expect(invocation.command).toBe('/usr/bin/python3');
    expect(invocation.args.join(' ')).toContain('setsid');
    expect(invocation.args.join(' ')).toContain('execv');
    expect(invocation.options.detached).toBe(false);
  });

  test('treats a zombie or vanished process as not live, so teardown never revalidates or signals it', async () => {
    const read = (stat) => async () => stat;
    expect(await isLiveProcess(12, read('Z+\n'))).toBe(false);
    expect(await isLiveProcess(12, read(''))).toBe(false);
    expect(await isLiveProcess(12, async () => { throw new Error('/bin/ps exited 1'); })).toBe(false);
    expect(await isLiveProcess(12, read('S+\n'))).toBe(true);
  });

  test('terminates owned processes deepest-first by PID after revalidating every signal', async () => {
    const root = identity('dunton');
    const helper = { ...root, pid: 12, ppid: root.pid, start: 'helper', executable: '/helper', executableRealpath: '/helper', executableSha256: 'helper' };
    const alive = new Set([root.pid, helper.pid]); const signals = []; const observed = [];
    await terminateOwnedProcesses([root, helper], {
      observeIdentity: async (expected) => (observed.push(expected.pid), { ...expected }),
      signalPid: async (pid, signal) => { signals.push([pid, signal]); alive.delete(pid); },
      isAlive: async (pid) => alive.has(pid),
      waitAfterTerm: async () => {},
    });
    expect(signals).toEqual([[helper.pid, 'SIGTERM'], [root.pid, 'SIGTERM']]);
    expect(observed).toEqual([helper.pid, root.pid]);
  });

  test('treats a helper that exits between the liveness check and the identity read as already gone, but still fails on a live unidentifiable one', async () => {
    const root = identity('dunton'); const helper = { ...root, pid: 12, ppid: root.pid, start: 'helper' };
    const signals = []; let liveChecks = 0;
    await terminateOwnedProcesses([root, helper], {
      observeIdentity: async (expected) => { if (expected.pid === helper.pid) throw new Error('process session authority unavailable'); return { ...expected }; },
      signalPid: async (pid) => { signals.push(pid); },
      isAlive: async (pid) => pid === root.pid ? signals.length === 0 : ++liveChecks === 1,
      waitAfterTerm: async () => {},
    });
    expect(signals).toEqual([root.pid]);
    await expect(terminateOwnedProcesses([helper], { observeIdentity: async () => { throw new Error('process session authority unavailable'); }, signalPid: async () => {}, isAlive: async () => true, waitAfterTerm: async () => {} })).rejects.toThrow('process session authority unavailable');
  });

  test('accepts an owned helper reparented only after its recorded parent is dead', async () => {
    const root = identity('dunton'); const helper = { ...root, pid: 12, ppid: root.pid, start: 'helper' };
    const alive = new Set([helper.pid]); const signals = [];
    await terminateOwnedProcesses([root, helper], { observeIdentity: async () => ({ ...helper, ppid: 1 }), signalPid: async (pid) => { signals.push(pid); alive.delete(pid); }, isAlive: async (pid) => alive.has(pid), waitAfterTerm: async () => {} });
    expect(signals).toEqual([helper.pid]);
  });

  test('waits boundedly for an identity-checked SIGKILL victim to be reaped', async () => {
    const root = identity('dunton'); const signals = []; let killed = false; let killPolls = 0;
    await terminateOwnedProcesses([root], {
      observeIdentity: async () => ({ ...root }),
      signalPid: async (_pid, signal) => { signals.push(signal); if (signal === 'SIGKILL') killed = true; },
      isAlive: async () => !killed || killPolls++ === 0,
      waitAfterTerm: async () => {}, waitAfterKill: async () => {},
    });
    expect(signals).toEqual(['SIGTERM', 'SIGKILL']);
    expect(killPolls).toBe(2);
  });

  test('captures the single dunton subject with atomic samples and publishes last', async () => {
    const deps = dependencies(); const packet = await captureBrowse({ argv: argv(), contract, repositoryRoot: '/repo', dependencies: deps });
    expect(packet.subjects.map(({ id }) => id)).toEqual(contract.subjects);
    expect(packet.subjects.every(({ sample_count }) => sample_count === contract.samples.length)).toBe(true);
    expect(deps.events.indexOf('handles:dunton')).toBeLessThan(deps.events.indexOf('netlog:dunton'));
    expect(deps.events.at(-1)).toBe('publish');
  });

  test('allows a target session to persist within one run', async () => {
    const deps = dependencies({ observeTargets: async (subject, sample, process, transaction) => [{ subject, sample, sequence: transaction.sequence, transactionId: transaction.id, observationSequence: 0, observedAt: transaction.sampleStartedAt + 100, targetId: `${subject}-target`, sessionId: `${subject}-session`, visible: true, active: true, domains: ['Page','Runtime'] }] });
    await expect(captureBrowse({ argv: argv(), contract, repositoryRoot: '/repo', dependencies: deps })).resolves.toBeDefined();
  });

  test('rejects the removed legacy lifecycle and requires closed finalized output', async () => {
    await expect(captureBrowse({ argv: argv(), contract, repositoryRoot: '/repo', dependencies: dependencies({ finalizeRaw: undefined }) })).rejects.toThrow('finalizeRaw adapter is required');
  });

  test('rejects an unbound finalized host and never publishes it', async () => {
    const deps = dependencies({ finalizeRaw: async () => ({ ...finalizedOutput(), host: undefined }) });
    await expect(captureBrowse({ argv: argv(), contract, repositoryRoot: '/repo', dependencies: deps })).rejects.toThrow('host record');
    expect(deps.events).not.toContain('publish');
  });

  test('closes listeners and fixtures even when teardown throws during failure cleanup, so a failed capture cannot hang', async () => {
    const deps = dependencies({ captureScreenshot: async () => { throw new Error('capture failed'); }, teardown: async () => { throw new Error('teardown exploded'); } });
    await expect(captureBrowse({ argv: argv(), contract, repositoryRoot: '/repo', dependencies: deps })).rejects.toThrow('teardown exploded');
    expect(deps.events).toContain('handles:dunton');
    expect(deps.events).not.toContain('publish');
  });

  test('never finalizes or publishes before teardown handles close successfully', async () => {
    const deps = dependencies({ closeHandles: async () => ({ listenerSurvivors: [1], fixtureSurvivors: [], rawHandleSurvivors: [], closedAt: 99 }) });
    await expect(captureBrowse({ argv: argv(), contract, repositoryRoot: '/repo', dependencies: deps })).rejects.toThrow('listener/fixture survivor');
    expect(deps.events).not.toContain('finalize');
    expect(deps.events).not.toContain('publish');
  });

  test.each([
    ['launch', { launch: async () => { throw new Error('launch failed'); } }],
    ['CDP observation', { observeTargets: async () => { throw new Error('CDP failed'); } }],
    ['evidence capture', { captureScreenshot: async () => { throw new Error('capture failed'); } }],
    ['finalization', { finalizeRaw: async () => { throw new Error('finalize failed'); } }],
  ])('cleans all owned resources and never publishes after %s failure', async (_label, mutation) => {
    const deps = dependencies(mutation);
    await expect(captureBrowse({ argv: argv(), contract, repositoryRoot: '/repo', dependencies: deps })).rejects.toThrow();
    expect(deps.events).not.toContain('publish');
    expect(deps.events.filter((event) => event.startsWith('teardown:')).length).toBeGreaterThan(0);
    expect(deps.events.filter((event) => event.startsWith('handles:')).length).toBe(deps.events.filter((event) => event.startsWith('teardown:')).length);
  });

  test.each([
    ['incomplete named bindings', { canonicalizeInputs: async () => { const bindings = inputBindings(); delete bindings.hostEvidence.tar; return bindings; } }, 'canonical input bindings'],
    ['mismatched canonical input evidence', { canonicalizeInputs: async () => { const bindings = inputBindings(); bindings.canonical.inputs[0].id = 'wrong-input-id'; return bindings; } }, 'canonical input evidence mismatch'],
    ['non-isolated process identity', { launch: async (subject) => ({ ...identity(subject), sid: 99 }) }, 'isolated process group'],
    ['frontmost mismatch', { inspectGui: async (subject) => ({ identity: identity(subject), frontmostPid: 99, window: { id: 7, ownerPid: identity(subject).pid } }) }, 'frontmost PID mismatch'],
    ['window owner mismatch', { inspectGui: async (subject) => ({ identity: identity(subject), frontmostPid: identity(subject).pid, window: { id: 7, ownerPid: 99 } }) }, 'CGWindow owner mismatch'],
    ['stale identity receipt', { inspectGui: async (subject) => ({ identity: { ...identity(subject), start: 'stale' }, frontmostPid: identity(subject).pid, window: { id: 7, ownerPid: identity(subject).pid } }) }, 'process identity mismatch: start'],
    ['wrong transaction start nullability', { beginTransaction: async (subject, sample, sequence) => ({ id: `${subject}:${sequence}`, runId: `${subject}:run`, subject, sample, sequence, sampleStartedAt: sequence + 1, actionStartedAt: null }) }, 'invalid or nonmonotonic transaction'],
    ['nonmonotonic transaction completion', { completeTransaction: async (transaction) => ({ ...transaction, evidenceCompletedAt: transaction.sampleStartedAt }) }, 'incomplete or nonmonotonic journal'],
    ['omitted step receipt', { inspectGui: async (subject, sample, process, transaction) => ({ identity: identity(subject), frontmostPid: identity(subject).pid, window: { id: 7, ownerPid: identity(subject).pid }, subject, sample, sequence: transaction.sequence, transactionId: transaction.id, observedAt: transaction.actionStartedAt }) }, 'step receipt'],
    ['wrong action cross-link', { dispatch: async (subject, sample, receipt, transaction) => ({ id: 'x', subject, sample, sequence: transaction.sequence, transactionId: transaction.id, action: 'other', step: sample, input: sample, result: 'completed', receiptId: receipt.id, startedAt: receipt.observedAt, completedAt: receipt.observedAt, receipt }) }, 'action binding'],
    ['omitted targets', { observeTargets: async () => [] }, 'target observations omitted'],
    ['misbound active observation', { observeTargets: async (subject, sample, process, transaction) => [{ subject, sample, sequence: transaction.sequence, transactionId: transaction.id, observationSequence: 0, observedAt: 999, targetId: 'x', sessionId: 's', visible: true, active: false, domains: ['Page','Runtime'] }] }, 'target observation'],
    ['missing tab-close intermediate', { captureIntermediate: async () => null }, 'tab-close intermediate'],
    ['unbound target', { observeTargets: async () => [{ targetId: 'x', sessionId: 's', visible: true, active: true, domains: ['Page'] }] }, 'missing CDP domain'],
    ['forbidden process', { collectCumulativeEvidence: async () => ({ processes: ['Agent worker'], services: [], ipc: [], network: [], accountGate: { status: 'not-provable', observer: null }, authority: {} }) }, 'forbidden process'],
    ['invalid account claim', { collectCumulativeEvidence: async () => ({ processes: [], services: [], ipc: [], network: [], accountGate: { status: 'observed', observer: null }, authority: {} }) }, 'invalid account-gate'],
    ['process survivor', { teardown: async () => ({ survivors: [44] }) }, 'process survivor'],
    ['listener survivor', { closeHandles: async () => ({ listenerSurvivors: [1], fixtureSurvivors: [], rawHandleSurvivors: [], closedAt: 99 }) }, 'listener/fixture survivor'],
    ['NetLog before exit', { readNetLog: async (subject) => ({ subject, parsedAt: 0 }) }, 'NetLog read before exit'],
    ['download escape', { proveDownload: async () => ({ realpath: '/outside/file', sha256: digest, size: 1, copySha256: digest }) }, 'download realpath'],
    ['download copy mismatch', { proveDownload: async (subject) => ({ realpath: `/private/raw/${subject}/downloads/file`, sha256: digest, size: 1, copySha256: 'b'.repeat(64) }) }, 'download archive hash'],
    ['omitted finalized CDP observations', { finalizeRaw: async () => { const output = finalizedOutput(); delete output.journals['dunton'][0].cdp.target_observations; return output; } }, 'journal CDP'],
    ['misbound finalized download member', { finalizeRaw: async () => { const output = finalizedOutput(); output.journals['dunton'].find(({ sample }) => sample === 'download').effect.download.copied_member.sha256 = 'b'.repeat(64); return output; } }, 'download copied member'],
    ['unarchived authority observation', { finalizeRaw: async () => { const output = finalizedOutput(); output.cumulative['dunton'].authority.authorities[0].observations.push({ sequence: 0, reference_path: 'subjects/dunton/missing.json', bytes: 1, sha256: digest }); return output; } }, 'authority observation/manifest mismatch'],
    ['invalid finalized raw manifest', { finalizeRaw: async () => ({ ...finalizedOutput(), manifest: {} }) }, 'raw manifest'],
  ])('rejects %s', async (_label, mutation, message) => {
    await expect(captureBrowse({ argv: argv(), contract, repositoryRoot: '/repo', dependencies: dependencies(mutation) })).rejects.toThrow(message);
  });
});
