import { X509Certificate, createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createServer as createHttpsServer } from 'node:https';
import { chmod, copyFile, lstat, mkdir, readFile, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isLiveProcess, launchInNewSession, observeNativeIdentity, terminateOwnedProcesses } from '../capture-browse.mjs';
import { assertProcessIdentity, canonicalJson, connectCdp, createArchive, forbiddenMatches, sha256File, treeManifest, verifyArchive } from '../lib.mjs';

const ACTIONS = {
  'address-entry': [['key-chord', { modifiers: ['command'], key: 'l' }], ['insert-text', null], ['key-press', { key: 'return' }]],
  back: [['key-chord', { modifiers: ['command'], key: '[' }]],
  forward: [['key-chord', { modifiers: ['command'], key: ']' }]],
  reload: [['key-chord', { modifiers: ['command'], key: 'r' }]],
  'tab-open': [['key-chord', { modifiers: ['command'], key: 't' }]],
  'tab-switch': [['key-chord', { modifiers: ['control'], key: 'tab' }]],
  'tab-close': [['key-chord', { modifiers: ['control'], key: 'tab' }], ['key-chord', { modifiers: ['command'], key: 'w' }]],
  download: [['key-chord', { modifiers: ['command'], key: 'l' }], ['insert-text', null], ['key-press', { key: 'return' }]],
  downloads: [['key-chord', { modifiers: ['command'], key: 'l' }], ['insert-text', { text: 'chrome://downloads/' }], ['key-press', { key: 'return' }]],
  extensions: [['key-chord', { modifiers: ['command'], key: 'l' }], ['insert-text', { text: 'chrome://extensions/' }], ['key-press', { key: 'return' }]],
  settings: [['key-chord', { modifiers: ['command'], key: ',' }]],
};

const moduleRoot = dirname(fileURLToPath(import.meta.url));
const digest = (value) => createHash('sha256').update(value).digest('hex');
const timepoint = () => ({ wall: new Date().toISOString(), monotonic_ns: process.hrtime.bigint().toString() });

export async function awaitBoundDownload(events, expectedUrl, attempts = 200, wait = (milliseconds) => new Promise((done) => setTimeout(done, milliseconds))) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const willBegin = events.find(({ method, params }) => method === 'Browser.downloadWillBegin' && params?.url === expectedUrl);
    if (willBegin) {
      const progress = events.filter(({ method, params }) => method === 'Browser.downloadProgress' && params?.guid === willBegin.params.guid);
      const canceled = progress.find(({ params }) => params.state === 'canceled');
      if (canceled) throw new Error('bound CDP download was canceled');
      const completed = progress.find(({ params }) => params.state === 'completed');
      if (completed) return { willBegin, completed };
    }
    await wait(25);
  }
  const observed = events.filter(({ method }) => method?.startsWith('Browser.download')).map(({ method, params }) => `${method}:${params?.guid ?? 'no-guid'}:${params?.state ?? 'no-state'}`).join(',') || 'none';
  throw new Error(`bound CDP download completion events unavailable; observed=${observed}`);
}

const collect = async (command, arguments_) => await new Promise((resolveRun, rejectRun) => {
  const child = spawn(command, arguments_, { stdio: ['ignore', 'pipe', 'pipe'] }); let stdout = ''; let stderr = '';
  child.stdout.setEncoding('utf8'); child.stderr.setEncoding('utf8'); child.stdout.on('data', (chunk) => { stdout += chunk; }); child.stderr.on('data', (chunk) => { stderr += chunk; });
  child.once('error', rejectRun); child.once('close', (code) => code === 0 ? resolveRun({ stdout, stderr }) : rejectRun(new Error(stderr.trim() || `${command} exited ${code}`)));
});

const fileBinding = async (path) => { const canonical = await realpath(path); return { path: canonical, bytes: (await stat(canonical)).size, sha256: await sha256File(canonical) }; };
const VERSION_ARGUMENTS = { swVers: [], uname: ['-a'], bun: ['--version'], node: ['--version'], xcodebuild: ['-version'], codesign: null, osascript: ['-e', 'return version of AppleScript'], swift: ['--version'], ps: null, lsof: ['-v'], screencapture: null, shasum: ['--version'], tar: ['--version'] };

async function nativeExecutableForApp(appPath, runCommand) {
  const plist = join(appPath, 'Contents', 'Info.plist');
  const name = (await runCommand('/usr/bin/plutil', ['-extract', 'CFBundleExecutable', 'raw', '-o', '-', plist])).stdout.trim();
  if (!name || name.includes('/')) throw new Error(`CFBundleExecutable missing or invalid in ${appPath}`);
  return await realpath(join(appPath, 'Contents', 'MacOS', name));
}

