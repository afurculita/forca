// Launches an installed competitor with its own profile and hands probes one small session:
// goto(url), evaluate(expression) → JSON value, screenshot(file). Chromium apps go through the
// DevTools port (Playwright), Gecko apps through WebDriver BiDi, Safari through safaridriver.
// Every launched process is stopped by its own process group, never by name.
import { execFile, spawn } from "node:child_process";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function appExecutable(appPath) {
  const plist = readFileSync(path.join(appPath, "Contents/Info.plist"), "utf8");
  const name = plist.match(/<key>CFBundleExecutable<\/key>\s*<string>([^<]+)<\/string>/)?.[1];
  if (!name) throw new Error(`${appPath}: no CFBundleExecutable`);
  return path.join(appPath, "Contents/MacOS", name);
}

export function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function waitFor(check, timeoutMs, what) {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const value = await check();
      if (value) return value;
    } catch (error) {
      lastError = error;
    }
    await sleep(500);
  }
  throw new Error(`timed out waiting for ${what}${lastError ? ` (${lastError.message})` : ""}`);
}

export async function stopProcessGroup(pid) {
  for (const signal of ["SIGTERM", "SIGKILL"]) {
    try {
      process.kill(-pid, signal);
    } catch {
      return; // already gone
    }
    await sleep(3000);
  }
}

export function run(command, args, { timeoutMs = 60000, cwd } = {}) {
  return new Promise((resolve) => {
    execFile(command, args, { timeout: timeoutMs, cwd, maxBuffer: 20 * 1024 * 1024 }, (error, stdout, stderr) => {
      resolve({ code: error ? (error.code ?? 1) : 0, stdout, stderr, timedOut: Boolean(error?.killed) });
    });
  });
}

const wrap = (expression) => `(async () => (${expression}))()`;

