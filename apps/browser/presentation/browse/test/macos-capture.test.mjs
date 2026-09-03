import { describe, expect, test } from 'bun:test';
import { cp, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

import { awaitBoundDownload, createMacOSCaptureAdapters, finalizeGeometryAuthorities } from '../native/macos-capture.mjs';
import { deriveGeometry, validateBrowse } from '../validate-browse.mjs';
import { captureBrowse } from '../capture-browse.mjs';
import { canonicalJson, treeManifest } from '../lib.mjs';

describe('macOS browse capture adapter', () => {
  const geometryAuthorities = (devicePixelRatio = 2, backingScaleFactor = 2, browserZoomFactor = 1) => ({
    geometry: {
      frontmost_pid: 7,
      window: { id: 107, owner_pid: 7, bounds_points: { x: 80, y: 80, width: 1280, height: 900 } },
      display: { id: '42', backing_scale_factor: backingScaleFactor, frame_points: { x: 0, y: 0, width: 1600, height: 1000 } },
      viewport: { target_id: 'target', session_id: 'target-session', inner_width_css_px: 1240 / browserZoomFactor, inner_height_css_px: 800 / browserZoomFactor, device_pixel_ratio: devicePixelRatio, browser_zoom_factor: browserZoomFactor },
    },
    accessibility: { tree: { role: 'AXWindow', identifier: null, name: 'Browser', bounds_points: { x: 80, y: 80, width: 1280, height: 900 }, visible: true, enabled: true, focused: true, value: null, children: [{ role: 'AXWebArea', identifier: 'page', name: 'Page', bounds_points: { x: 100, y: 140, width: 1240, height: 800 }, visible: true, enabled: true, focused: true, value: null, children: [] }] } },
    screenshot: { pixel_width: 2560, pixel_height: 1800, window_id: 107, window_owner_pid: 7, window_bounds_points: { x: 80, y: 80, width: 1280, height: 900 }, display: { id: '42', backing_scale_factor: backingScaleFactor, frame_points: { x: 0, y: 0, width: 1600, height: 1000 } } },
    binding: { root_pid: 7, frontmost_pid: 7, cg_window_id: 107, cg_window_owner_pid: 7 },
    activeTargetId: 'target',
    activeSessionId: 'target-session',
  });

  test('correlates buffered browser-level download events by URL and GUID', async () => {
    const events = [
      { method: 'Browser.downloadProgress', params: { guid: 'wanted', state: 'completed', receivedBytes: 8, totalBytes: 8 } },
      { method: 'Browser.downloadWillBegin', sessionId: 'target-session', params: { guid: 'wrong', url: 'https://wrong.test/file', suggestedFilename: 'wrong' } },
      { method: 'Browser.downloadWillBegin', params: { guid: 'wanted', url: 'https://fixture.test/download.txt', suggestedFilename: 'download.txt' } },
      { method: 'Page.downloadProgress', params: { guid: 'wanted', state: 'completed' } },
    ];
    const result = await awaitBoundDownload(events, 'https://fixture.test/download.txt', 1, async () => {});
    expect(result.willBegin.params.guid).toBe('wanted');
    expect(result.completed.params.state).toBe('completed');
  });

  test('rejects canceled and missing browser-level download completion', async () => {
    const started = [{ method: 'Browser.downloadWillBegin', params: { guid: 'wanted', url: 'https://fixture.test/download.txt', suggestedFilename: 'download.txt' } }];
    await expect(awaitBoundDownload([...started, { method: 'Browser.downloadProgress', params: { guid: 'wanted', state: 'canceled' } }], 'https://fixture.test/download.txt', 1, async () => {})).rejects.toThrow('canceled');
    await expect(awaitBoundDownload(started, 'https://fixture.test/download.txt', 2, async () => {})).rejects.toThrow('completion events unavailable');
  });

  test('finalizes distinct authoritative window, AXWebArea, and viewport geometry at 2x and 125% zoom', () => {
    for (const values of [[2, 2, 1], [2.5, 2, 1.25]]) {
      const result = finalizeGeometryAuthorities(geometryAuthorities(...values));
      const allocation = deriveGeometry(result);
      expect(allocation.edge_backing_px).toEqual({ left: 40, right: 40, top: 120, bottom: 80 });
      expect(allocation.viewport_backing_px).toEqual({ width: 2480, height: 1600 });
      expect(result.window.bounds_points).not.toEqual(result.renderer.bounds_points);
      expect(result.viewport.inner_width_css_px).not.toBe(result.window.bounds_points.width);
    }
  });

  test('rejects capture authority without a visible bounded AXWebArea', () => {
    const input = geometryAuthorities();
    input.accessibility.tree.children = [];
    expect(() => finalizeGeometryAuthorities(input)).toThrow('visible bounded AXWebArea unavailable');
  });

  test('keeps mixed visible and hidden descendants while selecting only a visible AXWebArea', async () => {
    const input = geometryAuthorities();
    input.accessibility.tree.children.unshift({ ...input.accessibility.tree.children[0], identifier: 'hidden-page', visible: false });
    expect(finalizeGeometryAuthorities(input).renderer.identifier).toBe('page');
    const helper = await readFile(new URL('../native/macos-capture-helper.swift', import.meta.url), 'utf8');
    expect(helper).not.toContain('kAXVisibleChildrenAttribute');
    expect(helper).toContain('kAXHiddenAttribute');
    expect(helper).toContain('window.intersects');
    expect(helper).toContain('Accessibility visibility authority unavailable');
  });

  test('rejects AX and screenshot authorities captured from inconsistent window geometry', () => {
    const ax = geometryAuthorities(); ax.accessibility.tree.bounds_points.x += 1;
    expect(() => finalizeGeometryAuthorities(ax)).toThrow('Accessibility/CGWindow binding authority mismatch');
    const screenshot = geometryAuthorities(); screenshot.screenshot.window_bounds_points.x += 1;
    expect(() => finalizeGeometryAuthorities(screenshot)).toThrow('screenshot metadata authority unavailable');
  });

  test('provides the complete captureBrowse dependency interface', async () => {
    const adapter = await createMacOSCaptureAdapters({ platform: 'darwin' });
    const names = ['canonicalizeInputs', 'verifyApp', 'createPrivateRoot', 'beginTransaction', 'capturePrelaunch', 'launch', 'inspectGui', 'dispatch', 'observeTargets', 'captureAfterState', 'captureIntermediate', 'captureGeometry', 'captureScreenshot', 'captureAccessibility', 'proveDownload', 'completeTransaction', 'collectCumulativeEvidence', 'requestBrowserClose', 'teardown', 'closeHandles', 'readNetLog', 'finalizeRaw', 'publish'];
    expect(names.filter((name) => typeof adapter[name] !== 'function')).toEqual([]);
  });

  test('fails before launch when the capture process lacks a required macOS permission', async () => {
    const adapter = await createMacOSCaptureAdapters({ platform: 'darwin', nativeHelper: async () => ({ accessibility: true, screen_recording: false }) });
    await expect(adapter.canonicalizeInputs({ paths: {}, repositoryRoot: '/repo', argv: [], contract: { window: { x: 80, y: 80, width: 1280, height: 900 } } })).rejects.toThrow('Screen Recording authorization is required');
  });

  test('launches the exact bundle executable with isolated Chromium evidence flags', async () => {
    const launches = []; const browserRequests = []; let eventStreamOpened = false; let windowChecks = 0;
    const launchedIdentity = { pid: 42, ppid: 1, pgid: 42, sid: 42, start: 'start', executable: '/Helium.app/Contents/MacOS/Browser', executableRealpath: '/Helium.app/Contents/MacOS/Browser', executableSha256: 'a'.repeat(64) };
    const adapter = await createMacOSCaptureAdapters({
      platform: 'darwin', window: { x: 80, y: 80, width: 1280, height: 900 }, waitForWindow: async () => {},
      executableForApp: async (app) => `${app}/Contents/MacOS/Browser`,
      makeDirectory: async () => {},
      launchProcess: async (executable, arguments_) => {
        launches.push({ executable, arguments_ });
        return { ...launchedIdentity, executable, executableRealpath: executable };
      },
      observeIdentity: async () => ({ ...launchedIdentity }),
      nativeHelper: async (command) => { if (command === 'activate') return { status: 'activated' }; if (++windowChecks === 1) throw new Error('window unavailable'); return { frontmost_pid: 42, window_owner_pid: 42, bounds: { x: 80, y: 80, width: 1280, height: 900 } }; },
      openBrowserCdp: async () => ({ browserWebSocket: 'ws://127.0.0.1:1/devtools/browser/test', client: { request: async (method, params) => { browserRequests.push({ method, params }); return {}; }, close() {} } }),
      openCdpEventStream: async () => { eventStreamOpened = true; throw new Error('second browser socket must not open'); },
      startFixture: async () => ({ origin: 'https://127.0.0.1:8443', close: async () => {} }),
    });
    await adapter.createPrivateRoot('helium-reference', 'profile', '/private/raw');
    await adapter.createPrivateRoot('helium-reference', 'downloads', '/private/raw');

    const identity = await adapter.launch('helium-reference', { heliumApp: '/Helium.app', duntonApp: '/Dunton.app' });

    expect(identity.pid).toBe(42);
    expect(launches).toHaveLength(1);
    expect(launches[0].executable).toBe('/Helium.app/Contents/MacOS/Browser');
    expect(launches[0].arguments_).toContain('--user-data-dir=/private/raw/helium-reference/profile');
    expect(launches[0].arguments_).toContain('--download-default-directory=/private/raw/helium-reference/downloads');
    expect(launches[0].arguments_).toContain('--remote-debugging-address=127.0.0.1');
    expect(launches[0].arguments_).toContain('--remote-debugging-port=0');
    expect(launches[0].arguments_).toContain('--window-position=80,80');
    expect(launches[0].arguments_).toContain('--window-size=1280,900');
    expect(launches[0].arguments_).toContain('--use-mock-keychain');
    expect(launches[0].arguments_).toContain('--log-net-log=/private/raw/helium-reference/netlog.json');
    expect(browserRequests).toContainEqual({ method: 'Browser.setDownloadBehavior', params: { behavior: 'allow', downloadPath: '/private/raw/helium-reference/downloads', eventsEnabled: true } });
    expect(eventStreamOpened).toBe(false);
    expect(windowChecks).toBe(2);
  });

  test('times out before native input when the bound window never becomes ready', async () => {
    const identity = { pid: 42, ppid: 1, pgid: 42, sid: 42, start: 'start', executable: '/Helium.app/Contents/MacOS/Browser', executableRealpath: '/Helium.app/Contents/MacOS/Browser', executableSha256: 'a'.repeat(64) };
    let nativeInputs = 0; let terminated = 0;
    const adapter = await createMacOSCaptureAdapters({
      platform: 'darwin', window: { x: 80, y: 80, width: 1280, height: 900 }, windowReadyAttempts: 2, waitForWindow: async () => {},
      executableForApp: async () => identity.executable, makeDirectory: async () => {}, launchProcess: async () => identity,
      observeIdentity: async () => ({ ...identity }), nativeHelper: async (command) => { if (command === 'action') nativeInputs += 1; if (command === 'activate') return { status: 'activated' }; throw new Error('window unavailable'); },
      openBrowserCdp: async () => ({ browserWebSocket: 'ws://127.0.0.1:1/devtools/browser/test', client: { request: async () => ({}), close() {} } }),
      openCdpEventStream: async () => ({ request: async () => ({}), close() {} }), startFixture: async () => ({ origin: 'https://127.0.0.1:8443', close: async () => {} }),
      terminateProcesses: async () => { terminated += 1; },
    });
    await adapter.createPrivateRoot('helium-reference', 'profile', '/private/raw'); await adapter.createPrivateRoot('helium-reference', 'downloads', '/private/raw');
    await expect(adapter.launch('helium-reference', { heliumApp: '/Helium.app' })).rejects.toThrow('native window readiness timeout');
    await adapter.teardown('helium-reference', identity);
    expect(nativeInputs).toBe(0); expect(terminated).toBe(1);
  });

  test('waits for Chromium target visibility to settle to exactly one active page', async () => {
    const identity = { pid: 42, ppid: 1, pgid: 42, sid: 42, start: 'start', executable: '/Browser', executableRealpath: '/Browser', executableSha256: 'a'.repeat(64) };
    let evaluations = 0; let waits = 0;
    const targets = [{ targetId: 'a', type: 'page' }, { targetId: 'b', type: 'page' }];
    const adapter = await createMacOSCaptureAdapters({
      platform: 'darwin', window: { x: 80, y: 80, width: 1280, height: 900 }, targetReadyAttempts: 3, waitForTarget: async () => { waits += 1; }, waitForWindow: async () => {},
      executableForApp: async () => '/Browser', makeDirectory: async () => {}, launchProcess: async () => identity, observeIdentity: async () => identity,
      nativeHelper: async (command) => command === 'activate' ? { status: 'activated' } : { frontmost_pid: 42, window_owner_pid: 42, bounds: { x: 80, y: 80, width: 1280, height: 900 } },
      openBrowserCdp: async () => ({ browserWebSocket: 'ws://127.0.0.1:1/devtools/browser/test', client: { request: async (method, params) => method === 'Target.getTargets' ? { targetInfos: targets } : { sessionId: `${params.targetId}-session` }, close() {} } }),
      openCdpEventStream: async () => ({ request: async () => ({}), close() {} }),
      startFixture: async () => ({ close: async () => {} }), fetch: async () => ({ json: async () => targets.map(({targetId}) => ({ id: targetId, webSocketDebuggerUrl: `ws://127.0.0.1/${targetId}` })) }),
      connectCdp: async (url) => ({ request: async (method) => method === 'Runtime.evaluate' ? { result: { value: ++evaluations <= 2 || url.endsWith('/a') ? 'visible' : 'hidden' } } : {}, close() {} }),
    });
    await adapter.createPrivateRoot('helium-reference', 'profile', '/private/raw'); await adapter.createPrivateRoot('helium-reference', 'downloads', '/private/raw');
    await adapter.launch('helium-reference', { heliumApp: '/Helium.app' });
    const observations = await adapter.observeTargets('helium-reference', 'new-tab', identity, { id: 'x', sequence: 1 });
    expect(observations.filter(({active}) => active).map(({targetId}) => targetId)).toEqual(['a']);
    expect(waits).toBe(2);
  });

  test('activates and requires two consecutive GUI bindings before every native input step', async () => {
    const calls = [];
    let tick = 0;
    const identity = { pid: 42, ppid: 1, pgid: 42, sid: 42, start: 'start', executable: '/Browser', executableRealpath: '/Browser', executableSha256: 'a'.repeat(64) };
    const adapter = await createMacOSCaptureAdapters({
      platform: 'darwin',
      now: () => ++tick,
      observeIdentity: async () => ({ ...identity }),
      nativeHelper: async (command, arguments_) => {
        calls.push([command, ...arguments_]);
        if (command === 'binding') return { frontmost_pid: 42, window_id: 7, window_owner_pid: 42, bounds: { x: 1, y: 2, width: 3, height: 4 } };
        return { status: 'dispatched' };
      },
    });
    const transaction = { id: 'b'.repeat(64), runId: 'helium-reference:run', subject: 'helium-reference', sample: 'back', sequence: 2, sampleStartedAt: 1, actionStartedAt: 1 };
    const receipt = await adapter.inspectGui('helium-reference', 'back', identity, transaction);
    const execution = await adapter.dispatch('helium-reference', 'back', receipt, transaction);

    expect(execution.result).toBe('completed');
    expect(calls.map(([command]) => command)).toEqual(['binding', 'activate', 'binding', 'binding', 'action']);
    expect(execution.nativeAction.steps[0].binding.cg_window_id).toBe(7);
  });

  test('aborts before native input when consecutive GUI bindings disagree', async () => {
    const calls = []; let observation = 0;
    const identity = { pid: 42, ppid: 1, pgid: 42, sid: 42, start: 'start', executable: '/Browser', executableRealpath: '/Browser', executableSha256: 'a'.repeat(64) };
    const adapter = await createMacOSCaptureAdapters({ platform: 'darwin', windowReadyAttempts: 2, waitForWindow: async () => {}, observeIdentity: async () => identity, nativeHelper: async (command) => {
      calls.push(command);
      if (command === 'activate') return { status: 'activated' };
      if (command === 'binding') return { frontmost_pid: 42, window_id: ++observation, window_owner_pid: 42, bounds: { x: 1, y: 2, width: 3, height: 4 }, display: { id: '1' } };
      return { status: 'dispatched' };
    } });
    const receipt = { id: 'r', identity, observedAt: 1, window: { id: 1, ownerPid: 42 } };
    const transaction = { id: 'b'.repeat(64), subject: 'helium-reference', sample: 'back', sequence: 1 };
    await expect(adapter.dispatch('helium-reference', 'back', receipt, transaction)).rejects.toThrow('native window readiness timeout');
    expect(calls).not.toContain('action');
  });

  test('aborts before native input when the receipt process identity has drifted', async () => {
    const calls = []; const expected = { pid: 42, ppid: 1, pgid: 42, sid: 42, start: 'old', executable: '/Browser', executableRealpath: '/Browser', executableSha256: 'a'.repeat(64) };
    const adapter = await createMacOSCaptureAdapters({ platform: 'darwin', now: () => 1, observeIdentity: async () => ({ ...expected, start: 'reused' }), nativeHelper: async (command) => { calls.push(command); return { frontmost_pid: 42, window_id: 7, window_owner_pid: 42 }; } });
    const receipt = { id: 'r', identity: expected, observedAt: 1, window: { id: 7, ownerPid: 42 } };
    const transaction = { id: 'b'.repeat(64), subject: 'helium-reference', sample: 'back', sequence: 1 };
    await expect(adapter.dispatch('helium-reference', 'back', receipt, transaction)).rejects.toThrow('process identity mismatch: start');
    expect(calls).toEqual([]);
  });

  test('captures the tab-close intermediate after Ctrl-Tab and before Cmd-W', async () => {
    const events = []; const identity = { pid: 42, ppid: 1, pgid: 42, sid: 42, start: 'start', executable: '/Browser', executableRealpath: '/Browser', executableSha256: 'a'.repeat(64) };
    const adapter = await createMacOSCaptureAdapters({ platform: 'darwin', now: (() => { let n = 0; return () => ++n; })(), observeIdentity: async () => identity, readBrowserState: async () => { events.push('intermediate'); return {}; }, nativeHelper: async (command, arguments_) => { if (command === 'binding') return { frontmost_pid: 42, window_id: 7, window_owner_pid: 42 }; if (command === 'activate') return {}; events.push(JSON.parse(arguments_[2]).key); return {}; } });
    const receipt = { id: 'r', identity, observedAt: 1, window: { id: 7, ownerPid: 42 } }; const transaction = { id: 'b'.repeat(64), subject: 'helium-reference', sample: 'tab-close', sequence: 7 };
    const execution = await adapter.dispatch('helium-reference', 'tab-close', receipt, transaction, { afterStep: async () => await adapter.captureIntermediate('helium-reference', 'tab-close', identity) });
    expect(events).toEqual(['tab', 'intermediate', 'w']);
    expect(execution.intermediate.kind).toBe('tab-close');
  });

  test('completes an injected full lifecycle with validator-accepted canonical output and publishes last', async () => {
    const root = await mkdtemp(join(await realpath(tmpdir()), 'macos-capture-'));
    const repository = join(root, 'repository'); const external = join(root, 'external');
    await mkdir(repository); await mkdir(external);
    const paths = { duntonApp: join(external, 'Dunton.app'), duntonApplicationEvidence: join(external, 'application.json'), heliumApp: join(external, 'Helium.app'), heliumEvidence: join(external, 'helium.json'), rawParent: join(external, 'raw'), captureEvidence: join(external, 'capture.json') };
    for (const app of [paths.duntonApp, paths.heliumApp]) { await mkdir(join(app, 'Contents', 'MacOS'), { recursive: true }); await writeFile(join(app, 'Contents', 'MacOS', 'Browser'), app); }
    await writeFile(paths.duntonApplicationEvidence, '{}'); await writeFile(paths.heliumEvidence, '{}');
    const contract = JSON.parse(await readFile(new URL('../contract.json', import.meta.url), 'utf8'));
    const events = []; const commandCalls = []; let tick = 0; let currentPid = 40; let archivedFiles; let actionCount=0;
    const subjectForPort = (port) => port === '9222' ? 'helium-reference' : 'dunton';
    const identity = (subject) => { const pid = subject === 'helium-reference' ? 41 : 42; const executable = join(paths[subject === 'helium-reference' ? 'heliumApp' : 'duntonApp'], 'Contents', 'MacOS', 'Browser'); return { pid, ppid: 1, pgid: pid, sid: pid, start: `start-${pid}`, executable, executableRealpath: executable, executableSha256: subject === 'helium-reference' ? 'a'.repeat(64) : 'b'.repeat(64) }; };
    const pageState=()=>actionCount===0||actionCount===4?['https://127.0.0.1:8443/','Browse A']:actionCount>=16&&actionCount<19?['chrome://downloads/','Downloads']:actionCount>=19&&actionCount<20?['chrome://extensions/','Extensions']:actionCount>=20?['chrome://settings/','Settings']:['https://127.0.0.1:8443/page','Browse B'];
    const activeSecond=()=>actionCount===7||actionCount===9; const twoTargets=()=>actionCount>=7&&actionCount<10;
    const listing = (subject) => {const [url,title]=pageState();const rows=[{id:`${subject}-target`,type:'page',url,title,webSocketDebuggerUrl:`ws://127.0.0.1/${subject}-target`}];if(twoTargets())rows.push({id:`${subject}-target-2`,type:'page',url:'chrome://newtab/',title:'New Tab',webSocketDebuggerUrl:`ws://127.0.0.1/${subject}-target-2`});return rows;};
    const adapters = await createMacOSCaptureAdapters({
      platform: 'darwin', now: () => ++tick,
      executableForApp: async (app) => join(app, 'Contents', 'MacOS', 'Browser'),
      startFixture: async () => ({ origin: 'https://127.0.0.1:8443', addressEntryUrl: 'https://127.0.0.1:8443/page', downloadUrl: 'https://127.0.0.1:8443/download.txt', downloadName: 'download.txt', close: async () => { events.push('fixture-close'); } }),
      launchProcess: async (executable, arguments_) => { const subject = executable.includes('Helium') ? 'helium-reference' : 'dunton'; actionCount=0; currentPid = identity(subject).pid; const netlog = arguments_.find((value) => value.startsWith('--log-net-log=')).slice('--log-net-log='.length); await writeFile(netlog, '{"events":[]}'); const downloads = arguments_.find((value) => value.startsWith('--download-default-directory=')).slice('--download-default-directory='.length); await writeFile(join(downloads, 'download.txt'), 'download'); return identity(subject); },
      openBrowserCdp: async (profile, receive) => { const subject = profile.includes('helium-reference') ? 'helium-reference' : 'dunton'; const port = subject === 'helium-reference' ? 9222 : 9223; receive({ method: 'Browser.downloadWillBegin', params: { guid: 'download-guid', url: 'https://127.0.0.1:8443/download.txt', suggestedFilename: 'download.txt' } }); receive({ method: 'Browser.downloadProgress', params: { guid: 'download-guid', state: 'completed', receivedBytes: 8, totalBytes: 8 } }); return { browserWebSocket: `ws://127.0.0.1:${port}/devtools/browser/${subject}`, client: { request: async (method,params) => method === 'Target.getTargets' ? { targetInfos: listing(subject).map(({ id, type, url, title }) => ({ targetId: id, type, url, title })) } : method === 'Target.attachToTarget' ? { sessionId: `${params.targetId}-session` } : {}, close() {} } }; },
      connectCdp: async (url) => ({ request: async (method, params) => method === 'Runtime.evaluate' ? { result: { value: params.expression === 'document.visibilityState' ? (url.endsWith('target-2')===activeSecond()?'visible':'hidden') : { innerWidth: 1240, innerHeight: 800, devicePixelRatio: 2, visualViewportScale: 1 } } } : method === 'Page.getNavigationHistory' ? (url.endsWith('target-2')?{currentIndex:0,entries:[{id:2,url:'chrome://newtab/',title:'New Tab',transitionType:'typed'}]}:{currentIndex:actionCount===0||actionCount===4?0:1,entries:[{id:0,url:'https://127.0.0.1:8443/',title:'Browse A',transitionType:'typed'},{id:1,url:'https://127.0.0.1:8443/page',title:'Browse B',transitionType:'typed'}]}) : {}, close() {} }),
      fetch: async (url) => ({ json: async () => listing(subjectForPort(new URL(url).port)) }),
      observeIdentity: async (expected) => ({ ...expected }), terminateProcesses: async () => { events.push('terminate'); },
      publishPacket: async (packet, output) => { events.push('publish'); await writeFile(output,`${canonicalJson(packet)}\n`); },
      createArchive: async (source, output) => { archivedFiles = (await treeManifest(source)).filter(({ type }) => type === 'file').map(({ path }) => path).sort(); await writeFile(output, 'archive'); events.push('archive'); }, verifyArchive: async (_archive,_digest,output) => await cp(paths.rawParent,output,{recursive:true}),
      nativeHelper: async (command, arguments_) => command === 'preflight' ? { accessibility: true, screen_recording: true } : command === 'activate' ? { status: 'activated' } : command === 'binding' ? { frontmost_pid: Number(arguments_[0]), window_id: Number(arguments_[0]) + 100, window_owner_pid: Number(arguments_[0]), bounds: { x: 80, y: 80, width: 1280, height: 900 }, display: { id: '42', backing_scale_factor: 2, frame_points: { x: 0, y: 0, width: 1600, height: 1000 } } } : command === 'accessibility' ? { tree: { role: 'AXWindow', identifier: null, name: 'Browser', bounds_points: { x: 80, y: 80, width: 1280, height: 900 }, visible: true, enabled: true, focused: true, value: null, children: [{ role: 'AXWebArea', identifier: 'page', name: 'Page', bounds_points: { x: 100, y: 140, width: 1240, height: 800 }, visible: true, enabled: true, focused: true, value: null, children: [] }] } } : (actionCount++,{ status: 'dispatched' }),
      readImageMetadata: async () => ({ pixel_width: 2560, pixel_height: 1800 }),
      runCommand: async (command, arguments_) => {
        commandCalls.push({ command, arguments_ });
        if (command === '/usr/bin/which') return { stdout: `${arguments_[0] === 'codesign' ? '/usr/bin/codesign' : '/usr/bin/true'}\n`, stderr: '' };
        if (command === '/bin/ps') return { stdout: `${currentPid} 1\n`, stderr: '' };
        if (command.endsWith('screencapture')) { await writeFile(arguments_.at(-1), 'PNG'); return { stdout: '', stderr: '' }; }
        return { stdout: '1\n', stderr: '' };
      },
    });
    const argv = ['--dunton-app',paths.duntonApp,'--dunton-application-evidence',paths.duntonApplicationEvidence,'--helium-app',paths.heliumApp,'--helium-evidence',paths.heliumEvidence,'--raw-parent',paths.rawParent,'--capture-evidence',paths.captureEvidence];

    const packet = await captureBrowse({ argv, contract, repositoryRoot: repository, dependencies: adapters });

    expect(packet.schema).toBe('dunton-browser-browse-capture/v1');
    expect(JSON.parse(await readFile(paths.captureEvidence, 'utf8'))).toEqual(packet);
    const rawManifest = JSON.parse(await readFile(join(paths.rawParent, 'manifest.json'), 'utf8'));
    expect(archivedFiles).toEqual([...rawManifest.members.map(({ path }) => path), 'manifest.json'].sort());
    const capturedGeometry = JSON.parse(await readFile(join(paths.rawParent, 'subjects/dunton/geometry/0.json'), 'utf8'));
    expect(deriveGeometry(capturedGeometry).edge_backing_px).toEqual({ left: 40, right: 40, top: 120, bottom: 80 });
    expect(events.slice(-2)).toEqual(['archive', 'publish']);
    expect(commandCalls.filter(({ command }) => command === '/usr/bin/codesign').every(({ arguments_ }) => arguments_[0] === '--verify')).toBe(true);
    await validateBrowse({captureEvidence:paths.captureEvidence,contractPath:await realpath(new URL('../contract.json',import.meta.url)),repositoryRoot:root,verdictOutput:join(external,'machine-verdict.json'),dependencies:{verifyArchive:async (_archive,_digest,output)=>await cp(paths.rawParent,output,{recursive:true})}});
    await rm(root, { recursive: true });
  });
});