export function finalizeGeometryAuthorities({ geometry, accessibility, screenshot, binding, activeTargetId, activeSessionId }) {
  const finite = (value) => typeof value === 'number' && Number.isFinite(value);
  const rectangle = (value, label, allowZero = false) => {
    if (!value || !['x', 'y', 'width', 'height'].every((key) => finite(value[key])) || (allowZero ? value.width < 0 || value.height < 0 : value.width <= 0 || value.height <= 0)) throw new Error(`${label} bounds unavailable`);
    return { x: value.x, y: value.y, width: value.width, height: value.height };
  };
  const display = geometry?.display; const window = geometry?.window; const viewport = geometry?.viewport;
  if (typeof display?.id !== 'string' || !finite(display.backing_scale_factor) || display.backing_scale_factor <= 0) throw new Error('display authority unavailable');
  const displayBounds = rectangle(display.frame_points, 'display'); const windowBounds = rectangle(window?.bounds_points, 'window');
  if (!Number.isSafeInteger(window?.id) || !Number.isSafeInteger(window?.owner_pid) || window.id !== binding.cg_window_id || window.owner_pid !== binding.cg_window_owner_pid || window.owner_pid !== binding.root_pid || binding.frontmost_pid !== binding.root_pid) throw new Error('CGWindow binding authority mismatch');
  if (viewport?.target_id !== activeTargetId || viewport?.session_id !== activeSessionId) throw new Error('CDP viewport target/session authority mismatch');
  for (const key of ['inner_width_css_px', 'inner_height_css_px', 'device_pixel_ratio', 'browser_zoom_factor']) if (!finite(viewport?.[key]) || viewport[key] <= 0) throw new Error('CDP viewport authority unavailable');
  if (Math.abs(viewport.device_pixel_ratio - display.backing_scale_factor * viewport.browser_zoom_factor) > 0.000001) throw new Error('display/CDP scale authority mismatch');
  if (!Number.isSafeInteger(screenshot?.pixel_width) || !Number.isSafeInteger(screenshot?.pixel_height) || screenshot.pixel_width <= 0 || screenshot.pixel_height <= 0 || screenshot.window_id !== window.id || screenshot.window_owner_pid !== window.owner_pid || canonicalJson(screenshot.window_bounds_points) !== canonicalJson(windowBounds) || canonicalJson(screenshot.display) !== canonicalJson(display)) throw new Error('screenshot metadata authority unavailable');
  if (screenshot.pixel_width !== Math.round(windowBounds.width * display.backing_scale_factor) || screenshot.pixel_height !== Math.round(windowBounds.height * display.backing_scale_factor)) throw new Error('screenshot/window backing dimensions mismatch');

  const nodes = [];
  const visit = (node, parent_index = null, sibling_index = 0) => {
    if (!node || typeof node.role !== 'string' || !node.role || typeof node.visible !== 'boolean' || !Array.isArray(node.children)) throw new Error('incomplete Accessibility node authority');
    const parent = parent_index === null ? null : nodes[parent_index];
    const identifier = node.identifier === undefined ? null : node.identifier;
    const name = node.name === undefined ? null : node.name;
    const bounds_points = node.bounds_points === undefined || node.bounds_points === null ? null : rectangle(node.bounds_points, 'Accessibility', true);
    const enabled = node.enabled === undefined ? null : node.enabled; const focused = node.focused === undefined ? null : node.focused; const value = node.value === undefined ? null : node.value;
    if ((identifier !== null && typeof identifier !== 'string') || (name !== null && typeof name !== 'string') || (enabled !== null && typeof enabled !== 'boolean') || (focused !== null && typeof focused !== 'boolean') || !(value === null || ['string', 'number', 'boolean'].includes(typeof value)) || (typeof value === 'number' && !Number.isFinite(value))) throw new Error('invalid Accessibility node authority');
    const row = { index: nodes.length, parent_index, sibling_index, role: node.role, identifier, name, bounds_points, visible: node.visible, enabled, focused, value };
    row.node_key = digest(canonicalJson({ parent_key: parent?.node_key ?? null, parent_role: parent?.role ?? null, role: row.role, identifier, name, sibling_index }));
    nodes.push(row); const index = row.index; node.children.forEach((child, childIndex) => visit(child, index, childIndex));
  };
  visit(accessibility?.tree);
  if (nodes[0]?.role !== 'AXWindow' || !nodes[0].visible || canonicalJson(nodes[0].bounds_points) !== canonicalJson(windowBounds)) throw new Error('Accessibility/CGWindow binding authority mismatch');
  const webAreas = nodes.filter((node) => node.role === 'AXWebArea' && node.visible && node.bounds_points);
  if (webAreas.length !== 1) throw new Error('visible bounded AXWebArea unavailable');
  const web = webAreas[0];
  const rendererWidth = Math.round(web.bounds_points.width * display.backing_scale_factor); const rendererHeight = Math.round(web.bounds_points.height * display.backing_scale_factor);
  if (rendererWidth !== Math.round(viewport.inner_width_css_px * viewport.device_pixel_ratio) || rendererHeight !== Math.round(viewport.inner_height_css_px * viewport.device_pixel_ratio)) throw new Error('AXWebArea/CDP viewport backing dimensions mismatch');
  const contains = (outer, inner) => inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height;
  if (!contains(displayBounds, windowBounds) || !contains(windowBounds, web.bounds_points)) throw new Error('display/window/AXWebArea geometry mismatch');
  return {
    display: { id: display.id, backing_scale_factor: display.backing_scale_factor, frame_points: displayBounds },
    window: { id: window.id, owner_pid: window.owner_pid, display_id: display.id, bounds_points: windowBounds },
    renderer: { ax_node_key: web.node_key, role: web.role, identifier: web.identifier, bounds_points: web.bounds_points },
    viewport: { target_id: viewport.target_id, inner_width_css_px: viewport.inner_width_css_px, inner_height_css_px: viewport.inner_height_css_px, device_pixel_ratio: viewport.device_pixel_ratio, browser_zoom_factor: viewport.browser_zoom_factor },
    nodes,
  };
}