export async function launchChromium({ binary, userDataDir, extraArgs = [] }) {
  const port = await freePort();
  const child = spawn(binary, [`--user-data-dir=${userDataDir}`, `--remote-debugging-port=${port}`, "--no-first-run", "--no-default-browser-check", ...extraArgs, "about:blank"], { detached: true, stdio: "ignore" });
  try {
    await waitFor(async () => (await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(2000) })).ok, 40000, "the DevTools port");
    const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`, { timeout: 30000 });
    const context = browser.contexts()[0] ?? (await browser.newContext());
    const page = await context.newPage();
    return {
      pid: child.pid,
      session: {
        goto: (url) => page.goto(url, { timeout: 30000, waitUntil: "load" }),
        evaluate: (expression) => page.evaluate(wrap(expression)),
        screenshot: (file) => page.screenshot({ path: file }),
      },
      close: async () => {
        await browser.close().catch(() => {});
        await stopProcessGroup(child.pid);
      },
    };
  } catch (error) {
    await stopProcessGroup(child.pid);
    throw error;
  }
}

// Raw DevTools on the tab the app opened at launch. For Chromium apps that run their own tab
// manager (Vivaldi's tabs are <webview> guests; Opera and Aside close tabs created over CDP),
// where Playwright's newPage() hangs or loses the page.
export async function launchRawCdp({ binary, userDataDir }) {
  const port = await freePort();
  const child = spawn(binary, [`--user-data-dir=${userDataDir}`, `--remote-debugging-port=${port}`, "--no-first-run", "--no-default-browser-check", "about:blank"], { detached: true, stdio: "ignore" });
  try {
    const tab = await waitFor(
      async () => {
        const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(2000) })).json();
        return targets.find((target) => ["page", "webview"].includes(target.type) && !target.url.startsWith("chrome-extension://") && !target.url.startsWith("devtools://"));
      },
      40000,
      "a browser tab",
    );
    const socket = await new Promise((resolve, reject) => {
      const ws = new WebSocket(tab.webSocketDebuggerUrl);
      ws.onopen = () => resolve(ws);
      ws.onerror = () => reject(new Error("tab DevTools socket failed"));
    });
    let nextId = 1;
    const pending = new Map();
    const listeners = new Set();
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (message.id && pending.has(message.id)) {
        const waiter = pending.get(message.id);
        pending.delete(message.id);
        if (message.error) waiter.reject(new Error(message.error.message));
        else waiter.resolve(message.result);
      } else for (const listener of listeners) listener(message);
    };
    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const id = nextId++;
        pending.set(id, { resolve, reject });
        socket.send(JSON.stringify({ id, method, params }));
      });
    await send("Page.enable");
    return {
      pid: child.pid,
      session: {
        goto: async (url) => {
          const loaded = new Promise((resolve) => {
            const listener = (message) => message.method === "Page.loadEventFired" && (listeners.delete(listener), resolve());
            listeners.add(listener);
          });
          await send("Page.navigate", { url });
          await withDeadline(loaded, 30000, `load ${url}`);
        },
        evaluate: async (expression) => {
          const answer = await send("Runtime.evaluate", { expression: `(async () => JSON.stringify(await (${expression})))()`, awaitPromise: true, returnByValue: true });
          if (answer.exceptionDetails) throw new Error(answer.exceptionDetails.exception?.description ?? answer.exceptionDetails.text);
          return JSON.parse(answer.result.value);
        },
        screenshot: async (file) => writeFile(file, Buffer.from((await send("Page.captureScreenshot")).data, "base64")),
      },
      close: async () => {
        socket.close();
        await stopProcessGroup(child.pid);
      },
    };
  } catch (error) {
    await stopProcessGroup(child.pid);
    throw error;
  }
}

const withDeadline = (promise, ms, what) => Promise.race([promise, sleep(ms).then(() => { throw new Error(`${what} timed out`); })]);

// Gecko: WebDriver BiDi over the --remote-debugging-port WebSocket.
export async function launchBidi({ binary, profileDir }) {
  const port = await freePort();
  await mkdir(profileDir, { recursive: true });
  await writeFile(
    path.join(profileDir, "user.js"),
    ['"browser.shell.checkDefaultBrowser", false', '"browser.aboutwelcome.enabled", false', '"datareporting.policy.dataSubmissionEnabled", false', '"browser.startup.homepage_override.mstone", "ignore"', '"remote.prefs.recommended", true']
      .map((pref) => `user_pref(${pref});`)
      .join("\n"),
  );
  const child = spawn(binary, ["--profile", profileDir, "--no-remote", "--new-instance", `--remote-debugging-port=${port}`, "about:blank"], { detached: true, stdio: "ignore" });
  try {
    const socket = await waitFor(
      () =>
        new Promise((resolve, reject) => {
          const ws = new WebSocket(`ws://127.0.0.1:${port}/session`);
          ws.onopen = () => resolve(ws);
          ws.onerror = () => reject(new Error("BiDi socket not ready"));
        }),
      40000,
      "the WebDriver BiDi socket",
    );
    let nextId = 1;
    const pending = new Map();
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      const waiter = pending.get(message.id);
      if (!waiter) return;
      pending.delete(message.id);
      if (message.type === "error") waiter.reject(new Error(`${message.error}: ${message.message}`));
      else waiter.resolve(message.result);
    };
    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const id = nextId++;
        pending.set(id, { resolve, reject });
        socket.send(JSON.stringify({ id, method, params }));
      });
    await send("session.new", { capabilities: {} });
    const { contexts } = await send("browsingContext.getTree", {});
    const context = contexts[0].context;
    return {
      pid: child.pid,
      session: {
        goto: (url) => send("browsingContext.navigate", { context, url, wait: "complete" }),
        evaluate: async (expression) => {
          const answer = await send("script.evaluate", { expression: `(async () => JSON.stringify(await (${expression})))()`, target: { context }, awaitPromise: true });
          if (answer.type === "exception") throw new Error(answer.exceptionDetails?.text ?? "script exception");
          return JSON.parse(answer.result.value);
        },
        screenshot: async (file) => writeFile(file, Buffer.from((await send("browsingContext.captureScreenshot", { context })).data, "base64")),
      },
      close: async () => {
        await send("session.end").catch(() => {});
        socket.close();
        await stopProcessGroup(child.pid);
      },
    };
  } catch (error) {
    await stopProcessGroup(child.pid);
    throw error;
  }
}

