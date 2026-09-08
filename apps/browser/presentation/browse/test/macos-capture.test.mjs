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

  test('keeps zero-area accessibility descendants as bounded nodes because Chromium reports empty containers with 0-point width or height', () => {
    // Observed in every sample of real run 20260908T195915Z: a 0-wide toolbar spacer, a 0-tall collapsed infobar container,
    // and a 0x0 group at the window origin. The validator already accepts these (allowZero); the capture side must agree,
    // otherwise no real capture can ever finalize.
    const input = geometryAuthorities();
    const empty = (bounds_points) => ({ role: 'AXGroup', identifier: null, name: '', bounds_points, visible: true, enabled: true, focused: false, value: null, children: [] });
    input.accessibility.tree.children.push(empty({ x: 1227, y: 116, width: 0, height: 24 }), empty({ x: 83, y: 189, width: 1274, height: 0 }), empty({ x: 80, y: 80, width: 0, height: 0 }));
    const result = finalizeGeometryAuthorities(input);
    expect(result.renderer.identifier).toBe('page');
    expect(result.nodes.filter((node) => node.role === 'AXGroup').map((node) => node.bounds_points)).toEqual([{ x: 1227, y: 116, width: 0, height: 24 }, { x: 83, y: 189, width: 1274, height: 0 }, { x: 80, y: 80, width: 0, height: 0 }]);
  });

  test('still rejects negative or non-finite accessibility descendant bounds', () => {
    const input = geometryAuthorities();
    input.accessibility.tree.children.push({ role: 'AXGroup', identifier: null, name: '', bounds_points: { x: 0, y: 0, width: -1, height: 10 }, visible: true, enabled: true, focused: false, value: null, children: [] });
    expect(() => finalizeGeometryAuthorities(input)).toThrow('Accessibility bounds unavailable');
    const nan = geometryAuthorities();
    nan.accessibility.tree.children.push({ role: 'AXGroup', identifier: null, name: '', bounds_points: { x: 0, y: 0, width: Number.NaN, height: 10 }, visible: true, enabled: true, focused: false, value: null, children: [] });
    expect(() => finalizeGeometryAuthorities(nan)).toThrow('Accessibility bounds unavailable');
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

  test('holds a wake lock exactly once when the caller supplies one, and needs none by default', async () => {
    let calls = 0;
    await createMacOSCaptureAdapters({ platform: 'darwin', spawnWakeLock: () => { calls += 1; } });
    expect(calls).toBe(1);
    await expect(createMacOSCaptureAdapters({ platform: 'darwin' })).resolves.toBeTruthy();
  });

  test('ignores a browser helper that exited between the process snapshot and its identity read, but not a live one', async () => {
    const identity = { pid: 42, executable: '/Browser' };
    const runCommand = async (command) => command === '/bin/ps' ? { stdout: '42 1\n77 42\n78 42\n' } : { stdout: '' };
    const gone = await createMacOSCaptureAdapters({ platform: 'darwin', runCommand, isAlive: (pid) => pid !== 78, observeDescendantIdentity: async (pid) => { if (pid === 78) throw new Error('/bin/ps exited 1'); return { pid, executable: `/Helper-${pid}` }; } });
    const evidence = await gone.collectCumulativeEvidence('dunton', identity);
    expect(evidence.processes).toEqual(['/Browser', '/Helper-77']);
    const live = await createMacOSCaptureAdapters({ platform: 'darwin', runCommand, isAlive: () => true, observeDescendantIdentity: async () => { throw new Error('/bin/ps exited 1'); } });
    await expect(live.collectCumulativeEvidence('dunton', identity)).rejects.toThrow('/bin/ps exited 1');
    const zombieAware = async (command, arguments_) => command === '/bin/ps' ? { stdout: arguments_.includes('stat=') ? 'Z+\n' : '42 1\n78 42\n' } : { stdout: '' };
    const zombie = await createMacOSCaptureAdapters({ platform: 'darwin', runCommand: zombieAware, observeDescendantIdentity: async () => { throw new Error('process session authority unavailable'); } });
    expect((await zombie.collectCumulativeEvidence('dunton', identity)).processes).toEqual(['/Browser']);
    let reads = 0;
    const midExec = await createMacOSCaptureAdapters({ platform: 'darwin', runCommand, isAlive: async () => true, waitForWindow: async () => {}, observeDescendantIdentity: async (pid) => { if (++reads < 3) throw new Error("ENOENT: no such file or directory, lstat '(Dunton Helper)'"); return { pid, executable: '/Helper-ready' }; } });
    expect((await midExec.collectCumulativeEvidence('dunton', identity)).processes).toEqual(['/Browser', '/Helper-ready', '/Helper-ready']);
    expect(reads).toBe(4);
  });

  test('records descendant identities with the helper session id so teardown revalidation compares like with like', async () => {
    const { spawn } = await import('node:child_process');
    const child = spawn('/bin/sleep', ['30'], { stdio: 'ignore' });
    try {
      const identity = { pid: 42, executable: '/Browser', sid: 42 };
      const runCommand = async (command) => command === '/bin/ps' ? { stdout: `42 1\n${child.pid} 42\n` } : { stdout: '' };
      let terminated;
      const adapter = await createMacOSCaptureAdapters({ platform: 'darwin', runCommand, nativeHelper: async (command) => command === 'process-session' ? { sid: 4242 } : { accessibility: true, screen_recording: true }, terminateProcesses: async (identities) => { terminated = identities; } });
      await adapter.collectCumulativeEvidence('dunton', identity);
      await adapter.teardown('dunton');
      expect(terminated.map(({ pid, sid }) => ({ pid, sid }))).toEqual([{ pid: 42, sid: 42 }, { pid: child.pid, sid: 4242 }]);
    } finally { child.kill(); }
  });

  test('waits for the browser to exit on its own after Browser.close so Chromium can finalize its NetLog, but only for a bounded time', async () => {
    const build = async (liveChecksBeforeExit) => { let checks = 0; let waits = 0; const adapter = await createMacOSCaptureAdapters({ platform: 'darwin', browserExitAttempts: 5, waitForWindow: async () => { waits += 1; }, isAlive: async () => ++checks <= liveChecksBeforeExit }); await adapter.requestBrowserClose('dunton', { pid: 42 }); return waits; };
    expect(await build(2)).toBe(2);
    expect(await build(Infinity)).toBe(5);
  });

  test('fails before launch when the capture process lacks a required macOS permission', async () => {
    const adapter = await createMacOSCaptureAdapters({ platform: 'darwin', nativeHelper: async () => ({ accessibility: true, screen_recording: false }) });
    await expect(adapter.canonicalizeInputs({ paths: {}, repositoryRoot: '/repo', argv: [], contract: { window: { x: 80, y: 80, width: 1280, height: 900 } } })).rejects.toThrow('Screen Recording authorization is required');
  });

  test('launches the exact bundle executable with isolated Chromium evidence flags', async () => {
    const launches = []; const browserRequests = []; let eventStreamOpened = false; let windowChecks = 0;
    const launchedIdentity = { pid: 42, ppid: 1, pgid: 42, sid: 42, start: 'start', executable: '/Dunton.app/Contents/MacOS/Browser', executableRealpath: '/Dunton.app/Contents/MacOS/Browser', executableSha256: 'a'.repeat(64) };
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
    await adapter.createPrivateRoot('dunton', 'profile', '/private/raw');
    await adapter.createPrivateRoot('dunton', 'downloads', '/private/raw');

    const identity = await adapter.launch('dunton', { duntonApp: '/Dunton.app' });

    expect(identity.pid).toBe(42);
    expect(launches).toHaveLength(1);
    expect(launches[0].executable).toBe('/Dunton.app/Contents/MacOS/Browser');
    expect(launches[0].arguments_).toContain('--user-data-dir=/private/raw/dunton/profile');
    expect(launches[0].arguments_).toContain('--download-default-directory=/private/raw/dunton/downloads');
    expect(launches[0].arguments_).toContain('--remote-debugging-address=127.0.0.1');
    expect(launches[0].arguments_).toContain('--remote-debugging-port=0');
    expect(launches[0].arguments_).toContain('--window-position=80,80');
    expect(launches[0].arguments_).toContain('--window-size=1280,900');
    expect(launches[0].arguments_).toContain('--use-mock-keychain');
    expect(launches[0].arguments_).toContain('--log-net-log=/private/raw/dunton/netlog.json');
    expect(browserRequests).toContainEqual({ method: 'Browser.setDownloadBehavior', params: { behavior: 'allow', downloadPath: '/private/raw/dunton/downloads', eventsEnabled: true } });
    expect(eventStreamOpened).toBe(false);
    expect(windowChecks).toBe(2);
  });

  test('times out before native input when the bound window never becomes ready', async () => {
    const identity = { pid: 42, ppid: 1, pgid: 42, sid: 42, start: 'start', executable: '/Dunton.app/Contents/MacOS/Browser', executableRealpath: '/Dunton.app/Contents/MacOS/Browser', executableSha256: 'a'.repeat(64) };
    let nativeInputs = 0; let terminated = 0;
    const adapter = await createMacOSCaptureAdapters({
      platform: 'darwin', window: { x: 80, y: 80, width: 1280, height: 900 }, windowReadyAttempts: 2, waitForWindow: async () => {},
      executableForApp: async () => identity.executable, makeDirectory: async () => {}, launchProcess: async () => identity,
      observeIdentity: async () => ({ ...identity }), nativeHelper: async (command) => { if (command === 'action') nativeInputs += 1; if (command === 'activate') return { status: 'activated' }; throw new Error('window unavailable'); },
      openBrowserCdp: async () => ({ browserWebSocket: 'ws://127.0.0.1:1/devtools/browser/test', client: { request: async () => ({}), close() {} } }),
      openCdpEventStream: async () => ({ request: async () => ({}), close() {} }), startFixture: async () => ({ origin: 'https://127.0.0.1:8443', close: async () => {} }),
      terminateProcesses: async () => { terminated += 1; },
    });
    await adapter.createPrivateRoot('dunton', 'profile', '/private/raw'); await adapter.createPrivateRoot('dunton', 'downloads', '/private/raw');
    await expect(adapter.launch('dunton', { duntonApp: '/Dunton.app' })).rejects.toThrow('native window readiness timeout');
    await adapter.teardown('dunton', identity);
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
    await adapter.createPrivateRoot('dunton', 'profile', '/private/raw'); await adapter.createPrivateRoot('dunton', 'downloads', '/private/raw');
    await adapter.launch('dunton', { duntonApp: '/Dunton.app' });
    const observations = await adapter.observeTargets('dunton', 'new-tab', identity, { id: 'x', sequence: 1 });
    expect(observations.filter(({active}) => active).map(({targetId}) => targetId)).toEqual(['a']);
    expect(waits).toBe(2);
  });

  const timeoutProbeAdapter = async (timeoutsBeforeAnswer, options = {}) => {
    const identity = { pid: 42, ppid: 1, pgid: 42, sid: 42, start: 'start', executable: '/Browser', executableRealpath: '/Browser', executableSha256: 'a'.repeat(64) };
    const counters = { waits: 0, timeouts: 0 };
    const targets = [{ targetId: 'a', type: 'page' }];
    const adapter = await createMacOSCaptureAdapters({
      platform: 'darwin', window: { x: 80, y: 80, width: 1280, height: 900 }, targetReadyAttempts: 10, waitForTarget: async () => { counters.waits += 1; }, waitForWindow: async () => {},
      executableForApp: async () => '/Browser', makeDirectory: async () => {}, launchProcess: async () => identity, observeIdentity: async () => identity,
      nativeHelper: async (command) => command === 'activate' ? { status: 'activated' } : { frontmost_pid: 42, window_owner_pid: 42, bounds: { x: 80, y: 80, width: 1280, height: 900 } },
      openBrowserCdp: async () => ({ browserWebSocket: 'ws://127.0.0.1:1/devtools/browser/test', client: { request: async (method, params) => method === 'Target.getTargets' ? { targetInfos: targets } : { sessionId: `${params.targetId}-session` }, close() {} } }),
      openCdpEventStream: async () => ({ request: async () => ({}), close() {} }),
      startFixture: async () => ({ close: async () => {} }), fetch: async () => ({ json: async () => targets.map(({targetId}) => ({ id: targetId, webSocketDebuggerUrl: `ws://127.0.0.1/${targetId}` })) }),
      connectCdp: async () => ({ request: async (method) => {
        if (method === 'Runtime.evaluate' && counters.timeouts < timeoutsBeforeAnswer) { counters.timeouts += 1; throw Object.assign(new Error('CDP request timed out: Runtime.evaluate'), { code: 'CDP_REQUEST_TIMEOUT' }); }
        return method === 'Runtime.evaluate' ? { result: { value: 'visible' } } : {};
      }, close() {} }),
      ...options,
    });
    await adapter.createPrivateRoot('dunton', 'profile', '/private/raw'); await adapter.createPrivateRoot('dunton', 'downloads', '/private/raw');
    await adapter.launch('dunton', { duntonApp: '/Dunton.app' });
    return { adapter, identity, counters };
  };

  test('helper announces itself as an accessibility client and waits bounded for the AXWebArea because Chromium builds the web tree lazily', async () => {
    // Twelve real runs (2026-09-05 and 2026-09-08) captured 0 AXWebArea nodes in every sample: Chromium exposes web content only after
    // an assistive-technology client sets the app-level AXEnhancedUserInterface flag (the one VoiceOver uses). Live probe 2026-09-08:
    // AXManualAccessibility is unsupported by this build (-25205); AXEnhancedUserInterface made the AXWebArea appear within ~2 s.
    const helper = await readFile(new URL('../native/macos-capture-helper.swift', import.meta.url), 'utf8');
    const enable = helper.indexOf('func enableRendererAccessibility'); const snapshotEntry = helper.indexOf('func accessibilitySnapshot');
    expect(enable).toBeGreaterThan(-1); expect(snapshotEntry).toBeGreaterThan(-1);
    expect(helper).toContain('"AXEnhancedUserInterface" as CFString');
    expect(helper).not.toContain('AXManualAccessibility');
    expect(helper).toContain('let rendererAccessibilityTimeoutSeconds');
    expect(helper).toContain('containsWebArea(tree) || Date() >= deadline');
    expect(helper).toContain('"renderer_accessibility"');
  });

  test('helper binds the CGWindow whose bounds equal the focused Accessibility window because transient child windows sit in front of it', async () => {
    // Real run 20260908T201611Z: after `download`, CGWindowList's front-most layer-0 window for the PID was the 320x68 download bubble
    // (samples 8-10), while the focused AXWindow stayed the 1280x900 browser window; finalize then failed on receipt/CGWindow mismatch.
    const helper = await readFile(new URL('../native/macos-capture-helper.swift', import.meta.url), 'utf8');
    expect(helper).toContain('func focusedWindowBounds');
    const binding = helper.slice(helper.indexOf('func windowBinding'), helper.indexOf('func keyWindowState'));
    expect(binding).toContain('focusedWindowBounds(pid: pid)');
    expect(binding).toContain('candidates.count == 1');
    expect(binding).not.toContain('rows.first(where:');
    expect(helper).toContain('case "binding": requireAccessibility()');
  });

  test('re-observes when a per-target CDP probe times out because a chrome:// navigation swaps renderer processes mid-probe', async () => {
    // Real run 20260908T200235Z: sample 10 (`extensions`) timed out once on `Runtime.evaluate` (5 s) while the page moved to the WebUI renderer.
    // A timed-out probe is an unstable observation, not proof of a hung page; the loop must retry within its existing bound.
    const { adapter, identity, counters } = await timeoutProbeAdapter(2);
    const observations = await adapter.observeTargets('dunton', 'extensions', identity, { id: 'x', sequence: 10 });
    expect(observations.filter(({ active }) => active).map(({ targetId }) => targetId)).toEqual(['a']);
    expect(counters.timeouts).toBe(2);
    expect(counters.waits).toBeGreaterThanOrEqual(2);
  });

  test('fails closed when per-target CDP probes keep timing out past the bounded retry budget', async () => {
    const { adapter, identity, counters } = await timeoutProbeAdapter(Number.POSITIVE_INFINITY, { targetProbeTimeoutRetries: 2 });
    await expect(adapter.observeTargets('dunton', 'extensions', identity, { id: 'x', sequence: 10 })).rejects.toThrow('CDP request timed out: Runtime.evaluate');
    expect(counters.timeouts).toBe(3);
  });

  test('does not swallow non-timeout CDP probe failures', async () => {
    const { adapter, identity } = await timeoutProbeAdapter(0, { connectCdp: async () => ({ request: async () => { throw new Error('target CDP endpoint closed'); }, close() {} }) });
    await expect(adapter.observeTargets('dunton', 'extensions', identity, { id: 'x', sequence: 10 })).rejects.toThrow('target CDP endpoint closed');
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
    const transaction = { id: 'b'.repeat(64), runId: 'dunton:run', subject: 'dunton', sample: 'back', sequence: 2, sampleStartedAt: 1, actionStartedAt: 1 };
    const receipt = await adapter.inspectGui('dunton', 'back', identity, transaction);
    const execution = await adapter.dispatch('dunton', 'back', receipt, transaction);

    expect(execution.result).toBe('completed');
    expect(calls.map(([command]) => command)).toEqual(['binding', 'activate', 'binding', 'binding', 'action']);
    expect(execution.nativeAction.steps[0].binding.cg_window_id).toBe(7);
  });

  test('fails the step when the native helper refuses to post because the application is not frontmost', async () => {
    const identity = { pid: 42, ppid: 1, pgid: 42, sid: 42, start: 'start', executable: '/Browser', executableRealpath: '/Browser', executableSha256: 'a'.repeat(64) };
    const adapter = await createMacOSCaptureAdapters({ platform: 'darwin', now: () => 1, observeIdentity: async () => ({ ...identity }), nativeHelper: async (command) => {
      if (command === 'binding') return { frontmost_pid: 42, window_id: 7, window_owner_pid: 42, bounds: { x: 1, y: 2, width: 3, height: 4 } };
      if (command === 'activate') return { status: 'activated' };
      return { status: 'not-dispatched', reason: 'target application is not frontmost at post time', key_window: { app_is_frontmost: false } };
    } });
    const transaction = { id: 'b'.repeat(64), runId: 'dunton:run', subject: 'dunton', sample: 'back', sequence: 2, sampleStartedAt: 1, actionStartedAt: 1 };
    const receipt = await adapter.inspectGui('dunton', 'back', identity, transaction);
    await expect(adapter.dispatch('dunton', 'back', receipt, transaction)).rejects.toThrow('native input not dispatched: target application is not frontmost at post time');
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
    const transaction = { id: 'b'.repeat(64), subject: 'dunton', sample: 'back', sequence: 1 };
    await expect(adapter.dispatch('dunton', 'back', receipt, transaction)).rejects.toThrow('native window readiness timeout');
    expect(calls).not.toContain('action');
  });

  test('aborts before native input when the receipt process identity has drifted', async () => {
    const calls = []; const expected = { pid: 42, ppid: 1, pgid: 42, sid: 42, start: 'old', executable: '/Browser', executableRealpath: '/Browser', executableSha256: 'a'.repeat(64) };
    const adapter = await createMacOSCaptureAdapters({ platform: 'darwin', now: () => 1, observeIdentity: async () => ({ ...expected, start: 'reused' }), nativeHelper: async (command) => { calls.push(command); return { frontmost_pid: 42, window_id: 7, window_owner_pid: 42 }; } });
    const receipt = { id: 'r', identity: expected, observedAt: 1, window: { id: 7, ownerPid: 42 } };
    const transaction = { id: 'b'.repeat(64), subject: 'dunton', sample: 'back', sequence: 1 };
    await expect(adapter.dispatch('dunton', 'back', receipt, transaction)).rejects.toThrow('process identity mismatch: start');
    expect(calls).toEqual([]);
  });

  test('captures the tab-close intermediate after Ctrl-Tab and before Cmd-W', async () => {
    const events = []; const identity = { pid: 42, ppid: 1, pgid: 42, sid: 42, start: 'start', executable: '/Browser', executableRealpath: '/Browser', executableSha256: 'a'.repeat(64) };
    const adapter = await createMacOSCaptureAdapters({ platform: 'darwin', now: (() => { let n = 0; return () => ++n; })(), observeIdentity: async () => identity, readBrowserState: async () => { events.push('intermediate'); return {}; }, nativeHelper: async (command, arguments_) => { if (command === 'binding') return { frontmost_pid: 42, window_id: 7, window_owner_pid: 42 }; if (command === 'activate') return {}; events.push(JSON.parse(arguments_[2]).key); return { status: 'dispatched' }; } });
    const receipt = { id: 'r', identity, observedAt: 1, window: { id: 7, ownerPid: 42 } }; const transaction = { id: 'b'.repeat(64), subject: 'dunton', sample: 'tab-close', sequence: 7 };
    const execution = await adapter.dispatch('dunton', 'tab-close', receipt, transaction, { afterStep: async () => await adapter.captureIntermediate('dunton', 'tab-close', identity) });
    expect(events).toEqual(['tab', 'intermediate', 'w']);
    expect(execution.intermediate.kind).toBe('tab-close');
  });

  test('completes an injected full lifecycle with validator-accepted canonical output and publishes last', async () => {
    const root = await mkdtemp(join(await realpath(tmpdir()), 'macos-capture-'));
    const repository = join(root, 'repository'); const external = join(root, 'external');
    await mkdir(repository); await mkdir(external);
    const paths = { duntonApp: join(external, 'Dunton.app'), duntonApplicationEvidence: join(external, 'application.json'), rawParent: join(external, 'raw'), captureEvidence: join(external, 'capture.json') };
    await mkdir(join(paths.duntonApp, 'Contents', 'MacOS'), { recursive: true }); await writeFile(join(paths.duntonApp, 'Contents', 'MacOS', 'Browser'), paths.duntonApp);
    await writeFile(paths.duntonApplicationEvidence, '{}');
    const contract = JSON.parse(await readFile(new URL('../contract.json', import.meta.url), 'utf8'));
    const events = []; const commandCalls = []; let tick = 0; let currentPid = 40; let archivedFiles; let actionCount=0;
    const identity = () => { const pid = 42; const executable = join(paths.duntonApp, 'Contents', 'MacOS', 'Browser'); return { pid, ppid: 1, pgid: pid, sid: pid, start: `start-${pid}`, executable, executableRealpath: executable, executableSha256: 'b'.repeat(64) }; };
    const pageState=()=>actionCount===0||actionCount===4?['https://127.0.0.1:8443/','Browse A']:actionCount>=16&&actionCount<19?['chrome://downloads/','Downloads']:actionCount>=19&&actionCount<20?['chrome://extensions/','Extensions']:actionCount>=20?['chrome://settings/','Settings']:['https://127.0.0.1:8443/page','Browse B'];
    const activeSecond=()=>actionCount===7||actionCount===9; const twoTargets=()=>actionCount>=7&&actionCount<10;
    const listing = () => {const [url,title]=pageState();const rows=[{id:'dunton-target',type:'page',url,title,webSocketDebuggerUrl:'ws://127.0.0.1/dunton-target'}];if(twoTargets())rows.push({id:'dunton-target-2',type:'page',url:'chrome://newtab/',title:'New Tab',webSocketDebuggerUrl:'ws://127.0.0.1/dunton-target-2'});return rows;};
    const adapters = await createMacOSCaptureAdapters({
      isAlive: async () => false, // the stubbed browser exits as soon as Browser.close is requested
      platform: 'darwin', now: () => ++tick,
      executableForApp: async (app) => join(app, 'Contents', 'MacOS', 'Browser'),
      startFixture: async () => ({ origin: 'https://127.0.0.1:8443', addressEntryUrl: 'https://127.0.0.1:8443/page', downloadUrl: 'https://127.0.0.1:8443/download.txt', downloadName: 'download.txt', close: async () => { events.push('fixture-close'); } }),
      launchProcess: async (executable, arguments_) => { actionCount=0; currentPid = identity().pid; const netlog = arguments_.find((value) => value.startsWith('--log-net-log=')).slice('--log-net-log='.length); await writeFile(netlog, '{"events":[]}'); const downloads = arguments_.find((value) => value.startsWith('--download-default-directory=')).slice('--download-default-directory='.length); await writeFile(join(downloads, 'download.txt'), 'download'); return identity(); },
      openBrowserCdp: async (profile, receive) => { receive({ method: 'Browser.downloadWillBegin', params: { guid: 'download-guid', url: 'https://127.0.0.1:8443/download.txt', suggestedFilename: 'download.txt' } }); receive({ method: 'Browser.downloadProgress', params: { guid: 'download-guid', state: 'completed', receivedBytes: 8, totalBytes: 8 } }); return { browserWebSocket: 'ws://127.0.0.1:9223/devtools/browser/dunton', client: { request: async (method,params) => method === 'Target.getTargets' ? { targetInfos: listing().map(({ id, type, url, title }) => ({ targetId: id, type, url, title })) } : method === 'Target.attachToTarget' ? { sessionId: `${params.targetId}-session` } : {}, close() {} } }; },
      connectCdp: async (url) => ({ request: async (method, params) => method === 'Runtime.evaluate' ? { result: { value: params.expression === 'document.visibilityState' ? (url.endsWith('target-2')===activeSecond()?'visible':'hidden') : { innerWidth: 1280, innerHeight: 840, devicePixelRatio: 2, visualViewportScale: 1 } } } : method === 'Page.getNavigationHistory' ? (url.endsWith('target-2')?{currentIndex:0,entries:[{id:2,url:'chrome://newtab/',title:'New Tab',transitionType:'typed'}]}:{currentIndex:actionCount===0||actionCount===4?0:1,entries:[{id:0,url:'https://127.0.0.1:8443/',title:'Browse A',transitionType:'typed'},{id:1,url:'https://127.0.0.1:8443/page',title:'Browse B',transitionType:actionCount>=6?'reload':'typed'}]}) : {}, close() {} }),
      fetch: async () => ({ json: async () => listing() }),
      observeIdentity: async (expected) => ({ ...expected }), terminateProcesses: async () => { events.push('terminate'); },
      publishPacket: async (packet, output) => { events.push('publish'); await writeFile(output,`${canonicalJson(packet)}\n`); },
      createArchive: async (source, output) => { archivedFiles = (await treeManifest(source)).filter(({ type }) => type === 'file').map(({ path }) => path).sort(); await writeFile(output, 'archive'); events.push('archive'); }, verifyArchive: async (_archive,_digest,output) => await cp(paths.rawParent,output,{recursive:true}),
      nativeHelper: async (command, arguments_) => command === 'preflight' ? { accessibility: true, screen_recording: true } : command === 'activate' ? { status: 'activated' } : command === 'binding' ? { frontmost_pid: Number(arguments_[0]), window_id: Number(arguments_[0]) + 100, window_owner_pid: Number(arguments_[0]), bounds: { x: 80, y: 80, width: 1280, height: 900 }, display: { id: '42', backing_scale_factor: 2, frame_points: { x: 0, y: 0, width: 1600, height: 1000 } } } : command === 'accessibility' ? { tree: { role: 'AXWindow', identifier: null, name: 'Browser', bounds_points: { x: 80, y: 80, width: 1280, height: 900 }, visible: true, enabled: true, focused: true, value: null, children: [{ role: 'AXWebArea', identifier: 'page', name: 'Page', bounds_points: { x: 80, y: 140, width: 1280, height: 840 }, visible: true, enabled: true, focused: true, value: null, children: [] }] } } : (actionCount++,{ status: 'dispatched' }),
      readImageMetadata: async () => ({ pixel_width: 2560, pixel_height: 1800 }),
      runCommand: async (command, arguments_) => {
        commandCalls.push({ command, arguments_ });
        if (command === '/usr/bin/which') return { stdout: `${arguments_[0] === 'codesign' ? '/usr/bin/codesign' : '/usr/bin/true'}\n`, stderr: '' };
        if (command === '/bin/ps') return { stdout: `${currentPid} 1\n`, stderr: '' };
        if (command.endsWith('screencapture')) { await writeFile(arguments_.at(-1), 'PNG'); return { stdout: '', stderr: '' }; }
        return { stdout: '1\n', stderr: '' };
      },
    });
    const argv = ['--dunton-app',paths.duntonApp,'--dunton-application-evidence',paths.duntonApplicationEvidence,'--raw-parent',paths.rawParent,'--capture-evidence',paths.captureEvidence];

    const packet = await captureBrowse({ argv, contract, repositoryRoot: repository, dependencies: adapters });

    expect(packet.schema).toBe('dunton-browser-browse-capture/v1');
    expect(JSON.parse(await readFile(paths.captureEvidence, 'utf8'))).toEqual(packet);
    const rawManifest = JSON.parse(await readFile(join(paths.rawParent, 'manifest.json'), 'utf8'));
    expect(archivedFiles).toEqual([...rawManifest.members.map(({ path }) => path), 'manifest.json'].sort());
    const capturedGeometry = JSON.parse(await readFile(join(paths.rawParent, 'subjects/dunton/geometry/0.json'), 'utf8'));
    expect(deriveGeometry(capturedGeometry).edge_backing_px).toEqual({ left: 0, right: 0, top: 120, bottom: 0 });
    expect(events.slice(-2)).toEqual(['archive', 'publish']);
    expect(commandCalls.filter(({ command }) => command === '/usr/bin/codesign').every(({ arguments_ }) => arguments_[0] === '--verify')).toBe(true);
    // Real run 20260908T202230Z: `screencapture -l <window>` composited the download bubble child window and its shadow into sample 8,
    // producing 2624x1800 for a 1280x900 window at 2x. The verified window rectangle is the region the user sees; capture exactly it.
    const shots = commandCalls.filter(({ command }) => command === '/usr/sbin/screencapture');
    expect(shots.length).toBeGreaterThan(0);
    for (const { arguments_ } of shots) { expect(arguments_.slice(0, 3)).toEqual(['-x', '-R', '80,80,1280,900']); expect(arguments_).not.toContain('-l'); }
    const verdict = await validateBrowse({captureEvidence:paths.captureEvidence,contractPath:await realpath(new URL('../contract.json',import.meta.url)),repositoryRoot:root,verdictOutput:join(external,'machine-verdict.json'),dependencies:{verifyArchive:async (_archive,_digest,output)=>await cp(paths.rawParent,output,{recursive:true})}});
    expect(verdict.stories.find(({ id }) => id === 'US-03')).toMatchObject({ status: 'pending-human', reasons: ['objective-allocation-passed','awaiting-native-review'] });
    await rm(root, { recursive: true });
  });
});