export async function createMacOSCaptureAdapters(options = {}) {
  const platform = options.platform ?? process.platform;
  if (platform !== 'darwin') throw new Error('native macOS capture adapter requires macOS');
  const makeDirectory = options.makeDirectory ?? ((path) => mkdir(path, { recursive: true, mode: 0o700 }));
  const now = options.now ?? (() => performance.now());
  const runCommand = options.runCommand ?? collect;
  const isAlive = options.isAlive ?? ((pid) => isLiveProcess(pid, (command, arguments_) => runCommand(command, arguments_).then((result) => result.stdout)));
  const executableForApp = options.executableForApp ?? ((app) => nativeExecutableForApp(app, runCommand));
  let captureWindow = options.window ?? null;
  const spawnWakeLock = options.spawnWakeLock ?? (() => {});
  spawnWakeLock();
  const windowReadyAttempts = options.windowReadyAttempts ?? 200;
  const waitForWindow = options.waitForWindow ?? ((milliseconds) => new Promise((done) => setTimeout(done, milliseconds)));
  const waitForTarget = options.waitForTarget ?? waitForWindow;
  const targetReadyAttempts = options.targetReadyAttempts ?? 100;
  const targetProbeTimeoutRetries = options.targetProbeTimeoutRetries ?? 3;
  const browserExitAttempts = options.browserExitAttempts ?? 100;
  let nativeHelper;
  const observeIdentityByPid = async (pid) => {
    const observed = await observeNativeIdentity(pid);
    const session = await nativeHelper('process-session', [String(pid)]);
    if (!Number.isSafeInteger(session?.sid) || session.sid <= 0) throw new Error('process session authority unavailable');
    return { ...observed, sid: session.sid };
  };
  const observeIdentity = options.observeIdentity ?? ((identity) => observeIdentityByPid(identity.pid));
  const observeDescendantIdentity = options.observeDescendantIdentity ?? observeIdentityByPid; // ps prints sess=0 on macOS; teardown revalidates through the helper's getsid, so descendants must be recorded the same way
  const launchProcess = options.launchProcess ?? ((executable, arguments_) => launchInNewSession(executable, arguments_, { observeIdentity: observeIdentityByPid }));
  let fixturePort;
  const startFixture = options.startFixture ?? (async (subject, roots) => {
    const fixtureRoot = join(dirname(roots.profile), 'fixture'); await mkdir(fixtureRoot, { mode: 0o700 });
    const keyPath = join(fixtureRoot, 'key.pem'); const certificatePath = join(fixtureRoot, 'certificate.pem');
    await runCommand('/usr/bin/openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1', '-subj', '/CN=127.0.0.1', '-keyout', keyPath, '-out', certificatePath]);
    await chmod(keyPath, 0o600); await chmod(certificatePath, 0o600);
    const key = await readFile(keyPath); const certificate = await readFile(certificatePath);
    const server = createHttpsServer({ key, cert: certificate }, (request, response) => {
      if (request.url === '/download.txt') { response.writeHead(200, { 'content-type': 'text/plain', 'content-disposition': 'attachment; filename="download.txt"' }); response.end('Dunton controlled download\n'); return; }
      const title=request.url==='/page'?'Browse B':'Browse A'; response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); response.end(`<!doctype html><title>${title}</title><main><h1>${title}</h1><a href="/download.txt">Download</a></main>`);
    });
    await new Promise((resolveListen, rejectListen) => { server.once('error', rejectListen); server.listen(fixturePort ?? 0, '127.0.0.1', resolveListen); });
    const address = server.address(); if (!address || typeof address === 'string') throw new Error('fixture did not bind a loopback TCP port');
    fixturePort = address.port;
    const origin = `https://127.0.0.1:${address.port}`;
    const spki = createHash('sha256').update(new X509Certificate(certificate).publicKey.export({ type: 'spki', format: 'der' })).digest('base64');
    return { origin, addressEntryUrl: `${origin}/page`, downloadUrl: `${origin}/download.txt`, downloadName: 'download.txt', chromiumArguments: [`--ignore-certificate-errors-spki-list=${spki}`], close: async () => await new Promise((resolveClose, rejectClose) => server.close((error) => error ? rejectClose(error) : resolveClose())) };
  });
  nativeHelper = options.nativeHelper ?? (async (command, arguments_) => {
    let result;
    try { result = await runCommand(join(moduleRoot, '.build', 'macos-capture-helper'), [command, ...arguments_]); }
    catch (error) { if (error?.code === 'ENOENT') throw new Error('native GUI helper is not built; run `bun run build-native.mjs`', { cause: error }); throw error; }
    try { return JSON.parse(result.stdout); } catch { throw new Error(`native GUI helper returned invalid JSON for ${command}`); }
  });
  const readImageMetadata = options.readImageMetadata ?? (async (path) => await nativeHelper('image-metadata', [path]));
  const cdpConnect = options.connectCdp ?? connectCdp;
  const terminateProcesses = options.terminateProcesses ?? ((identities) => terminateOwnedProcesses(identities, { observeIdentity }));
  const createRawArchive = options.createArchive ?? createArchive;
  const verifyRawArchive = options.verifyArchive ?? verifyArchive;
  const publishPacket = options.publishPacket ?? (async (packet, output) => { await mkdir(dirname(output), { recursive: true }); await writeFile(output, `${canonicalJson(packet)}\n`, { mode: 0o600, flag: 'wx' }); });
  const fetchHttp = options.fetch ?? fetch;
  const openBrowserCdp = options.openBrowserCdp ?? (async (profile, receive) => {
    const activePortPath = join(profile, 'DevToolsActivePort'); let activePort;
    for (let attempt = 0; attempt < 200; attempt += 1) {
      try { const [port] = (await readFile(activePortPath, 'utf8')).trim().split(/\r?\n/); activePort = Number(port); break; }
      catch (error) { if (error?.code !== 'ENOENT') throw error; await new Promise((done) => setTimeout(done, 25)); }
    }
    if (!Number.isSafeInteger(activePort)) throw new Error('loopback CDP endpoint unavailable');
    const version = await fetchHttp(`http://127.0.0.1:${activePort}/json/version`).then((response) => response.json());
    if (!String(version.webSocketDebuggerUrl).startsWith('ws://127.0.0.1:')) throw new Error('CDP endpoint is not loopback-bound');
    return { browserWebSocket: version.webSocketDebuggerUrl, client: await cdpConnect(version.webSocketDebuggerUrl, (message) => {
      if (message.method?.startsWith('Browser.download')) receive(message);
    }) };
  });
  const scalarOrigin = now(); const wallOrigin = Date.now();
  const point = (scalar) => ({ wall: new Date(wallOrigin + Math.max(0, scalar - scalarOrigin)).toISOString(), monotonic_ns: String(Math.max(0, Math.trunc(scalar * 1_000_000))) });
  const roots = new Map();
  const runs = new Map();
  const state = (subject) => {
    if (!runs.has(subject)) runs.set(subject, { roots: {}, fixture: null });
    return runs.get(subject);
  };
  const stableGuiBinding = async (identity) => {
    const initial = await observeIdentity(identity); assertProcessIdentity(identity, initial);
    await nativeHelper('activate', [String(identity.pid)]);
    let previous = null; let lastError;
    for (let attempt = 0; attempt < windowReadyAttempts; attempt += 1) {
      try {
        const current = await observeIdentity(identity); assertProcessIdentity(identity, current);
        const gui = await nativeHelper('binding', [String(identity.pid)]);
        if (gui.frontmost_pid !== identity.pid || gui.window_owner_pid !== identity.pid) throw new Error('native input binding changed before dispatch');
        const key = canonicalJson({ frontmost_pid: gui.frontmost_pid, window_id: gui.window_id, window_owner_pid: gui.window_owner_pid, bounds: gui.bounds ?? null, display: gui.display ?? null });
        if (key === previous) return { current, gui };
        previous = key;
      } catch (error) { lastError = error; previous = null; }
      await waitForWindow(25);
    }
    throw new Error(`native window readiness timeout: ${lastError instanceof Error ? lastError.message : 'binding did not settle'}`);
  };
  const readBrowserState = options.readBrowserState ?? (async (subject, sample) => {
    const run = state(subject); const response = await fetchHttp(`http://127.0.0.1:${new URL(run.browserWebSocket).port}/json/list`); const targets = (await response.json()).filter(({ type }) => type === 'page').sort((a, b) => a.id.localeCompare(b.id));
    const active = targets.find(({ id }) => id === run.activeTargetId); if (!active) throw new Error('active browser target unavailable');
    const client = await cdpConnect(active.webSocketDebuggerUrl);
    try { const history = await client.request('Page.getNavigationHistory'); return { active_target_id: active.id, target_observations: targets.map((target) => ({ target_id: target.id, session_id: run.sessions.get(target.id), type: target.type, url: target.url, title: target.title, visibility: target.id === active.id ? 'visible' : 'hidden', active: target.id === active.id })), url: active.url, title: active.title, history: { current_index: history.currentIndex, entries: history.entries.map((entry) => ({ id: entry.id, url: entry.url, title: entry.title, transition_type: entry.transitionType })) }, downloads: sample === 'downloads' ? { items: [run.downloadItem] } : null }; }
    finally { client.close(); }
  });
  return {
    async canonicalizeInputs({ paths, repositoryRoot, argv, contract }) {
      if (!contract?.window || !['x','y','width','height'].every((key) => Number.isFinite(contract.window[key])) || contract.window.width <= 0 || contract.window.height <= 0) throw new Error('capture window contract unavailable');
      const permissions = await nativeHelper('preflight', []);
      if (permissions?.accessibility !== true) throw new Error('Accessibility authorization is required for the capture launcher in System Settings > Privacy & Security > Accessibility');
      if (permissions?.screen_recording !== true) throw new Error('Screen Recording authorization is required for the capture launcher in System Settings > Privacy & Security > Screen & System Audio Recording');
      captureWindow = { x: contract.window.x, y: contract.window.y, width: contract.window.width, height: contract.window.height };
      const browseRoot = resolve(moduleRoot, '..');
      const harness = ['capture-browse.mjs', 'lib.mjs', 'verdict.mjs'];
      const hostEvidence = {}; const tools = [];
      for (const name of ['swVers','uname','bun','node','xcodebuild','codesign','osascript','swift','ps','lsof','screencapture','shasum','tar'].sort()) {
        const executableName = name === 'swVers' ? 'sw_vers' : name;
        const command = (await runCommand('/usr/bin/which', [executableName])).stdout.trim();
        const arguments_ = VERSION_ARGUMENTS[name];
        hostEvidence[name] = arguments_ === null ? 'not reported by tool' : (await runCommand(command, arguments_)).stdout.trim() || 'version output empty';
        tools.push({ name, ...await fileBinding(command), version: arguments_ === null ? null : hostEvidence[name] });
      }
      const contractBinding = await fileBinding(join(browseRoot, 'contract.json')); if (canonicalJson(contract) !== canonicalJson(JSON.parse(await readFile(contractBinding.path, 'utf8')))) throw new Error('supplied contract differs from canonical contract bytes');
      const harnessBindings = await Promise.all(harness.map((name) => fileBinding(join(browseRoot, name)))); harnessBindings.sort((a, b) => a.path.localeCompare(b.path));
      const analyzer = await fileBinding(resolve(browseRoot, '../../product/netlog-analyzer.mjs'));
      const inputs = [{ id: 'dunton-application', ...await fileBinding(paths.duntonApplicationEvidence) }];
      return {
        argvSha256: digest(canonicalJson(argv)), contractSha256: contractBinding.sha256,
        harnessSha256: Object.fromEntries(harnessBindings.map((item) => [item.path.split('/').at(-1), item.sha256])), netLogAnalyzerSha256: analyzer.sha256,
        inputEvidenceSha256: { duntonApplicationEvidence: inputs[0].sha256 }, hostEvidence,
        canonical: { argv, contract: contractBinding, harness: harnessBindings, analyzer, inputs, tools },
      };
    },
    async verifyApp(subject, _phase, paths) {
      const app = paths.duntonApp; const executable = await executableForApp(app);
      await runCommand('/usr/bin/codesign', ['--verify', '--deep', '--strict', app]);
      return { subject, executableSha256: await sha256File(executable), treeSha256: digest(canonicalJson(await treeManifest(app))), signature: 'valid' };
    },
    async createPrivateRoot(subject, kind, rawParent) {
      const path = join(rawParent, subject, kind);
      await makeDirectory(path, { recursive: true, mode: 0o700 });
      roots.set(path, true); state(subject).roots[kind] = path;
      return { path, mode: 0o700 };
    },
    async launch(subject, paths) {
      const run = state(subject);
      if (!run.roots.profile || !run.roots.downloads) throw new Error(`isolated roots missing for ${subject}`);
      run.fixture = await startFixture(subject, run.roots);
      const executable = await executableForApp(paths.duntonApp);
      const netLog = join(run.roots.profile, '..', 'netlog.json');
      run.netLog = netLog;
      const arguments_ = [
        `--user-data-dir=${run.roots.profile}`,
        `--download-default-directory=${run.roots.downloads}`,
        '--remote-debugging-address=127.0.0.1',
        '--remote-debugging-port=0',
        `--window-position=${captureWindow.x},${captureWindow.y}`,
        `--window-size=${captureWindow.width},${captureWindow.height}`,
        '--use-mock-keychain',
        `--log-net-log=${netLog}`,
        '--net-log-capture-mode=Everything',
        ...(run.fixture.chromiumArguments ?? []),
        run.fixture.origin,
      ];
      run.identity = await launchProcess(executable, arguments_);
      run.executable = executable;
      run.downloadEvents = [];
      const opened = await openBrowserCdp(run.roots.profile, (event) => run.downloadEvents.push({ ...event, observedAt: now() })); run.browserWebSocket = opened.browserWebSocket; run.browserCdp = opened.client; run.startedAt = now();
      await run.browserCdp.request('Target.setDiscoverTargets', { discover: true });
      await run.browserCdp.request('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: run.roots.downloads, eventsEnabled: true });
      let ready = false; let lastWindowError;
      for (let attempt = 0; attempt < windowReadyAttempts; attempt += 1) {
        try {
          const current = await observeIdentity(run.identity); assertProcessIdentity(run.identity, current);
          await nativeHelper('activate', [String(current.pid)]);
          const gui = await nativeHelper('binding', [String(current.pid)]);
          const expectedBounds = captureWindow;
          if (gui.frontmost_pid !== current.pid || gui.window_owner_pid !== current.pid || canonicalJson(gui.bounds) !== canonicalJson(expectedBounds)) throw new Error('native window identity or geometry not ready');
          ready = true; break;
        } catch (error) { lastWindowError = error; }
        await waitForWindow(25);
      }
      if (!ready) throw new Error(`native window readiness timeout: ${lastWindowError instanceof Error ? lastWindowError.message : 'window unavailable'}`);
      return run.identity;
    },
    async beginTransaction(subject, sample, sequence) {
      const run = state(subject); if (!run.runId) run.runId = `${subject}:run`;
      const started = now();
      const transaction = { id: digest(canonicalJson({ run_id: run.runId, sequence, sample })), runId: run.runId, subject, sample, sequence, sampleStartedAt: started, actionStartedAt: sample === 'fresh-launch' ? null : started };
      run.pending = transaction; return transaction;
    },
    async capturePrelaunch(subject, transaction) {
      return { subject, transactionId: transaction.id, browserRunning: false };
    },
    async inspectGui(subject, sample, identity, transaction) {
      const current = await observeIdentity(identity);
      const gui = await nativeHelper('binding', [String(identity.pid)]);
      const receipt = { id: `${transaction.id}:receipt`, subject, sample, sequence: transaction.sequence, transactionId: transaction.id, observedAt: now(), identity: current, frontmostPid: gui.frontmost_pid, window: { id: gui.window_id, ownerPid: gui.window_owner_pid }, geometry: gui.bounds }; state(subject).receipt = receipt; return receipt;
    },
    async dispatch(subject, sample, receipt, transaction, hooks = {}) {
      const definitions = ACTIONS[sample];
      if (!definitions) throw new Error(`unsupported native action: ${sample}`);
      const fixture = state(subject).fixture;
      const text = sample === 'address-entry' ? fixture?.addressEntryUrl ?? fixture?.origin : sample === 'download' ? fixture?.downloadUrl : null;
      const startedAt = now(); const steps = [];
      for (let index = 0; index < definitions.length; index += 1) {
        const [kind, template] = definitions[index]; const input = template ?? { text };
        if (kind === 'insert-text' && !input.text) throw new Error(`fixture URL missing for ${sample}`);
        const preStepAt = now();
        const { current, gui } = await stableGuiBinding(receipt.identity);
        const binding = { pid: current.pid, start: current.start, executable: current.executable, executable_sha256: current.executableSha256, sid: current.sid, frontmost_pid: gui.frontmost_pid, cg_window_id: gui.window_id, cg_window_owner_pid: gui.window_owner_pid };
        if (binding.pid !== binding.frontmost_pid || binding.pid !== binding.cg_window_owner_pid) throw new Error('native input binding changed before dispatch');
        const dispatched = await nativeHelper('action', [String(current.pid), kind, JSON.stringify(input)]);
        if (dispatched?.status !== 'dispatched') throw new Error(`native input not dispatched: ${dispatched?.reason ?? 'helper returned no dispatch status'}`);
        steps.push({ step_index: index, kind, input, pre_step_at: preStepAt, binding, executed_at: now(), result: 'dispatched', action_id: sample, sample, transaction_id: transaction.id });
        if (sample === 'tab-close' && index === 0) state(subject).intermediate = await hooks.afterStep?.(index);
      }
      const completedAt = now(); const nativeAction = { id: sample, steps };
      state(subject).lastAction = nativeAction;
      return { id: `${transaction.id}:execution`, subject, sample, sequence: transaction.sequence, transactionId: transaction.id, action: sample, step: sample, input: sample, result: 'completed', receiptId: receipt.id, startedAt, completedAt, receipt, nativeAction, intermediate: state(subject).intermediate ?? null };
    },
    async observeTargets(subject, sample, _identity, transaction) {
      const run = state(subject);
      let stableActiveTargetId = null;
      run.targetObservationAttempts = [];
      let probeTimeouts = 0;
      for (let attempt = 0; attempt < targetReadyAttempts; attempt += 1) {
        const targets = await run.browserCdp.request('Target.getTargets');
        const pages = targets.targetInfos.filter((target) => target.type === 'page').sort((a, b) => a.targetId.localeCompare(b.targetId));
        if (!pages.length) { await waitForTarget(25); continue; }
        let observations;
        try {
          observations = await Promise.all(pages.map(async (target, observationSequence) => {
        let sessionId = run.sessions?.get(target.targetId);
        if (!sessionId) { sessionId = (await run.browserCdp.request('Target.attachToTarget', { targetId: target.targetId, flatten: true })).sessionId; if (!run.sessions) run.sessions = new Map(); run.sessions.set(target.targetId, sessionId); }
        const listing = await fetchHttp(`http://127.0.0.1:${new URL(run.browserWebSocket).port}/json/list`).then((response) => response.json()); const endpoint = listing.find(({ id }) => id === target.targetId)?.webSocketDebuggerUrl;
        if (!endpoint) throw new Error(`target CDP endpoint unavailable: ${target.targetId}`);
        const client = await cdpConnect(endpoint);
        try { await client.request('Page.enable'); await client.request('Runtime.enable'); const visibility = await client.request('Runtime.evaluate', { expression: 'document.visibilityState', returnByValue: true }); const visible = visibility.result?.value === 'visible'; return { subject, sample, sequence: transaction.sequence, transactionId: transaction.id, observationSequence, observedAt: now(), targetId: target.targetId, sessionId, visible, active: visible, domains: ['Page', 'Runtime'] }; }
        finally { client.close(); }
          }));
        } catch (error) {
          // A page mid cross-process navigation (web page -> chrome:// WebUI renderer) can hold a per-target probe past the request
          // timeout. That is an unstable observation, not a hung browser: re-observe within a bounded budget, then fail closed.
          if (error?.code !== 'CDP_REQUEST_TIMEOUT' || probeTimeouts >= targetProbeTimeoutRetries) throw error;
          probeTimeouts += 1; stableActiveTargetId = null; await waitForTarget(25); continue;
        }
        run.targetObservationAttempts.push(observations);
        const active = observations.filter(({ active }) => active);
        if (active.length === 1 && stableActiveTargetId === active[0].targetId) {
          run.activeTargetId = active[0].targetId; run.targets = observations; return observations;
        }
        stableActiveTargetId = active.length === 1 ? active[0].targetId : null;
        await waitForTarget(25);
      }
      throw new Error('CDP did not identify exactly one visible active page');
    },
    async captureAfterState(subject, sample) {
      const run = state(subject); const result = { subject, sample, state: await readBrowserState(subject, sample) }; run.lastState = result.state; return result;
    },
    async captureIntermediate(subject, sample) { return { kind: sample, state: await readBrowserState(subject, sample) }; },
    async captureGeometry(subject, sample, identity) {
      const run = state(subject); const gui = await nativeHelper('binding', [String(identity.pid)]);
      const target = run.targets?.find(({ active, targetId }) => active && targetId === run.activeTargetId); const sessionId = run.sessions?.get(run.activeTargetId);
      if (!target || !sessionId || run.lastState?.active_target_id !== run.activeTargetId) throw new Error('active CDP target/session unavailable for geometry capture');
      const listing = await fetchHttp(`http://127.0.0.1:${new URL(run.browserWebSocket).port}/json/list`).then((response) => response.json());
      const endpoint = listing.find(({ id }) => id === run.activeTargetId)?.webSocketDebuggerUrl;
      if (!endpoint) throw new Error(`active target CDP endpoint unavailable: ${run.activeTargetId}`);
      const client = await cdpConnect(endpoint); let viewport;
      try {
        const response = await client.request('Runtime.evaluate', { expression: '(() => ({ innerWidth: window.innerWidth, innerHeight: window.innerHeight, devicePixelRatio: window.devicePixelRatio, visualViewportScale: window.visualViewport?.scale }))()', returnByValue: true });
        const value = response.result?.value;
        viewport = { target_id: run.activeTargetId, session_id: sessionId, inner_width_css_px: value?.innerWidth, inner_height_css_px: value?.innerHeight, device_pixel_ratio: value?.devicePixelRatio, browser_zoom_factor: value?.visualViewportScale };
      } finally { client.close(); }
      const geometry = { frontmost_pid: gui.frontmost_pid, window: { id: gui.window_id, owner_pid: gui.window_owner_pid, bounds_points: gui.bounds }, display: gui.display, viewport };
      const path = join(run.roots.profile, '..', 'geometry', `${run.sequence ?? 0}.json`); await mkdir(dirname(path), { recursive: true, mode: 0o700 }); await writeFile(path, `${canonicalJson(geometry)}\n`, { mode: 0o600 }); const result = { subject, sample, path, ...await fileBinding(path) }; run.geometry = result; return result;
    },
    async captureScreenshot(subject, sample, identity) {
      const run = state(subject); const gui = await nativeHelper('binding', [String(identity.pid)]); const path = join(run.roots.profile, '..', 'screens', `${run.sequence ?? 0}.png`); await mkdir(dirname(path), { recursive: true, mode: 0o700 }); await runCommand('/usr/sbin/screencapture', ['-x', '-R', [gui.bounds.x, gui.bounds.y, gui.bounds.width, gui.bounds.height].join(','), path]); const metadata = await readImageMetadata(path); const result = { subject, sample, path, ...await fileBinding(path), pixel_width: metadata.pixel_width, pixel_height: metadata.pixel_height, window_id: gui.window_id, window_owner_pid: gui.window_owner_pid, window_bounds_points: gui.bounds, display: gui.display }; run.screenshot = result; return result;
    },
    async captureAccessibility(subject, sample, identity) {
      const run = state(subject); const snapshot = await nativeHelper('accessibility', [String(identity.pid)]); const path = join(run.roots.profile, '..', 'accessibility', `${run.sequence ?? 0}.json`); await mkdir(dirname(path), { recursive: true, mode: 0o700 }); await writeFile(path, `${canonicalJson(snapshot)}\n`, { mode: 0o600 }); const result = { subject, sample, path, ...await fileBinding(path) }; run.accessibility = result; return result;
    },
    async proveDownload(subject, downloadRoot) {
      const run = state(subject); const expected = run.fixture.downloadName ?? 'download.txt'; const candidate = join(downloadRoot, expected); let path;
      const { willBegin, completed } = await awaitBoundDownload(run.downloadEvents, run.fixture.downloadUrl);
      for (let attempt = 0; attempt < 200; attempt += 1) { try { path = await realpath(candidate); const info = await stat(path); if (info.isFile() && info.size > 0) break; } catch (error) { if (error?.code !== 'ENOENT') throw error; } await new Promise((done) => setTimeout(done, 25)); }
      if (!path) throw new Error(`download did not complete inside isolated root: ${candidate}`);
      const relativePath = relative(downloadRoot, path); if (!relativePath || relativePath.startsWith('..')) throw new Error('download escaped isolated root');
      const binding = await fileBinding(path); if (completed.params.receivedBytes !== binding.bytes || completed.params.totalBytes !== binding.bytes) throw new Error('CDP download byte count mismatch');
      const archive = join(dirname(downloadRoot), 'downloads-evidence', expected); await mkdir(dirname(archive), { recursive: true, mode: 0o700 }); await copyFile(path, archive);
      run.downloadItem={guid:willBegin.params.guid,file_name:willBegin.params.suggestedFilename,url:willBegin.params.url,state:'complete',received_bytes:binding.bytes,total_bytes:binding.bytes,evidence:{member_path:`subjects/${subject}/downloads/${run.sequence}/${expected}`,bytes:binding.bytes,sha256:binding.sha256}};
      return { realpath: path, sha256: binding.sha256, size: binding.bytes, copySha256: await sha256File(archive), event: { guid: willBegin.params.guid, url: willBegin.params.url, suggested_filename: willBegin.params.suggestedFilename, state: completed.params.state, received_bytes: completed.params.receivedBytes, total_bytes: completed.params.totalBytes } };
    },
    async completeTransaction(transaction) { const run = state(transaction.subject); const completed = { ...transaction, evidenceCompletedAt: now() }; if (!run.samples) run.samples = []; run.samples.push({ transaction: completed, receipt: run.receipt, action: run.lastAction ?? null, targets: run.targets, after: run.lastState, geometry: run.geometry, screenshot: run.screenshot, accessibility: run.accessibility }); run.sequence = transaction.sequence + 1; run.lastAction = null; return completed; },
    async collectCumulativeEvidence(subject, identity) {
      const ps = await runCommand('/bin/ps', ['-axo', 'pid=,ppid=']);
      const relations = ps.stdout.split(/\r?\n/).filter(Boolean).map((line) => { const match = line.trim().match(/^(\d+)\s+(\d+)$/); if (!match) throw new Error('malformed process relationship'); return { pid: Number(match[1]), ppid: Number(match[2]) }; });
      const ownedPids = new Set([identity.pid]); let changed = true;
      while (changed) { changed = false; for (const row of relations) if (!ownedPids.has(row.pid) && ownedPids.has(row.ppid)) { ownedPids.add(row.pid); changed = true; } }
      const run = state(subject); run.owned = [];
      for (const pid of [...ownedPids].sort((a, b) => a - b)) {
        if (pid === identity.pid) { run.owned.push(identity); continue; }
        // Chromium spawns and reaps helpers constantly. One that exited between the ps snapshot and this read is not owned and
        // needs no signal; one still mid-exec has an unreadable name for a few milliseconds and is retried. A live process that
        // never becomes readable fails the run: it can never be silently dropped from the footprint check.
        let observed = null; let lastError = null;
        for (let attempt = 0; attempt < 20 && !observed; attempt += 1) {
          try { observed = await observeDescendantIdentity(pid); }
          catch (error) { lastError = error; if (!(await isAlive(pid))) break; await waitForWindow(25); }
        }
        if (observed) run.owned.push(observed);
        else if (await isAlive(pid)) throw lastError;
      }
      const tcp = await runCommand('/usr/sbin/lsof', ['-nP', '-a', '-p', [...ownedPids].join(','), '-iTCP', '-sTCP:LISTEN', '-FpnT']).catch(() => ({ stdout: '' }));
      const unix = await runCommand('/usr/sbin/lsof', ['-nP', '-a', '-p', [...ownedPids].join(','), '-U', '-Fpn']).catch(() => ({ stdout: '' }));
      run.ipcEndpoints = []; let ownerPid;
      for (const line of tcp.stdout.split(/\r?\n/)) { if (line.startsWith('p')) ownerPid = Number(line.slice(1)); if (line.startsWith('n') && ownerPid) { const match = line.slice(1).match(/^(.*):(\d+)$/); if (match) run.ipcEndpoints.push({ transport: match[1].includes(':') ? 'tcp6' : 'tcp4', owner_pid: ownerPid, local_address: match[1], local_port: Number(match[2]), path: null, state: 'listen', first_seen_sequence: 0 }); } }
      for (const line of unix.stdout.split(/\r?\n/)) { if (line.startsWith('p')) ownerPid = Number(line.slice(1)); if (line.startsWith('n/') && ownerPid) run.ipcEndpoints.push({ transport: 'unix', owner_pid: ownerPid, local_address: '', local_port: null, path: line.slice(1), state: 'listen', first_seen_sequence: 0 }); }
      run.ipcEndpoints.sort((a, b) => a.transport.localeCompare(b.transport) || a.owner_pid - b.owner_pid || String(a.path ?? a.local_port).localeCompare(String(b.path ?? b.local_port)));
      const ipcStrings = run.ipcEndpoints.map((endpoint) => canonicalJson(endpoint));
      run.cumulativeObservedAt = now();
      return { processes: run.owned.map(({ executable }) => executable), services: [], ipc: ipcStrings, network: [], accountGate: { status: 'not-provable', observer: null } };
    },
    async requestBrowserClose(subject, identity) {
      await state(subject).browserCdp?.request('Browser.close').catch(() => {});
      // Chromium finalizes the NetLog JSON only on a clean exit; a signal before that truncates it.
      for (let attempt = 0; attempt < browserExitAttempts && await isAlive(identity.pid); attempt += 1) await waitForWindow(100);
    },
    async teardown(subject) { const run = state(subject); await terminateProcesses(run.owned ?? (run.identity ? [run.identity] : [])); run.exitedAt = now(); return { survivors: [], exitedAt: run.exitedAt }; },
    async closeHandles(subject) {
      const run = state(subject); run.browserCdp?.close(); await run.fixture?.close();
      const subjectRoot = dirname(run.roots.profile);
      const ownedPaths = [run.roots.profile, run.roots.downloads, join(subjectRoot, 'fixture')].filter(Boolean);
      for (const path of ownedPaths) {
        if (resolve(path).startsWith(`${resolve(subjectRoot)}/`)) await rm(path, { recursive: true, force: true });
      }
      const survivors = [];
      for (const path of ownedPaths) { try { await lstat(path); survivors.push(path); } catch (error) { if (error?.code !== 'ENOENT') throw error; } }
      return { listenerSurvivors: [], fixtureSurvivors: survivors, rawHandleSurvivors: [], closedAt: now() };
    },
    async readNetLog(subject) { const run = state(subject); const raw = await readFile(run.netLog); run.netLogBytes = raw; try { run.netLog = JSON.parse(raw); } catch (error) { throw new Error(`NetLog is not valid JSON for ${subject}`, { cause: error }); } return { subject, parsedAt: now(), bytes: raw.length, sha256: digest(raw) }; },
    async finalizeRaw(input) { return await finalizeRawCapture(input, runs, { ...options, point, runCommand, createRawArchive, verifyRawArchive }); },
    async publish(packet, output) { await publishPacket(packet, output); return packet; },
  };
}