// Safari: W3C WebDriver through safaridriver. Safari runs automation in its own isolated window.
export async function launchSafari() {
  const port = await freePort();
  const child = spawn("/usr/bin/safaridriver", ["-p", String(port)], { detached: true, stdio: "ignore" });
  const base = `http://127.0.0.1:${port}`;
  const call = async (method, route, body) => {
    const response = await fetch(`${base}${route}`, { method, headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(60000) });
    const json = await response.json();
    if (json.value?.error) throw new Error(`${json.value.error}: ${json.value.message}`);
    return json.value;
  };
  try {
    await waitFor(async () => (await fetch(`${base}/status`, { signal: AbortSignal.timeout(2000) })).ok, 20000, "safaridriver");
    const { sessionId } = await call("POST", "/session", { capabilities: { alwaysMatch: { browserName: "safari" } } });
    return {
      pid: child.pid,
      session: {
        goto: (url) => call("POST", `/session/${sessionId}/url`, { url }),
        evaluate: async (expression) => {
          const script = `const done = arguments[arguments.length - 1]; ${wrap(expression)}.then((value) => done(JSON.stringify(value)), (error) => done(JSON.stringify({ __error: String(error) })));`;
          const value = JSON.parse(await call("POST", `/session/${sessionId}/execute/async`, { script, args: [] }));
          if (value && typeof value === "object" && "__error" in value) throw new Error(value.__error);
          return value;
        },
        screenshot: async (file) => writeFile(file, Buffer.from(await call("GET", `/session/${sessionId}/screenshot`), "base64")),
      },
      close: async () => {
        await call("DELETE", `/session/${sessionId}`).catch(() => {});
        await stopProcessGroup(child.pid);
      },
    };
  } catch (error) {
    await stopProcessGroup(child.pid);
    throw error;
  }
}

// Every menu-bar item title of one running process, as "Top > Item" and "Top > Item > Sub".
// Needs Accessibility permission for the app that runs node (Terminal, VS Code, or node itself
// for the launchd job): System Settings → Privacy & Security → Accessibility.
// Some apps start through a launcher, so the PID we spawned is not the window owner. Then the
// bundle id is used, but only when exactly one such process runs (never guess between yours
// and ours).
const menuScript = (pid, bundleId) => `
const events = Application("System Events");
let matches = events.processes.whose({ unixId: ${pid} })();
if (matches.length === 0) matches = events.processes.whose({ bundleIdentifier: ${JSON.stringify(bundleId ?? "")} })();
if (matches.length !== 1) throw new Error("NO_UNIQUE_PROCESS " + matches.length);
const proc = matches[0];
const items = [];
for (const top of proc.menuBars[0].menuBarItems()) {
  const topName = top.name();
  let entries = [];
  try { entries = top.menus[0].menuItems(); } catch (e) {}
  for (const item of entries) {
    const name = item.name();
    if (!name) continue;
    items.push(topName + " > " + name);
    try { for (const sub of item.menus[0].menuItems()) { const subName = sub.name(); if (subName) items.push(topName + " > " + name + " > " + subName); } } catch (e) {}
  }
}
JSON.stringify(items);`;

export class AccessibilityDenied extends Error {}

export async function readMenus(pid, bundleId) {
  // A fresh window needs a moment before its menu bar is populated.
  let lastError = "menu bar stayed empty";
  for (let attempt = 0; attempt < 3; attempt++) {
    const { code, stdout, stderr } = await run("osascript", ["-l", "JavaScript", "-e", menuScript(pid, bundleId)], { timeoutMs: 120000 });
    // -1719 alone also means "no such element", so only the explicit wording counts as a denial.
    if (/assistive access/i.test(stderr)) throw new AccessibilityDenied(stderr.trim());
    if (code === 0) {
      const items = JSON.parse(stdout.trim());
      if (items.length > 5) return [...new Set(items)].sort();
    } else lastError = /NO_UNIQUE_PROCESS (\d+)/.exec(stderr) ? `no single process to read (found ${/NO_UNIQUE_PROCESS (\d+)/.exec(stderr)[1]}; is your own copy of the app open?)` : stderr.trim().slice(0, 200);
    await sleep(3000);
  }
  throw new Error(lastError);
}

export function bundleIdOf(appPath) {
  const plist = readFileSync(path.join(appPath, "Contents/Info.plist"), "utf8");
  return plist.match(/<key>CFBundleIdentifier<\/key>\s*<string>([^<]+)<\/string>/)?.[1] ?? null;
}

export async function newProfileDir(label) {
  return mkdtemp(path.join(os.tmpdir(), `dunton-competitors-${label}-`));
}

export function pidOf(processName) {
  return new Promise((resolve) => execFile("pgrep", ["-n", "-x", processName], (error, stdout) => resolve(error ? null : Number(stdout.trim()))));
}
