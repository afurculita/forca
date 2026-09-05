import { relative, resolve, sep } from 'node:path';
import { dirname, parse } from 'node:path';
import { lstat, readFile, realpath, stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { assertClosed, canonicalJson, sha256File } from './lib.mjs';
import { assertProcessIdentity, forbiddenMatches } from './lib.mjs';

const OPTIONS = new Map([
  ['--dunton-app', 'duntonApp'],
  ['--dunton-application-evidence', 'duntonApplicationEvidence'],
  ['--raw-parent', 'rawParent'],
  ['--capture-evidence', 'captureEvidence'],
]);

const moduleDirectory = dirname(fileURLToPath(import.meta.url));

// macOS idle-lock timers (display sleep, then "require password") do not reset on the
// synthetic CGEventPostToPid input the native helper sends, so a real multi-minute capture
// can run into a locked screen mid-sample. `-w <pid>` pins the assertion to this process so
// it self-releases on exit, success or failure, with no separate teardown call needed.
export function createRealWakeLock({ spawn: spawnImplementation = spawn, pid = process.pid } = {}) {
  const child = spawnImplementation('/usr/bin/caffeinate', ['-d', '-i', '-s', '-u', '-w', String(pid)], { stdio: 'ignore' });
  child.unref();
  return child;
}

export async function loadDefaultMacOSAdapters({ platform = process.platform, moduleUrl = new URL('./native/macos-capture.mjs', import.meta.url) } = {}) {
  if (platform !== 'darwin') throw new Error('Browse capture requires macOS');
  let implementation;
  try { implementation = await import(moduleUrl.href); }
  catch (error) { if (error?.code === 'ERR_MODULE_NOT_FOUND') throw new Error('native macOS capture adapter unavailable', { cause: error }); throw error; }
  if (typeof implementation.createMacOSCaptureAdapters !== 'function') throw new Error('native macOS capture adapter does not export createMacOSCaptureAdapters');
  const adapters = await implementation.createMacOSCaptureAdapters({ spawnWakeLock: () => createRealWakeLock() });
  if (!adapters || typeof adapters !== 'object') throw new Error('native macOS capture adapter returned invalid dependencies');
  return adapters;
}

export async function runCaptureCli({ argv = process.argv.slice(2), contract, repositoryRoot = resolve(moduleDirectory, '../../../../../..'), dependencies, loadAdapters = loadDefaultMacOSAdapters } = {}) {
  const loadedContract = contract ?? JSON.parse(await readFile(resolve(moduleDirectory, 'contract.json'), 'utf8'));
  const loadedDependencies = dependencies ?? await loadAdapters();
  return await captureBrowse({ argv, contract: loadedContract, repositoryRoot, dependencies: loadedDependencies });
}

export function parseCaptureArgs(argv) {
  if (!Array.isArray(argv) || argv.length !== OPTIONS.size * 2) throw new Error('capture requires exactly four option/value pairs');
  const parsed = {};
  for (let index = 0; index < argv.length; index += 2) {
    const option = argv[index]; const key = OPTIONS.get(option); const value = argv[index + 1];
    if (!key) throw new Error(`unknown option: ${option}`);
    if (Object.hasOwn(parsed, key)) throw new Error(`repeated option: ${option}`);
    if (typeof value !== 'string' || !value.startsWith('/') || resolve(value) !== value) throw new Error(`${option} must be an absolute canonical path`);
    parsed[key] = value;
  }
  for (const [option, key] of OPTIONS) if (!Object.hasOwn(parsed, key)) throw new Error(`missing option: ${option}`);
  if (new Set(Object.values(parsed)).size !== OPTIONS.size) throw new Error('capture paths must be distinct');
  return parsed;
}

async function nativePathInfo(path) {
  let current = path; let ancestorSymlink = false;
  while (current !== parse(current).root) {
    try { if ((await lstat(current)).isSymbolicLink()) ancestorSymlink = true; }
    catch (error) { if (error?.code !== 'ENOENT') throw error; }
    current = dirname(current);
  }
  try {
    const stat = await lstat(path);
    return { exists: true, type: stat.isDirectory() ? 'directory' : stat.isFile() ? 'file' : 'other', symlink: stat.isSymbolicLink() || ancestorSymlink, realpath: await realpath(path) };
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
    return { exists: false, symlink: ancestorSymlink };
  }
}

const outside = (root, path) => { const child = relative(root, path); return child === '..' || child.startsWith(`..${sep}`); };

export async function validateInputPaths(paths, repositoryRoot, pathInfo = nativePathInfo) {
  const existing = [['duntonApp','directory'], ['duntonApplicationEvidence','file']];
  const canonical = new Set();
  for (const [key, type] of existing) {
    const info = await pathInfo(paths[key]);
    if (info?.symlink) throw new Error(`${key} must not contain a symlink`);
    if (!info?.exists || info.type !== type) throw new Error(`${key} must be an existing ${type}`);
    if (info.realpath !== paths[key]) throw new Error(`${key} must not contain a symlink`);
    if (canonical.has(info.realpath)) throw new Error('capture paths must not reuse filesystem objects');
    canonical.add(info.realpath);
  }
  for (const key of ['rawParent', 'captureEvidence']) {
    const info = await pathInfo(paths[key]);
    if (info?.exists) throw new Error(`${key} must be new`);
    if (info?.symlink) throw new Error(`${key} must not contain a symlink`);
  }
  if (!outside(resolve(repositoryRoot), paths.rawParent)) throw new Error('rawParent must be outside repository');
  if (!outside(paths.rawParent, paths.captureEvidence)) throw new Error('captureEvidence must be outside rawParent');
  return paths;
}

export async function terminateOwnedProcesses(identities, adapters = {}) {
  if (!Array.isArray(identities)) throw new Error('owned process identities omitted');
  const byPid = new Map(identities.map((item) => [item.pid, { ...item }]));
  const depth = (item) => { let value = 0; let cursor = item; const seen = new Set(); while (byPid.has(cursor.ppid) && !seen.has(cursor.ppid)) { seen.add(cursor.ppid); value += 1; cursor = byPid.get(cursor.ppid); } return value; };
  const ordered = [...byPid.values()].sort((left, right) => depth(right) - depth(left) || right.pid - left.pid);
  const signal = async (expected, name) => {
    if (!(await isAlive(expected.pid))) return;
    let observed;
    try { observed = await observeIdentity(expected); }
    catch (error) { if (await isAlive(expected.pid)) throw error; return; } // it exited on its own between the liveness check and the identity read (normal after Browser.close)
    if (observed?.ppid !== expected.ppid && byPid.has(expected.ppid) && !(await isAlive(expected.ppid))) expected.ppid = observed.ppid;
    assertProcessIdentity(expected, observed);
    await signalPid(expected.pid, name);
  };
  const observeIdentity = adapters.observeIdentity ?? ((expected) => observeNativeIdentity(expected.pid));
  const signalPid = adapters.signalPid ?? ((pid, name) => process.kill(pid, name));
  const isAlive = adapters.isAlive ?? ((pid) => isLiveProcess(pid));
  const waitAfterKill = adapters.waitAfterKill ?? ((milliseconds) => new Promise((done) => setTimeout(done, milliseconds)));
  for (const item of ordered) await signal(item, 'SIGTERM');
  await (adapters.waitAfterTerm ?? ((milliseconds) => new Promise((done) => setTimeout(done, milliseconds))))(1_000);
  for (const item of ordered) if (await isAlive(item.pid)) await signal(item, 'SIGKILL');
  let remaining = [];
  for (let attempt = 0; attempt < 100; attempt += 1) {
    remaining = [];
    for (const item of ordered) if (await isAlive(item.pid)) remaining.push(item.pid);
    if (!remaining.length) break;
    await waitAfterKill(20);
  }
  if (remaining.length) throw new Error(`process survivor: ${remaining.join(',')}`);
  return { survivors: [] };
}

const waitForSpawn = (child) => new Promise((resolveSpawn, rejectSpawn) => { child.once('spawn', resolveSpawn); child.once('error', rejectSpawn); });
const collect = (command, args) => new Promise((resolveRun, rejectRun) => {
  const child = spawn(command, args, { stdio: ['ignore','pipe','pipe'] }); let stdout = ''; let stderr = '';
  child.stdout.setEncoding('utf8'); child.stderr.setEncoding('utf8'); child.stdout.on('data', (chunk) => { stdout += chunk; }); child.stderr.on('data', (chunk) => { stderr += chunk; });
  child.once('error', rejectRun); child.once('close', (code) => code === 0 ? resolveRun(stdout) : rejectRun(new Error(stderr.trim() || `${command} exited ${code}`)));
});

const nativeToolNames = { swVers: 'sw_vers' };
const nativeVersionArgs = { swVers: [], uname: ['-a'], bun: ['--version'], node: ['--version'], xcodebuild: ['-version'], codesign: ['--version'], osascript: ['-e', 'return version of AppleScript'], swift: ['--version'], ps: [], lsof: ['-v'], screencapture: [], shasum: ['--version'], tar: ['--version'] };
const nativeFileBinding = async (path) => ({ path: await realpath(path), bytes: (await stat(path)).size, sha256: await sha256File(path) });
const resolveNativeTool = async (name) => (await collect('/usr/bin/which', [nativeToolNames[name] ?? name])).trim();
const nativeToolVersion = async (name, path) => {
  const args = nativeVersionArgs[name];
  if (!args?.length && !['swVers','uname','ps','screencapture'].includes(name)) return null;
  if (name === 'ps' || name === 'screencapture') return null;
  return (await collect(path, args)).trim() || null;
};

export async function createCanonicalHostRecord(input, adapters = {}) {
  const fileBinding = adapters.fileBinding ?? nativeFileBinding;
  const resolveTool = adapters.resolveTool ?? resolveNativeTool;
  const toolVersion = adapters.toolVersion ?? nativeToolVersion;
  if (!Array.isArray(input.harnessPaths) || !Array.isArray(input.inputs)) throw new Error('host binding inputs omitted');
  const bind = async (path) => await fileBinding(path);
  const tools = [];
  for (const name of [...HOST_BINDINGS].sort()) { const path = await resolveTool(name); const binding = await bind(path); tools.push({ name, ...binding, version: await toolVersion(name, path) }); }
  const host = {
    schema: 'dunton-browser-browse-host/v1', captured_at: input.capturedAt,
    invocation: { argv: input.argv, cwd: input.cwd, environment: ['LANG','LC_ALL','PATH'].map((name) => ({ name, value: input.environment[name] ?? '' })) },
    contract: await bind(input.contractPath),
    harness: await Promise.all([...input.harnessPaths].sort().map(bind)),
    analyzer: await bind(input.analyzerPath),
    inputs: await Promise.all(input.inputs.map(async ({ id, path }) => ({ id, ...await bind(path) }))), tools,
  };
  return validateHostRecord(host);
}

// kill(pid, 0) reports a zombie as alive, but a zombie has no session, a parenthesized ps command name, and nothing to signal.
export async function isLiveProcess(pid, read = collect) {
  const stat = (await read('/bin/ps', ['-p', String(pid), '-o', 'stat=']).catch(() => '')).trim();
  return stat !== '' && !stat.startsWith('Z');
}

export async function observeNativeIdentity(pid) {
  const output = (await collect('/bin/ps', ['-p', String(pid), '-o', 'pid=,ppid=,pgid=,sess=,lstart=,comm='])).trim();
  const fields = output.match(/^(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+((?:\S+\s+){4}\S+)\s+(.+)$/);
  if (!fields) throw new Error('native process identity unavailable');
  const executable = fields[6]; const executableRealpath = await realpath(executable);
  return { pid: Number(fields[1]), ppid: Number(fields[2]), pgid: Number(fields[3]), sid: Number(fields[4]), start: fields[5], executable, executableRealpath, executableSha256: await sha256File(executableRealpath) };
}

export async function launchInNewSession(executable, arguments_ = [], adapters = {}) {
  const python = 'import os,sys;os.setsid();os.execv(sys.argv[1],sys.argv[1:])';
  const spawnProcess = adapters.spawnProcess ?? spawn;
  const child = spawnProcess('/usr/bin/python3', ['-c', python, executable, ...arguments_], { detached: false, stdio: 'ignore' });
  await (adapters.waitForSpawn ?? waitForSpawn)(child);
  const observeIdentity = adapters.observeIdentity ?? observeNativeIdentity;
  let identity; let confirmed = false; let lastError;
  for (let attempt = 0; attempt < 100; attempt += 1) { try { identity = await observeIdentity(child.pid); if (identity.executableRealpath === await realpath(executable)) { confirmed = true; break; } } catch (error) { lastError = error; } await new Promise((done) => setTimeout(done, 20)); }
  if (!confirmed) throw lastError ?? new Error('native process identity unavailable');
  assertRootIdentity(identity);
  return identity;
}

const required = (value, message) => { if (!value) throw new Error(message); return value; };
const HASH = /^[a-f0-9]{64}$/;
const RFC3339 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
const HOST_BINDINGS = ['swVers','uname','bun','node','xcodebuild','codesign','osascript','swift','ps','lsof','screencapture','shasum','tar'];

const positiveInteger = (value) => Number.isSafeInteger(value) && value > 0;
const ordered = (values) => values.every((value, index) => index === 0 || values[index - 1] < value);
const assertString = (value, label, empty = false) => { if (typeof value !== 'string' || (!empty && value.length === 0)) throw new Error(`invalid ${label}`); };

export function validateTimepoint(value) {
  assertClosed(value, ['wall','monotonic_ns'], 'timepoint');
  if (!RFC3339.test(value.wall) || !Number.isFinite(Date.parse(value.wall)) || !/^(?:0|[1-9]\d*)$/.test(value.monotonic_ns)) throw new Error('invalid timepoint');
  return value;
}

const compareTimepoint = (left, right) => BigInt(left.monotonic_ns) < BigInt(right.monotonic_ns) ? -1 : BigInt(left.monotonic_ns) > BigInt(right.monotonic_ns) ? 1 : 0;

export function validateBrowserState(state) {
  assertClosed(state, ['active_target_id','target_observations','url','title','history','downloads'], 'browser state');
  assertString(state.active_target_id, 'active target'); assertString(state.url, 'state URL', true); assertString(state.title, 'state title', true);
  if (!Array.isArray(state.target_observations) || state.target_observations.length === 0) throw new Error('invalid browser state targets');
  const targets = new Set(); const sessions = new Set();
  for (const row of state.target_observations) {
    assertClosed(row, ['target_id','session_id','type','url','title','visibility','active'], 'target observation');
    for (const key of ['target_id','session_id','type']) assertString(row[key], `target ${key}`);
    for (const key of ['url','title']) assertString(row[key], `target ${key}`, true);
    if (!['visible','hidden','prerender'].includes(row.visibility) || typeof row.active !== 'boolean' || targets.has(row.target_id) || sessions.has(row.session_id)) throw new Error('invalid browser state targets');
    targets.add(row.target_id); sessions.add(row.session_id);
  }
  if (!ordered(state.target_observations.map(({ target_id }) => target_id)) || state.target_observations.filter((row) => row.type === 'page' && row.visibility === 'visible' && row.active).length !== 1) throw new Error('invalid browser state targets');
  const active = state.target_observations.find((row) => row.target_id === state.active_target_id);
  if (!active || !active.active || active.url !== state.url || active.title !== state.title) throw new Error('invalid browser state active target');
  assertClosed(state.history, ['current_index','entries'], 'history');
  if (!Number.isSafeInteger(state.history.current_index) || state.history.current_index < 0 || !Array.isArray(state.history.entries) || state.history.current_index >= state.history.entries.length) throw new Error('invalid browser history');
  const entryIds = new Set();
  for (const entry of state.history.entries) { assertClosed(entry, ['id','url','title','transition_type'], 'history entry'); if (!Number.isSafeInteger(entry.id) || entry.id < 0 || entryIds.has(entry.id)) throw new Error('invalid browser history'); entryIds.add(entry.id); for (const key of ['url','title','transition_type']) assertString(entry[key], `history ${key}`, key !== 'transition_type'); }
  if (state.downloads !== null) validateDownloads(state.downloads);
  return state;
}

function validateDownloads(downloads) {
  assertClosed(downloads, ['items'], 'downloads state');
  if (!Array.isArray(downloads.items) || !ordered(downloads.items.map(({ guid }) => guid))) throw new Error('invalid downloads state');
  for (const item of downloads.items) {
    assertClosed(item, ['guid','file_name','url','state','received_bytes','total_bytes','evidence'], 'download item');
    if (item.state !== 'complete' || !positiveInteger(item.received_bytes) || item.received_bytes !== item.total_bytes) throw new Error('invalid download item');
    for (const key of ['guid','file_name','url']) assertString(item[key], `download ${key}`);
    assertClosed(item.evidence, ['member_path','bytes','sha256'], 'download evidence');
    if (!/^(?!\/)(?!.*(?:^|\/)\.\.(?:\/|$)).+/.test(item.evidence.member_path) || !positiveInteger(item.evidence.bytes) || item.evidence.bytes !== item.total_bytes || !HASH.test(item.evidence.sha256)) throw new Error('invalid download evidence');
  }
}

const ACTION_STEPS = {
  'address-entry': [['key-chord',{ modifiers: ['command'], key: 'l' }],['insert-text',null],['key-press',{ key: 'return' }]],
  back: [['key-chord',{ modifiers: ['command'], key: '[' }]], forward: [['key-chord',{ modifiers: ['command'], key: ']' }]], reload: [['key-chord',{ modifiers: ['command'], key: 'r' }]],
  'tab-open': [['key-chord',{ modifiers: ['command'], key: 't' }]], 'tab-switch': [['key-chord',{ modifiers: ['control'], key: 'tab' }]], 'tab-close': [['key-chord',{ modifiers: ['control'], key: 'tab' }],['key-chord',{ modifiers: ['command'], key: 'w' }]],
  download: [['key-chord',{ modifiers: ['command'], key: 'l' }],['insert-text',null],['key-press',{ key: 'return' }]], downloads: [['key-chord',{ modifiers: ['command'], key: 'l' }],['insert-text',{ text: 'chrome://downloads/' }],['key-press',{ key: 'return' }]], extensions: [['key-chord',{ modifiers: ['command'], key: 'l' }],['insert-text',{ text: 'chrome://extensions/' }],['key-press',{ key: 'return' }]], settings: [['key-chord',{ modifiers: ['command'], key: ',' }]],
};

const validateFileBinding = (binding, label, versioned = false) => {
  assertClosed(binding, versioned ? ['path','bytes','sha256','version'] : ['path','bytes','sha256'], label);
  if (typeof binding.path !== 'string' || resolve(binding.path) !== binding.path || !positiveInteger(binding.bytes) || !HASH.test(binding.sha256) || (versioned && binding.version !== null && typeof binding.version !== 'string')) throw new Error(`invalid ${label}`);
};

export function validateHostRecord(host) {
  assertClosed(host, ['schema','captured_at','invocation','contract','harness','analyzer','inputs','tools'], 'host record');
  if (host.schema !== 'dunton-browser-browse-host/v1' || !RFC3339.test(host.captured_at)) throw new Error('invalid host record');
  assertClosed(host.invocation, ['argv','cwd','environment'], 'host invocation');
  if (!Array.isArray(host.invocation.argv) || !host.invocation.argv.length || host.invocation.argv.some((value) => typeof value !== 'string' || !value) || resolve(host.invocation.cwd) !== host.invocation.cwd) throw new Error('invalid host invocation');
  if (!Array.isArray(host.invocation.environment) || JSON.stringify(host.invocation.environment.map(({ name }) => name)) !== JSON.stringify(['LANG','LC_ALL','PATH'])) throw new Error('invalid host environment');
  for (const variable of host.invocation.environment) { assertClosed(variable, ['name','value'], 'host environment variable'); if (typeof variable.value !== 'string') throw new Error('invalid host environment'); }
  validateFileBinding(host.contract, 'contract binding'); validateFileBinding(host.analyzer, 'analyzer binding');
  if (!Array.isArray(host.harness) || !host.harness.length || !ordered(host.harness.map(({ path }) => path))) throw new Error('invalid harness bindings');
  host.harness.forEach((binding) => validateFileBinding(binding, 'harness binding'));
  if (!Array.isArray(host.inputs) || JSON.stringify(host.inputs.map(({ id }) => id)) !== JSON.stringify(['dunton-application'])) throw new Error('invalid input bindings');
  host.inputs.forEach((input) => { assertClosed(input, ['id','path','bytes','sha256'], 'input binding'); validateFileBinding({ path: input.path, bytes: input.bytes, sha256: input.sha256 }, 'input binding'); });
  if (!Array.isArray(host.tools) || JSON.stringify(host.tools.map(({ name }) => name)) !== JSON.stringify([...HOST_BINDINGS].sort())) throw new Error('invalid tool bindings');
  host.tools.forEach((tool) => { assertClosed(tool, ['name','path','bytes','sha256','version'], 'tool binding'); validateFileBinding({ path: tool.path, bytes: tool.bytes, sha256: tool.sha256, version: tool.version }, 'tool binding', true); });
  return host;
}

export function validateNativeAction(action, sample, transactionId, fixtureUrls = null) {
  assertClosed(action, ['id','steps'], 'native action');
  const expected = ACTION_STEPS[sample];
  if (action.id !== sample || !expected || !Array.isArray(action.steps) || action.steps.length !== expected.length) throw new Error('invalid native action');
  action.steps.forEach((step, index) => {
    assertClosed(step, ['step_index','kind','input','pre_step_at','binding','executed_at','result','action_id','sample','transaction_id'], 'step receipt');
    if (step.step_index !== index || step.kind !== expected[index][0] || step.result !== 'dispatched' || step.action_id !== sample || step.sample !== sample || step.transaction_id !== transactionId || !HASH.test(transactionId)) throw new Error('invalid step receipt');
    validateTimepoint(step.pre_step_at); validateTimepoint(step.executed_at);
    if (compareTimepoint(step.pre_step_at, step.executed_at) > 0 || (index && compareTimepoint(action.steps[index - 1].executed_at, step.pre_step_at) >= 0)) throw new Error('misordered step receipt');
    assertClosed(step.binding, ['pid','start','executable','executable_sha256','sid','frontmost_pid','cg_window_id','cg_window_owner_pid'], 'step binding');
    const binding = step.binding;
    if (![binding.pid,binding.sid,binding.frontmost_pid,binding.cg_window_id,binding.cg_window_owner_pid].every(positiveInteger) || !RFC3339.test(binding.start) || resolve(binding.executable) !== binding.executable || !HASH.test(binding.executable_sha256) || binding.pid !== binding.frontmost_pid || binding.pid !== binding.cg_window_owner_pid) throw new Error('invalid step binding');
    const shape = step.kind === 'key-chord' ? ['modifiers','key'] : step.kind === 'insert-text' ? ['text'] : ['key']; assertClosed(step.input, shape, 'step input');
    if (step.kind === 'insert-text') {
      assertString(step.input.text, 'insert text');
      const expectedText = sample === 'address-entry' ? fixtureUrls?.address_entry : sample === 'download' ? fixtureUrls?.download : expected[index][1]?.text;
      if (expectedText !== undefined && step.input.text !== expectedText) throw new Error('insert text must equal exact fixture URL');
    }
    else if (canonicalJson(step.input) !== canonicalJson(expected[index][1])) throw new Error('invalid step input');
  });
  return action;
}

export function validateJournalRecord(row, contract, fixtureUrls) {
  assertClosed(row, ['schema','run_id','transaction_id','sequence','sample','observed_at','action_started_at','observation_started_at','evidence_completed_at','subject','binding','action','cdp','before','effect','after','capture'], 'journal record');
  if (row.schema !== 'dunton-browser-native-action/v1' || !HASH.test(row.run_id) || !Number.isSafeInteger(row.sequence) || row.sequence < 0 || contract.samples[row.sequence] !== row.sample || !contract.subjects.includes(row.subject) || !RFC3339.test(row.observed_at) || row.transaction_id !== hashCanonical({ run_id: row.run_id, sequence: row.sequence, sample: row.sample })) throw new Error('invalid journal binding');
  const fresh = row.sample === 'fresh-launch'; const started = fresh ? row.observation_started_at : row.action_started_at;
  if (fresh ? row.action_started_at !== null || !started || row.action !== null : row.observation_started_at !== null || !started || !row.action) throw new Error('invalid journal start/action nullability');
  validateTimepoint(started); validateTimepoint(row.evidence_completed_at);
  if (compareTimepoint(started, row.evidence_completed_at) > 0) throw new Error('invalid journal timing');
  assertClosed(row.binding, ['root_pid','process_start','executable_path','executable_sha256','ppid','pgid','sid','frontmost_pid','cg_window_id','cg_window_owner_pid'], 'journal binding');
  const binding = row.binding;
  if (![binding.root_pid,binding.pgid,binding.sid,binding.frontmost_pid,binding.cg_window_id,binding.cg_window_owner_pid].every(positiveInteger) || !Number.isSafeInteger(binding.ppid) || binding.ppid < 0 || !RFC3339.test(binding.process_start) || resolve(binding.executable_path) !== binding.executable_path || !HASH.test(binding.executable_sha256) || binding.root_pid !== binding.pgid || binding.root_pid !== binding.sid || binding.root_pid !== binding.frontmost_pid || binding.root_pid !== binding.cg_window_owner_pid) throw new Error('invalid journal binding');
  if (!fresh) { validateNativeAction(row.action, row.sample, row.transaction_id, fixtureUrls); if (compareTimepoint(row.action_started_at, row.action.steps[0].pre_step_at) !== 0) throw new Error('journal/action timing mismatch'); }
  else { assertClosed(row.before, ['status','root_pid','target_observations'], 'prelaunch state'); if (row.before.status !== 'not-launched' || row.before.root_pid !== null || !Array.isArray(row.before.target_observations) || row.before.target_observations.length) throw new Error('browser state used as fresh prelaunch'); }
  if (!fresh) validateBrowserState(row.before); validateBrowserState(row.after);
  assertClosed(row.cdp, ['browser_websocket','domains','target_observations'], 'journal CDP');
  if (typeof row.cdp.browser_websocket !== 'string' || !Array.isArray(row.cdp.domains) || !ordered(row.cdp.domains) || row.cdp.domains.some((domain) => !['Browser','Page','Runtime','Target'].includes(domain))) throw new Error('invalid journal CDP');
  if (!Array.isArray(row.cdp.target_observations) || !row.cdp.target_observations.length || !ordered(row.cdp.target_observations.map(({ target_id }) => target_id))) throw new Error('invalid journal CDP target observations');
  for (const target of row.cdp.target_observations) { assertClosed(target, ['target_id','session_id','type','url','title','visibility','active','domains'], 'journal CDP target'); if (!Array.isArray(target.domains) || !target.domains.includes('Page') || !target.domains.includes('Runtime')) throw new Error('invalid journal CDP target domains'); }
  if (canonicalJson(row.cdp.target_observations.map(({ domains: _domains, ...target }) => target)) !== canonicalJson(row.after.target_observations)) throw new Error('journal CDP/after-state mismatch');
  assertClosed(row.effect, ['events','intermediate_states','download'], 'journal effect');
  if (!Array.isArray(row.effect.events) || !Array.isArray(row.effect.intermediate_states) || (row.sample !== 'tab-close' && row.effect.intermediate_states.length) || (row.sample === 'tab-close' && (row.effect.intermediate_states.length !== 1 || row.effect.intermediate_states[0].after_step !== 0))) throw new Error('invalid intermediate state');
  if (row.sample === 'download') {
    if (row.effect.events.length !== 1) throw new Error('missing download event');
    const event = row.effect.events[0]; assertClosed(event, ['guid','url','suggested_filename','state','received_bytes','total_bytes'], 'download event');
    if (!event.guid || event.url !== fixtureUrls.download || !event.suggested_filename || event.state !== 'completed' || !positiveInteger(event.received_bytes) || event.received_bytes !== event.total_bytes) throw new Error('invalid download event');
  } else {
    let priorEvent;
    for (const [ordinal,event] of row.effect.events.entries()) {
      assertClosed(event, ['ordinal','method','target_id','session_id','sample','observed_at','params'], 'lifecycle event');
      assertClosed(event.params, ['frame_id','loader_id','name','timestamp'], 'lifecycle event params');
      validateTimepoint(event.observed_at);
      const active=row.after.target_observations.find(({target_id})=>target_id===row.after.active_target_id);
      if (event.ordinal!==ordinal||event.method!=='Page.lifecycleEvent'||event.target_id!==active?.target_id||event.session_id!==active?.session_id||event.sample!==row.sample||!['init','DOMContentLoaded','load'].includes(event.params.name)||!event.params.frame_id||!event.params.loader_id||!Number.isFinite(event.params.timestamp)||compareTimepoint(started,event.observed_at)>0||compareTimepoint(event.observed_at,row.evidence_completed_at)>0||(priorEvent&&compareTimepoint(priorEvent,event.observed_at)>=0)) throw new Error('invalid lifecycle event');
      priorEvent=event.observed_at;
    }
  }
  for (const intermediate of row.effect.intermediate_states) { assertClosed(intermediate, ['after_step','state'], 'intermediate state'); validateBrowserState(intermediate.state); }
  if (row.sample !== 'download') { if (row.effect.download !== null) throw new Error('unexpected download effect'); }
  else {
    const download = row.effect.download; assertClosed(download, ['realpath','bytes','sha256','copied_member'], 'download effect');
    if (resolve(download.realpath) !== download.realpath || !positiveInteger(download.bytes) || !HASH.test(download.sha256)) throw new Error('invalid download effect');
    assertClosed(download.copied_member, ['path','bytes','sha256'], 'download copied member');
    if (!safeMemberPath(download.copied_member.path) || download.copied_member.bytes !== download.bytes || download.copied_member.sha256 !== download.sha256) throw new Error('invalid download copied member');
  }
  assertClosed(row.capture, ['geometry_member','screenshot_member','accessibility_member'], 'journal capture');
  for (const [name, reference] of Object.entries(row.capture)) { assertClosed(reference, ['path','bytes','sha256'], name); if (!safeMemberPath(reference.path) || !positiveInteger(reference.bytes) || !HASH.test(reference.sha256)) throw new Error('invalid journal capture binding'); }
  return row;
}

function assertInputBindings(bindings) {
  const hashes = [bindings?.argvSha256, bindings?.contractSha256, bindings?.netLogAnalyzerSha256,
    bindings?.inputEvidenceSha256?.duntonApplicationEvidence];
  if (hashes.some((hash) => !HASH.test(hash ?? ''))) throw new Error('incomplete canonical input bindings');
  for (const name of ['capture-browse.mjs','lib.mjs','verdict.mjs']) if (!HASH.test(bindings?.harnessSha256?.[name] ?? '')) throw new Error('incomplete canonical input bindings');
  for (const name of HOST_BINDINGS) if (typeof bindings?.hostEvidence?.[name] !== 'string' || bindings.hostEvidence[name].length === 0) throw new Error('incomplete canonical input bindings');
  assertClosed(bindings.canonical, ['argv','contract','harness','analyzer','inputs','tools'], 'canonical input records');
  if (!Array.isArray(bindings.canonical.argv) || hashCanonical(bindings.canonical.argv) !== bindings.argvSha256) throw new Error('canonical argv binding mismatch');
  validateFileBinding(bindings.canonical.contract, 'canonical contract'); validateFileBinding(bindings.canonical.analyzer, 'canonical analyzer');
  if (bindings.canonical.contract.sha256 !== bindings.contractSha256 || bindings.canonical.analyzer.sha256 !== bindings.netLogAnalyzerSha256) throw new Error('canonical input digest mismatch');
  if (!Array.isArray(bindings.canonical.harness) || !Array.isArray(bindings.canonical.inputs) || !Array.isArray(bindings.canonical.tools)) throw new Error('incomplete canonical input records');
  bindings.canonical.harness.forEach((item) => validateFileBinding(item, 'canonical harness')); bindings.canonical.inputs.forEach((item) => validateFileBinding({ path: item.path, bytes: item.bytes, sha256: item.sha256 }, 'canonical input')); bindings.canonical.tools.forEach((item) => validateFileBinding({ path: item.path, bytes: item.bytes, sha256: item.sha256, version: item.version }, 'canonical tool', true));
  for (const item of bindings.canonical.harness) if (bindings.harnessSha256[item.path.split('/').at(-1)] !== item.sha256) throw new Error('canonical harness digest mismatch');
  if (bindings.canonical.inputs[0]?.id !== 'dunton-application' || bindings.canonical.inputs[0].sha256 !== bindings.inputEvidenceSha256.duntonApplicationEvidence) throw new Error('canonical input evidence mismatch');
  if (JSON.stringify(bindings.canonical.tools.map(({ name }) => name)) !== JSON.stringify([...HOST_BINDINGS].sort())) throw new Error('canonical tool binding mismatch');
}

function assertRootIdentity(identity) {
  required(identity && Number.isSafeInteger(identity.pid), 'invalid root process identity');
  assertProcessIdentity(identity, identity);
  if (identity.pid !== identity.pgid || identity.pid !== identity.sid) throw new Error('browser root must own an isolated process group and session');
}

function assertGuiBinding(binding, identity, transaction) {
  required(binding?.identity, 'missing immediate GUI identity');
  assertProcessIdentity(identity, binding.identity);
  if (binding.frontmostPid !== identity.pid) throw new Error('frontmost PID mismatch');
  if (!Number.isSafeInteger(binding.window?.id) || binding.window.ownerPid !== identity.pid) throw new Error('CGWindow owner mismatch');
  if (binding.subject !== transaction.subject || binding.sample !== transaction.sample || binding.sequence !== transaction.sequence || binding.transactionId !== transaction.id || typeof binding.id !== 'string' || !Number.isFinite(binding.observedAt) || binding.observedAt < transaction.actionStartedAt) throw new Error('stale-bound or misordered step receipt');
}

function assertTargetObservations(subject, observations, seenTargets, seenSessions, transaction, earliestObservation) {
  if (!Array.isArray(observations) || observations.length === 0) throw new Error('target observations omitted');
  const localTargets = new Set(); const localSessions = new Set();
  for (let index = 0; index < observations.length; index += 1) { const item = observations[index];
    if (!item || typeof item.targetId !== 'string' || typeof item.sessionId !== 'string' || typeof item.visible !== 'boolean' || typeof item.active !== 'boolean') throw new Error('target observation is unbound or inconsistent');
    if (!Array.isArray(item.domains) || !item.domains.includes('Page') || !item.domains.includes('Runtime')) throw new Error('target observation missing CDP domain');
    if (item.subject !== subject || item.sample !== transaction.sample || item.sequence !== transaction.sequence || item.transactionId !== transaction.id || item.observationSequence !== index || !Number.isFinite(item.observedAt) || item.observedAt < earliestObservation) throw new Error('target observation is unbound or inconsistent');
    if (localTargets.has(item.targetId) || localSessions.has(item.sessionId)) throw new Error('duplicate target/session observation');
    if ((seenTargets.has(item.targetId) && (seenTargets.get(item.targetId).subject !== subject || seenTargets.get(item.targetId).sessionId !== item.sessionId)) || (seenSessions.has(item.sessionId) && (seenSessions.get(item.sessionId).subject !== subject || seenSessions.get(item.sessionId).targetId !== item.targetId))) throw new Error('reused CDP target/session');
    if (item.active && !item.visible) throw new Error('target observation is unbound or inconsistent');
    localTargets.add(item.targetId); localSessions.add(item.sessionId);
    seenTargets.set(item.targetId, { subject, sessionId: item.sessionId }); seenSessions.set(item.sessionId, { subject, targetId: item.targetId });
  }
  if (observations.filter((item) => item.active && item.visible).length !== 1) throw new Error('target observation is unbound or inconsistent');
}

function assertCumulative(evidence, contract) {
  required(evidence && Array.isArray(evidence.processes) && Array.isArray(evidence.services) && Array.isArray(evidence.ipc) && Array.isArray(evidence.network), 'incomplete cumulative evidence');
  if (forbiddenMatches([...evidence.processes, ...evidence.services], contract.forbiddenProcessMarkers ?? []).length) throw new Error('forbidden process/service evidence');
  if (forbiddenMatches(evidence.ipc, contract.forbiddenIpcMarkers ?? []).length) throw new Error('forbidden IPC evidence');
  if (forbiddenMatches(evidence.network, contract.forbiddenNetworkHosts ?? []).length) throw new Error('forbidden network evidence');
  const gate = evidence.accountGate;
  if (!gate || !['observed','not-provable'].includes(gate.status) || (gate.status === 'observed') !== (typeof gate.observer === 'string' && gate.observer.length > 0)) throw new Error('invalid account-gate claim');
}

const safeMemberPath = (value) => typeof value === 'string' && value.length > 0 && !value.startsWith('/') && !value.split('/').includes('..');
const hashCanonical = (value) => createHash('sha256').update(canonicalJson(value)).digest('hex');
const validateReference = (value, label) => {
  assertClosed(value, ['sequence','reference_path','bytes','sha256'], label);
  if (!Number.isSafeInteger(value.sequence) || value.sequence < 0 || !safeMemberPath(value.reference_path) || !positiveInteger(value.bytes) || !HASH.test(value.sha256)) throw new Error(`invalid ${label}`);
};

export function validateCumulativeEvidence(value, contract, subject) {
  assertClosed(value, ['processes','ipc','network','authority','account_gate'], 'cumulative evidence');
  if (!Array.isArray(value.processes) || value.processes.length === 0) throw new Error('invalid process records');
  let priorRows = new Map();
  for (const record of value.processes) {
    assertClosed(record, ['schema','run_id','subject','sequence','observed_at','root','rows'], 'process record');
    if (record.schema !== 'dunton-browser-process-sample/v1' || !HASH.test(record.run_id) || record.subject !== subject || !Number.isSafeInteger(record.sequence) || record.sequence < 0 || !RFC3339.test(record.observed_at) || !Array.isArray(record.rows)) throw new Error('invalid process record');
    assertClosed(record.root, ['pid','ppid','pgid','sid','start','executable','executable_sha256'], 'process root');
    const root = record.root;
    if (!positiveInteger(root.pid) || !Number.isSafeInteger(root.ppid) || root.ppid < 0 || !positiveInteger(root.pgid) || !positiveInteger(root.sid) || !RFC3339.test(root.start) || resolve(root.executable) !== root.executable || !HASH.test(root.executable_sha256) || root.pid !== root.pgid || root.pid !== root.sid) throw new Error('invalid process root');
    if (!ordered(record.rows.map(({ pid }) => pid))) throw new Error('invalid process rows');
    const current = new Map();
    for (const row of record.rows) {
      assertClosed(row, ['pid','ppid','pgid','sid','start','executable','executable_sha256','command','first_seen_sequence','last_seen_sequence'], 'process row');
      if (!positiveInteger(row.pid) || !Number.isSafeInteger(row.ppid) || row.ppid < 0 || row.pgid !== root.pgid || row.sid !== root.sid || !RFC3339.test(row.start) || resolve(row.executable) !== row.executable || !HASH.test(row.executable_sha256) || typeof row.command !== 'string' || !Number.isSafeInteger(row.first_seen_sequence) || !Number.isSafeInteger(row.last_seen_sequence) || row.first_seen_sequence < 0 || row.first_seen_sequence > row.last_seen_sequence || row.last_seen_sequence !== record.sequence) throw new Error('invalid process row');
      current.set(row.pid, row);
    }
    if (!current.has(root.pid) || [...priorRows].some(([pid, row]) => !current.has(pid) || ['ppid','pgid','sid','start','executable','executable_sha256','first_seen_sequence'].some((key) => current.get(pid)[key] !== row[key]))) throw new Error('non-cumulative process records');
    priorRows = current;
  }
  assertClosed(value.ipc, ['schema','subject','endpoints','forbidden_matches'], 'IPC record');
  if (value.ipc.schema !== 'dunton-browser-ipc-observation/v1' || value.ipc.subject !== subject || !Array.isArray(value.ipc.endpoints) || !Array.isArray(value.ipc.forbidden_matches)) throw new Error('invalid IPC record');
  value.ipc.endpoints.forEach((row) => { assertClosed(row, ['transport','owner_pid','local_address','local_port','path','state','first_seen_sequence'], 'IPC endpoint'); if (!['unix','tcp4','tcp6'].includes(row.transport) || !positiveInteger(row.owner_pid) || typeof row.local_address !== 'string' || row.state !== 'listen' || !Number.isSafeInteger(row.first_seen_sequence) || row.first_seen_sequence < 0 || (row.transport === 'unix' ? row.local_port !== null || resolve(row.path) !== row.path : !Number.isSafeInteger(row.local_port) || row.local_port < 0 || row.path !== null)) throw new Error('invalid IPC endpoint'); });
  if (canonicalJson(value.ipc.forbidden_matches) !== canonicalJson(forbiddenMatches(value.ipc.endpoints.map(canonicalJson), contract.forbiddenIpcMarkers ?? []))) throw new Error('forbidden IPC record mismatch');
  assertClosed(value.network, ['schema','subject','destinations','forbidden_matches'], 'network record');
  if (value.network.schema !== 'dunton-browser-network-observation/v1' || value.network.subject !== subject || !Array.isArray(value.network.destinations) || !Array.isArray(value.network.forbidden_matches) || !ordered(value.network.destinations.map(({ event_index }) => event_index))) throw new Error('invalid network record');
  value.network.destinations.forEach((row) => { assertClosed(row, ['event_index','phase','scheme','host','port','classification','raw_event_sha256'], 'network destination'); if (!Number.isSafeInteger(row.event_index) || row.event_index < 0 || !contract.samples.includes(row.phase) || !['loopback-fixture','certificate-or-revocation','other'].includes(row.classification) || !HASH.test(row.raw_event_sha256)) throw new Error('invalid network destination'); });
  if (canonicalJson(value.network.forbidden_matches) !== canonicalJson(forbiddenMatches(value.network.destinations.flatMap((row) => [row.host, `${row.host}:${row.port}`]), contract.forbiddenNetworkHosts ?? []))) throw new Error('forbidden network record mismatch');
  assertClosed(value.authority, ['schema','subject','authorities'], 'authority record');
  if (value.authority.schema !== 'dunton-browser-authority-observation/v1' || value.authority.subject !== subject || JSON.stringify(value.authority.authorities?.map(({ name }) => name)) !== JSON.stringify(['runtime','agent-gateway','browser-lease-store'])) throw new Error('invalid authority record');
  for (const row of value.authority.authorities) { assertClosed(row, ['name','observer','status','observations'], 'authority row'); if (!['owned-process-tree','owned-ipc','authoritative-api','none'].includes(row.observer) || !['observed-absent','observed-present','not-provable'].includes(row.status) || !Array.isArray(row.observations) || ((row.observer === 'none') !== (row.status === 'not-provable')) || (row.status === 'observed-absent' && (row.observer !== 'authoritative-api' || row.observations.length === 0))) throw new Error('invalid authority record'); row.observations.forEach((item) => validateReference(item, 'authority observation')); }
  const gate = value.account_gate; assertClosed(gate, ['schema','subject','observer','status','observations'], 'account-gate record');
  if (gate.schema !== 'dunton-browser-account-gate-observation/v1' || gate.subject !== subject || !['authoritative-api','visible-ui','none'].includes(gate.observer) || !['observed-absent','observed-present','not-provable'].includes(gate.status) || !Array.isArray(gate.observations) || ((gate.observer === 'none') !== (gate.status === 'not-provable')) || (gate.status === 'observed-absent' && (gate.observer !== 'authoritative-api' || gate.observations.length === 0))) throw new Error('invalid account-gate record');
  gate.observations.forEach((item) => validateReference(item, 'account-gate observation'));
  return value;
}

export function validateCompletedRuns(runs, contract) {
  if (!Array.isArray(runs) || JSON.stringify(runs.map(({ subject }) => subject)) !== JSON.stringify(contract.subjects) || new Set(runs.map(({ run_id }) => run_id)).size !== runs.length) throw new Error('invalid completed runs');
  for (const run of runs) {
    assertClosed(run, ['run_id','subject','started_at','completed_at','samples'], 'completed run');
    if (!HASH.test(run.run_id) || !RFC3339.test(run.started_at) || !RFC3339.test(run.completed_at) || Date.parse(run.started_at) > Date.parse(run.completed_at) || JSON.stringify(run.samples?.map(({ sample }) => sample)) !== JSON.stringify(contract.samples)) throw new Error('invalid completed run');
    let prior;
    run.samples.forEach((sample, sequence) => {
      assertClosed(sample, ['sequence','sample','transaction_id','action_started_at','observation_started_at','evidence_completed_at','journal_record_sha256','geometry_member_sha256','screenshot_member_sha256','accessibility_member_sha256'], 'completed sample');
      const launch = sequence === 0; const start = launch ? sample.observation_started_at : sample.action_started_at;
      const expectedTransaction = hashCanonical({ run_id: run.run_id, sequence, sample: sample.sample });
      if (sample.sequence !== sequence || sample.transaction_id !== expectedTransaction || (launch ? sample.action_started_at !== null || !start : sample.observation_started_at !== null || !start)) throw new Error('invalid completed sample start');
      validateTimepoint(start); validateTimepoint(sample.evidence_completed_at);
      if (compareTimepoint(start, sample.evidence_completed_at) > 0 || (prior && compareTimepoint(prior, start) >= 0) || [sample.journal_record_sha256,sample.geometry_member_sha256,sample.screenshot_member_sha256,sample.accessibility_member_sha256].some((hash) => !HASH.test(hash))) throw new Error('invalid completed sample timing/digest');
      prior = sample.evidence_completed_at;
    });
    const firstStart = run.samples[0]?.observation_started_at ?? run.samples[0]?.action_started_at;
    const lastCompleted = run.samples.at(-1)?.evidence_completed_at;
    if (run.started_at !== firstStart?.wall || run.completed_at !== lastCompleted?.wall) throw new Error('completed run timing mismatch');
  }
  if (runs.length===2 && Date.parse(runs[0].completed_at) >= Date.parse(runs[1].started_at)) throw new Error('baseline/candidate run overlap');
  return runs;
}

export function validateRawManifest(manifest, contract) {
  assertClosed(manifest, ['schema','members','runs','canonical_payload_sha256'], 'raw manifest');
  if (manifest.schema !== 'dunton-browser-browse-raw-manifest/v1' || !Array.isArray(manifest.members) || !ordered(manifest.members.map(({ path }) => path))) throw new Error('invalid raw manifest');
  const byPath = new Map();
  for (const member of manifest.members) { assertClosed(member, ['path','kind','bytes','sha256'], 'manifest member'); if (!safeMemberPath(member.path) || member.path === 'manifest.json' || !['json','ndjson','png','netlog','binary'].includes(member.kind) || !positiveInteger(member.bytes) || !HASH.test(member.sha256) || byPath.has(member.path)) throw new Error('invalid manifest member'); byPath.set(member.path, member); }
  validateCompletedRuns(manifest.runs, contract);
  for (const run of manifest.runs) for (const sample of run.samples) for (const [folder, digest] of [['geometry',sample.geometry_member_sha256],['screens',sample.screenshot_member_sha256],['accessibility',sample.accessibility_member_sha256]]) if (byPath.get(`subjects/${run.subject}/${folder}/${sample.sequence}.${folder === 'screens' ? 'png' : 'json'}`)?.sha256 !== digest) throw new Error('manifest/run digest mismatch');
  if (manifest.canonical_payload_sha256 !== hashCanonical({ members: manifest.members, runs: manifest.runs })) throw new Error('manifest payload digest mismatch');
  return manifest;
}

function assertDownload(proof, downloadRoot) {
  const path = required(proof?.realpath, 'download realpath missing');
  const child = relative(downloadRoot, path);
  if (!child || child === '..' || child.startsWith(`..${sep}`) || resolve(path) !== path) throw new Error('download realpath outside isolated root');
  if (!HASH.test(proof.sha256 ?? '') || !positiveInteger(proof.size) || proof.copySha256 !== proof.sha256) throw new Error('download archive hash/size mismatch');
}

export async function captureBrowse({ argv, contract, repositoryRoot, dependencies }) {
  const paths = parseCaptureArgs(argv);
  required(contract?.subjects?.length === 1 && contract.subjects[0] === 'dunton', 'invalid subject order');
  required(Array.isArray(contract.samples) && contract.samples[0] === 'fresh-launch' && contract.samples.includes('tab-close'), 'invalid sample contract');
  const deps = required(dependencies, 'capture dependencies are required');
  await validateInputPaths(paths, repositoryRoot, deps.pathInfo);
  const bindings = await deps.canonicalizeInputs({ paths, repositoryRoot, argv: [...argv], contract });
  assertInputBindings(bindings);
  const runs = []; const seenTargets = new Map(); const seenSessions = new Map();
  for (const subject of contract.subjects) {
    let resourcesOwned = false; let cleanupComplete = false; let identity;
    try {
    const before = await deps.verifyApp(subject, 'before', paths);
    required(before?.subject === subject && before?.signature === 'valid' && HASH.test(before.executableSha256 ?? '') && HASH.test(before.treeSha256 ?? ''), 'application evidence/signature mismatch');
    const roots = {}; const rootPaths = new Set();
    for (const kind of ['profile','downloads']) {
      const root = await deps.createPrivateRoot(subject, kind, paths.rawParent);
      resourcesOwned = true;
      const child = relative(paths.rawParent, root?.path ?? '');
      if (root?.mode !== 0o700 || !child || child === '..' || child.startsWith(`..${sep}`) || rootPaths.has(root.path)) throw new Error('isolated root must be unique, contained, and mode 0700');
      rootPaths.add(root.path);
      roots[kind] = root.path;
    }
    const samples = []; const receiptIds = new Set(); let previousEvidenceCompletedAt = -Infinity;
    for (let sequence = 0; sequence < contract.samples.length; sequence += 1) {
      const sample = contract.samples[sequence];
      const transaction = await deps.beginTransaction(subject, sample, sequence);
      if (transaction?.subject !== subject || transaction?.runId !== `${subject}:run` || transaction?.sample !== sample || transaction?.sequence !== sequence || typeof transaction.id !== 'string' || !Number.isFinite(transaction.sampleStartedAt) || transaction.sampleStartedAt <= previousEvidenceCompletedAt || (sample === 'fresh-launch' ? transaction.actionStartedAt !== null : !Number.isFinite(transaction.actionStartedAt) || transaction.actionStartedAt < transaction.sampleStartedAt)) throw new Error('invalid or nonmonotonic transaction');
      let execution = null; let prelaunch = null;
      if (sample === 'fresh-launch') { prelaunch = await deps.capturePrelaunch(subject, transaction); if (prelaunch?.subject !== subject || prelaunch?.transactionId !== transaction.id || prelaunch.browserRunning !== false) throw new Error('browser state used as fresh prelaunch'); identity = await deps.launch(subject, paths); assertRootIdentity(identity); }
      else {
        const receipt = await deps.inspectGui(subject, sample, identity, transaction); assertGuiBinding(receipt, identity, transaction);
        if (receiptIds.has(receipt.id)) throw new Error('duplicate step receipt'); receiptIds.add(receipt.id);
        execution = await deps.dispatch(subject, sample, receipt, transaction, { afterStep: async (stepIndex) => {
          if (sample !== 'tab-close' || stepIndex !== 0) throw new Error('invalid intermediate capture step');
          return await deps.captureIntermediate(subject, sample, identity);
        } });
        if (execution?.subject !== subject || execution?.sample !== sample || execution?.sequence !== sequence || execution?.transactionId !== transaction.id || execution?.action !== sample || execution?.step !== sample || execution?.input !== sample || execution?.result !== 'completed' || execution?.receiptId !== receipt.id || execution.receipt !== receipt || !Number.isFinite(execution.startedAt) || !Number.isFinite(execution.completedAt) || execution.startedAt < receipt.observedAt || execution.completedAt < execution.startedAt) throw new Error('step receipt/action binding mismatch');
      }
      const targets = await deps.observeTargets(subject, sample, identity, transaction); assertTargetObservations(subject, targets, seenTargets, seenSessions, transaction, execution?.completedAt ?? transaction.sampleStartedAt);
      const afterState = await deps.captureAfterState(subject, sample, identity);
      if (!afterState || afterState.subject !== subject || afterState.sample !== sample || afterState === prelaunch) throw new Error('sample after-state omitted or misbound');
      const intermediate = sample === 'tab-close' ? execution?.intermediate : null;
      if (sample === 'tab-close' && intermediate?.kind !== 'tab-close') throw new Error('missing tab-close intermediate state');
      const geometry = await deps.captureGeometry(subject, sample, identity);
      const screenshot = await deps.captureScreenshot(subject, sample, identity);
      const accessibility = await deps.captureAccessibility(subject, sample, identity);
      for (const [name, artifact] of [['geometry', geometry], ['screenshot', screenshot], ['accessibility', accessibility]]) if (!artifact || artifact.subject !== subject || artifact.sample !== sample) throw new Error(`${name} evidence omitted or misbound`);
      const download = sample === 'download' ? await deps.proveDownload(subject, roots.downloads) : null;
      if (download) assertDownload(download, roots.downloads);
      const completed = await deps.completeTransaction(transaction);
      if (completed?.id !== transaction.id || completed.runId !== transaction.runId || completed.subject !== subject || completed.sample !== sample || completed.sequence !== sequence || completed.sampleStartedAt !== transaction.sampleStartedAt || completed.actionStartedAt !== transaction.actionStartedAt || !(completed.evidenceCompletedAt > transaction.sampleStartedAt) || (execution && completed.evidenceCompletedAt < execution.completedAt)) throw new Error('incomplete or nonmonotonic journal transaction');
      previousEvidenceCompletedAt = completed.evidenceCompletedAt;
      samples.push({ sample, sequence, transaction: completed, prelaunch, execution, targets, afterState, intermediate, geometry, screenshot, accessibility, download });
    }
    const cumulative = await deps.collectCumulativeEvidence(subject, identity); assertCumulative(cumulative, contract);
    await deps.requestBrowserClose(subject, identity); const teardown = await deps.teardown(subject, identity);
    if (!Array.isArray(teardown?.survivors) || teardown.survivors.length || !Number.isFinite(teardown.exitedAt)) throw new Error('process survivor');
    const handles = await deps.closeHandles(subject);
    if (!Array.isArray(handles?.listenerSurvivors) || !Array.isArray(handles?.fixtureSurvivors) || !Array.isArray(handles?.rawHandleSurvivors) || handles.listenerSurvivors.length || handles.fixtureSurvivors.length || handles.rawHandleSurvivors.length) throw new Error('listener/fixture survivor');
    if (!Number.isFinite(handles.closedAt) || handles.closedAt < teardown.exitedAt) throw new Error('raw handles closed before process exit');
    cleanupComplete = true;
    const netLog = await deps.readNetLog(subject);
    if (!Number.isFinite(netLog?.parsedAt) || netLog.parsedAt < handles.closedAt) throw new Error('NetLog read before exit or handles close');
    const after = await deps.verifyApp(subject, 'after', paths);
    if (after?.signature !== 'valid' || JSON.stringify(before) !== JSON.stringify(after)) throw new Error('application changed after capture');
    runs.push({ subject, before, after, samples, cumulative, teardown, handles, netLog });
    } finally {
      if (resourcesOwned && !cleanupComplete) {
        try { await deps.requestBrowserClose(subject, identity); } catch {}
        let handles;
        try {
          const teardown = await deps.teardown(subject, identity);
          if (!Array.isArray(teardown?.survivors) || teardown.survivors.length) throw new Error('process survivor during failure cleanup');
        } finally { handles = await deps.closeHandles(subject); }
        if (!Array.isArray(handles?.listenerSurvivors) || !Array.isArray(handles?.fixtureSurvivors) || !Array.isArray(handles?.rawHandleSurvivors) || handles.listenerSurvivors.length || handles.fixtureSurvivors.length || handles.rawHandleSurvivors.length) throw new Error('listener/fixture survivor during failure cleanup');
      }
    }
  }
  {
    if (typeof deps.finalizeRaw !== 'function') throw new Error('finalizeRaw adapter is required');
    const finalized = await deps.finalizeRaw({ paths, contract, lifecycleRuns: runs, bindings });
    assertClosed(finalized, ['manifest','journals','fixtureUrls','cumulative','host','capture','manifestBinding'], 'finalized capture');
    assertClosed(finalized.fixtureUrls, ['address_entry','download'], 'fixture URLs');
    for (const value of Object.values(finalized.fixtureUrls)) { const url = new URL(value); if (url.protocol !== 'https:' || !url.hostname) throw new Error('invalid fixture URL'); }
    const manifest = validateRawManifest(finalized?.manifest, contract);
    for (const run of manifest.runs) {
      const journal = finalized.journals?.[run.subject];
      if (!Array.isArray(journal) || journal.length !== run.samples.length) throw new Error('raw journal/run mismatch');
      journal.forEach((row, index) => {
        validateJournalRecord(row, contract, finalized.fixtureUrls);
        const sample = run.samples[index];
        if (row.run_id !== run.run_id || row.transaction_id !== sample.transaction_id || row.sequence !== sample.sequence || row.sample !== sample.sample || canonicalJson(row.action_started_at) !== canonicalJson(sample.action_started_at) || canonicalJson(row.observation_started_at) !== canonicalJson(sample.observation_started_at) || canonicalJson(row.evidence_completed_at) !== canonicalJson(sample.evidence_completed_at) || hashCanonical(row) !== sample.journal_record_sha256 || row.capture.geometry_member.sha256 !== sample.geometry_member_sha256 || row.capture.screenshot_member.sha256 !== sample.screenshot_member_sha256 || row.capture.accessibility_member.sha256 !== sample.accessibility_member_sha256) throw new Error('raw journal/run digest mismatch');
        if (row.effect.download) { const member = manifest.members.find(({ path }) => path === row.effect.download.copied_member.path); if (!member || member.bytes !== row.effect.download.bytes || member.sha256 !== row.effect.download.sha256) throw new Error('download effect/manifest mismatch'); }
      });
      validateCumulativeEvidence(finalized.cumulative?.[run.subject], contract, run.subject);
      const references = [...finalized.cumulative[run.subject].authority.authorities.flatMap(({ observations }) => observations), ...finalized.cumulative[run.subject].account_gate.observations];
      for (const reference of references) { const member = manifest.members.find(({ path }) => path === reference.reference_path); if (!member || member.bytes !== reference.bytes || member.sha256 !== reference.sha256) throw new Error('authority observation/manifest mismatch'); }
    }
    validateHostRecord(finalized.host);
    if (hashCanonical(finalized.host.invocation.argv) !== bindings.argvSha256 || canonicalJson(finalized.host.contract) !== canonicalJson(bindings.canonical.contract) || canonicalJson(finalized.host.harness) !== canonicalJson(bindings.canonical.harness) || canonicalJson(finalized.host.analyzer) !== canonicalJson(bindings.canonical.analyzer) || canonicalJson(finalized.host.inputs) !== canonicalJson(bindings.canonical.inputs) || canonicalJson(finalized.host.tools) !== canonicalJson(bindings.canonical.tools)) throw new Error('finalized host/input binding mismatch');
    const packet = finalized.capture;
    assertClosed(packet, ['schema','captured_at','contract','archive','host','subjects','assertions'], 'capture record');
    if (packet.schema !== 'dunton-browser-browse-capture/v1' || !RFC3339.test(packet.captured_at)) throw new Error('invalid capture record');
    validateFileBinding(packet.contract, 'capture contract'); validateFileBinding(packet.host, 'capture host');
    assertClosed(packet.archive, ['path','bytes','sha256','manifest'], 'capture archive'); validateFileBinding({ path: packet.archive.path, bytes: packet.archive.bytes, sha256: packet.archive.sha256 }, 'capture archive'); validateFileBinding(packet.archive.manifest, 'capture manifest');
    validateFileBinding(finalized.manifestBinding, 'finalized manifest binding');
    if (canonicalJson(packet.archive.manifest) !== canonicalJson(finalized.manifestBinding)) throw new Error('capture/manifest digest mismatch');
    if (!Array.isArray(packet.subjects) || packet.subjects.length !== manifest.runs.length) throw new Error('invalid capture subjects');
    packet.subjects.forEach((summary, index) => { assertClosed(summary, ['id','run_id','started_at','completed_at','evidence_prefix','bundle_before_sha256','bundle_after_sha256','sample_count'], 'capture subject'); const run = manifest.runs[index]; if (summary.id !== run.subject || summary.run_id !== run.run_id || summary.started_at !== run.started_at || summary.completed_at !== run.completed_at || summary.evidence_prefix !== `subjects/${run.subject}` || summary.sample_count !== contract.samples.length || !HASH.test(summary.bundle_before_sha256) || !HASH.test(summary.bundle_after_sha256)) throw new Error('capture/run relation mismatch'); });
    if (JSON.stringify(packet.assertions?.map(({ id }) => id)) !== JSON.stringify(['raw-archive-complete','bundle-stable','teardown-complete'])) throw new Error('invalid capture assertions');
    packet.assertions.forEach((assertion) => { assertClosed(assertion, ['id','status','evidence_sha256'], 'capture assertion'); if (assertion.status !== 'pass' || !HASH.test(assertion.evidence_sha256)) throw new Error('capture assertion failed'); });
    await deps.publish(packet, paths.captureEvidence);
    return packet;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  runCaptureCli().catch((error) => {
    process.stderr.write(`capture-browse: ${error instanceof Error ? error.message : String(error)}\n`, () => process.exit(1));
  });
}