async function finalizeRawCapture({ paths, contract, lifecycleRuns, bindings }, runs, options) {
  const point = options.point; const createRawArchive = options.createRawArchive; const verifyRawArchive = options.verifyRawArchive; const rawRoot = paths.rawParent;
  const fixture = runs.get(contract.subjects[0])?.fixture;
  if (!fixture?.addressEntryUrl || !fixture?.downloadUrl) throw new Error('fixture URL evidence unavailable');
  const fixtureUrls = { address_entry: fixture.addressEntryUrl, download: fixture.downloadUrl };
  const members = [];
  const addJson = async (memberPath, value) => {
    const path = join(rawRoot, memberPath); await mkdir(dirname(path), { recursive: true, mode: 0o700 }); await writeFile(path, `${canonicalJson(value)}\n`, { mode: 0o600, flag: 'wx' }); const binding = await fileBinding(path); members.push({ path: memberPath, kind: 'json', bytes: binding.bytes, sha256: binding.sha256 }); return binding;
  };
  const addExisting = async (memberPath, source, kind) => { const path = join(rawRoot, memberPath); if (resolve(source) !== resolve(path)) { await mkdir(dirname(path), { recursive: true, mode: 0o700 }); await copyFile(source, path); } const binding = await fileBinding(path); members.push({ path: memberPath, kind, bytes: binding.bytes, sha256: binding.sha256 }); return binding; };
  const journals = {}; const cumulative = {}; const completedRuns = [];
  for (const lifecycle of lifecycleRuns) {
    const run = runs.get(lifecycle.subject); const runId = digest(canonicalJson({ subject: lifecycle.subject, executable: run.identity.executableSha256, started: run.startedAt }));
    const rows = []; const completedSamples = [];
    for (let index = 0; index < lifecycle.samples.length; index += 1) {
      const sample = lifecycle.samples[index]; const captured = run.samples[index]; const started = point(index === 0 ? sample.transaction.sampleStartedAt : captured.action.steps[0].pre_step_at); const completed = point(sample.transaction.evidenceCompletedAt); const transactionId = digest(canonicalJson({ run_id: runId, sequence: index, sample: sample.sample }));
      const screenshot = await addExisting(`subjects/${lifecycle.subject}/screens/${index}.png`, sample.screenshot.path, 'png');
      let downloadEffect = null;
      if (sample.download) {
        const name = run.fixture.downloadName ?? 'download.txt'; const memberPath = `subjects/${lifecycle.subject}/downloads/${index}/${name}`;
        const copied = await addExisting(memberPath, join(dirname(run.roots.downloads), 'downloads-evidence', name), 'binary');
        if (copied.bytes !== sample.download.size || copied.sha256 !== sample.download.sha256) throw new Error('download copy binding changed before finalization');
        downloadEffect = { realpath: sample.download.realpath, bytes: copied.bytes, sha256: copied.sha256, copied_member: { path: memberPath, bytes: copied.bytes, sha256: copied.sha256 } };
      }
      const after = captured.after; const rawGeometry=JSON.parse(await readFile(sample.geometry.path)); const rawAx=JSON.parse(await readFile(sample.accessibility.path));
      const receipt = sample.execution?.receipt ?? captured.receipt; if (receipt && (receipt.window.id !== rawGeometry.window?.id || receipt.window.ownerPid !== rawGeometry.window?.owner_pid)) throw new Error('receipt/CGWindow geometry authority mismatch');
      const binding = { root_pid: run.identity.pid, process_start: point(run.startedAt).wall, executable_path: run.identity.executableRealpath, executable_sha256: run.identity.executableSha256, ppid: run.identity.ppid, pgid: run.identity.pgid, sid: run.identity.sid, frontmost_pid: rawGeometry.frontmost_pid, cg_window_id: rawGeometry.window?.id, cg_window_owner_pid: rawGeometry.window?.owner_pid };
      const sampleBinding={root_pid:binding.root_pid,process_start:binding.process_start,executable_path:binding.executable_path,executable_sha256:binding.executable_sha256,cg_window_id:binding.cg_window_id,cg_window_owner_pid:binding.cg_window_owner_pid};
      const activeTarget = after.target_observations.find(({ target_id, active }) => active && target_id === after.active_target_id);
      const authorities = finalizeGeometryAuthorities({ geometry: rawGeometry, accessibility: rawAx, screenshot: sample.screenshot, binding, activeTargetId: after.active_target_id, activeSessionId: activeTarget?.session_id });
      const { nodes: flat, ...geometryAuthorities } = authorities;
      const geometryPath=`subjects/${lifecycle.subject}/geometry/${index}.json`; const geometryValue={schema:'dunton-browser-geometry/v1',run_id:runId,transaction_id:transactionId,subject:lifecycle.subject,sequence:index,sample:sample.sample,observed_at:completed.wall,captured_at:completed.wall,...geometryAuthorities,screenshot:{path:`subjects/${lifecycle.subject}/screens/${index}.png`,bytes:screenshot.bytes,sha256:screenshot.sha256}};
      const geometry=await addJson(geometryPath,geometryValue); const accessibilityPath=`subjects/${lifecycle.subject}/accessibility/${index}.json`; const accessibilityValue={schema:'dunton-browser-accessibility/v1',run_id:runId,transaction_id:transactionId,subject:lifecycle.subject,sequence:index,sample:sample.sample,observed_at:completed.wall,binding:sampleBinding,geometry:{member_path:geometryPath,member_sha256:geometry.sha256},screenshot:{member_path:`subjects/${lifecycle.subject}/screens/${index}.png`,member_sha256:screenshot.sha256},nodes:flat,forbidden_matches:[]};
      for(const marker of contract.forbiddenSurfaceMarkers??[]) for(const node of flat) if([node.name,node.value].some(value=>value!==null&&String(value).toLowerCase().includes(marker.toLowerCase()))) accessibilityValue.forbidden_matches.push({marker,node_key:node.node_key});
      accessibilityValue.forbidden_matches.sort((a,b)=>a.marker.localeCompare(b.marker)||a.node_key.localeCompare(b.node_key)); const accessibility=await addJson(accessibilityPath,accessibilityValue);
      const action = captured.action ? { id: sample.sample, steps: captured.action.steps.map((step) => ({ ...step, transaction_id: transactionId, pre_step_at: point(step.pre_step_at), executed_at: point(step.executed_at), binding: { ...step.binding, start: point(run.startedAt).wall } })) } : null;
      const before = index === 0 ? { status: 'not-launched', root_pid: null, target_observations: [] } : run.samples[index - 1].after;
      const targetObservations = captured.targets.map((target) => { const stateTarget = after.target_observations.find(({ target_id }) => target_id === target.targetId); if (!stateTarget || stateTarget.session_id !== target.sessionId || stateTarget.active !== target.active || (stateTarget.visibility === 'visible') !== target.visible) throw new Error('CDP target/session/state observation mismatch'); return { ...stateTarget, domains: [...target.domains].sort() }; }).sort((a, b) => a.target_id.localeCompare(b.target_id));
      const row = { schema: 'dunton-browser-native-action/v1', run_id: runId, transaction_id: transactionId, sequence: index, sample: sample.sample, observed_at: completed.wall, action_started_at: index === 0 ? null : started, observation_started_at: index === 0 ? started : null, evidence_completed_at: completed, subject: lifecycle.subject, binding, action, cdp: { browser_websocket: run.browserWebSocket, domains: ['Browser','Page','Runtime','Target'], target_observations: targetObservations }, before, effect: { events: sample.download ? [sample.download.event] : [], intermediate_states: sample.sample === 'tab-close' ? [{ after_step: 0, state: sample.intermediate?.state ?? after }] : [], download: downloadEffect }, after, capture: { geometry_member: { path: `subjects/${lifecycle.subject}/geometry/${index}.json`, bytes: geometry.bytes, sha256: geometry.sha256 }, screenshot_member: { path: `subjects/${lifecycle.subject}/screens/${index}.png`, bytes: screenshot.bytes, sha256: screenshot.sha256 }, accessibility_member: { path: `subjects/${lifecycle.subject}/accessibility/${index}.json`, bytes: accessibility.bytes, sha256: accessibility.sha256 } } };
      rows.push(row); completedSamples.push({ sequence: index, sample: sample.sample, transaction_id: transactionId, action_started_at: row.action_started_at, observation_started_at: row.observation_started_at, evidence_completed_at: completed, journal_record_sha256: digest(canonicalJson(row)), geometry_member_sha256: geometry.sha256, screenshot_member_sha256: screenshot.sha256, accessibility_member_sha256: accessibility.sha256 });
    }
    journals[lifecycle.subject] = rows;
    const journalPath = `subjects/${lifecycle.subject}/native-actions.ndjson`; const journalData = `${rows.map(canonicalJson).join('\n')}\n`; const absoluteJournal = join(rawRoot, journalPath); await writeFile(absoluteJournal, journalData, { mode: 0o600, flag: 'wx' }); members.push({ path: journalPath, kind: 'ndjson', bytes: Buffer.byteLength(journalData), sha256: digest(journalData) });
    const owned = run.owned?.length ? run.owned : [run.identity]; const root = { pid: run.identity.pid, ppid: run.identity.ppid, pgid: run.identity.pgid, sid: run.identity.sid, start: point(run.startedAt).wall, executable: run.identity.executableRealpath, executable_sha256: run.identity.executableSha256 };
    const finalSequence = contract.samples.length - 1;
    const processRows = owned.sort((a, b) => a.pid - b.pid).map((item) => ({ pid: item.pid, ppid: item.ppid, pgid: run.identity.pgid, sid: run.identity.sid, start: point(run.startedAt).wall, executable: item.executableRealpath ?? item.executable, executable_sha256: item.executableSha256, command: item.command ?? item.executable, first_seen_sequence: 0, last_seen_sequence: finalSequence }));
    const processRecord = { schema: 'dunton-browser-process-sample/v1', run_id: runId, subject: lifecycle.subject, sequence: finalSequence, observed_at: point(run.cumulativeObservedAt).wall, root, rows: processRows };
    const notProvable = ['runtime','agent-gateway','browser-lease-store'].map((name) => ({ name, observer: 'none', status: 'not-provable', observations: [] }));
    const destinations = [];
    for (let eventIndex = 0; eventIndex < (run.netLog?.events?.length ?? 0); eventIndex += 1) {
      const event = run.netLog.events[eventIndex]; const rawUrl = event?.params?.url ?? event?.params?.source_dependency?.url; if (typeof rawUrl !== 'string') continue;
      let url; try { url = new URL(rawUrl); } catch { continue; }
      const host = url.hostname.toLowerCase(); const port = Number(url.port || (url.protocol === 'https:' ? 443 : url.protocol === 'http:' ? 80 : 0));
      const classification = ['127.0.0.1','::1','localhost'].includes(host) ? 'loopback-fixture' : host.includes('ocsp') || host.includes('crl') ? 'certificate-or-revocation' : 'other';
      destinations.push({ event_index: eventIndex, phase: 'fresh-launch', scheme: url.protocol.slice(0, -1), host, port, classification, raw_event_sha256: digest(canonicalJson(event)) });
    }
    const forbidden = forbiddenMatches(destinations.flatMap((row) => [row.host, `${row.host}:${row.port}`]), contract.forbiddenNetworkHosts ?? []);
    const forbiddenIpc = [...new Set((run.ipcEndpoints ?? []).flatMap((endpoint) => (contract.forbiddenIpcMarkers ?? []).filter((marker) => canonicalJson(endpoint).toLowerCase().includes(marker.toLowerCase()))))].sort();
    cumulative[lifecycle.subject] = { processes: [processRecord], ipc: { schema: 'dunton-browser-ipc-observation/v1', subject: lifecycle.subject, endpoints: run.ipcEndpoints ?? [], forbidden_matches: forbiddenIpc }, network: { schema: 'dunton-browser-network-observation/v1', subject: lifecycle.subject, destinations, forbidden_matches: forbidden }, authority: { schema: 'dunton-browser-authority-observation/v1', subject: lifecycle.subject, authorities: notProvable }, account_gate: { schema: 'dunton-browser-account-gate-observation/v1', subject: lifecycle.subject, observer: 'none', status: 'not-provable', observations: [] } };
    const processPath=`subjects/${lifecycle.subject}/processes.ndjson`; const processData=`${canonicalJson(processRecord)}\n`; await writeFile(join(rawRoot,processPath),processData,{mode:0o600,flag:'wx'}); members.push({path:processPath,kind:'ndjson',bytes:Buffer.byteLength(processData),sha256:digest(processData)});
    for(const [name,value] of [['ipc.json',cumulative[lifecycle.subject].ipc],['network.json',cumulative[lifecycle.subject].network],['authority.json',cumulative[lifecycle.subject].authority],['account-gate.json',cumulative[lifecycle.subject].account_gate]]) await addJson(`subjects/${lifecycle.subject}/${name}`,value);
    if (run.netLogBytes) { const netlogPath = `subjects/${lifecycle.subject}/netlog.json`; const absolute = join(rawRoot, netlogPath); await writeFile(absolute, run.netLogBytes, { mode: 0o600, flag: 'wx' }); members.push({ path: netlogPath, kind: 'netlog', bytes: run.netLogBytes.length, sha256: digest(run.netLogBytes) }); }
    completedRuns.push({ run_id: runId, subject: lifecycle.subject, started_at: completedSamples[0].observation_started_at.wall, completed_at: completedSamples.at(-1).evidence_completed_at.wall, samples: completedSamples });
    await rm(dirname(run.roots.profile), { recursive: true, force: true });
  }
  const host = { schema: 'dunton-browser-browse-host/v1', captured_at: completedRuns[0].started_at, invocation: { argv: bindings.canonical.argv, cwd: process.cwd(), environment: ['LANG','LC_ALL','PATH'].map((name) => ({ name, value: process.env[name] ?? '' })) }, contract: bindings.canonical.contract, harness: bindings.canonical.harness, analyzer: bindings.canonical.analyzer, inputs: bindings.canonical.inputs, tools: bindings.canonical.tools };
  const hostBinding = await addJson('host.json', host); members.sort((a, b) => a.path.localeCompare(b.path));
  const actualMembers = (await treeManifest(rawRoot)).filter(({ type }) => type === 'file').map(({ path }) => path).sort();
  if (JSON.stringify(actualMembers) !== JSON.stringify(members.map(({ path }) => path))) throw new Error('raw member set has omissions or extras');
  const manifest = { schema: 'dunton-browser-browse-raw-manifest/v1', members, runs: completedRuns, canonical_payload_sha256: digest(canonicalJson({ members, runs: completedRuns })) };
  const manifestBinding = await addJson('manifest.json', manifest); members.pop();
  const archiveDirectory=join(dirname(paths.captureEvidence),'raw'); await mkdir(archiveDirectory,{recursive:true,mode:0o700}); const temporaryArchive=`${paths.captureEvidence}.${process.pid}.tmp`; if (!relative(rawRoot, temporaryArchive).startsWith('..')) throw new Error('temporary capture archive must be outside rawParent');
  let archivePath; let verificationRoot; let archiveBinding;
  try { await createRawArchive(rawRoot, temporaryArchive); archiveBinding = await fileBinding(temporaryArchive); archivePath=join(archiveDirectory,`${archiveBinding.sha256}.tar`); await rename(temporaryArchive,archivePath); archiveBinding={...archiveBinding,path:archivePath}; verificationRoot = `${paths.captureEvidence}.verify`; await verifyRawArchive(archivePath, archiveBinding.sha256, verificationRoot); }
  catch (error) { await rm(temporaryArchive, { force: true }); if(archivePath) await rm(archivePath,{force:true}); throw error; }
  finally { await rm(verificationRoot, { recursive: true, force: true }); }
  const capture = { schema: 'dunton-browser-browse-capture/v1', captured_at: completedRuns.at(-1).completed_at, contract: bindings.canonical.contract, archive: { path: archivePath, bytes: archiveBinding.bytes, sha256: archiveBinding.sha256, manifest: manifestBinding }, host: hostBinding, subjects: completedRuns.map((run, index) => ({ id: run.subject, run_id: run.run_id, started_at: run.started_at, completed_at: run.completed_at, evidence_prefix: `subjects/${run.subject}`, bundle_before_sha256: lifecycleRuns[index].before.treeSha256, bundle_after_sha256: lifecycleRuns[index].after.treeSha256, sample_count: run.samples.length })), assertions: ['raw-archive-complete','bundle-stable','teardown-complete'].map((id) => ({ id, status: 'pass', evidence_sha256: manifestBinding.sha256 })) };
  return { manifest, journals, fixtureUrls, cumulative, host, capture, manifestBinding };
}
