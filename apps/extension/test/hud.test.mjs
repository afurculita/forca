// @story dunton/extension-hud
// Rendered HUD suite (headless Chromium via Playwright). Part 1 drives the
// real hud-inject.js on ordinary, narrow, and CSP-locked pages: no HUD before
// invocation, full teardown on close/Escape/navigation, and a page that cannot
// steer the mount. Part 2 drives the real hud.html against a real Runtime:
// Runtime-confirmed facts only, page identity only inside the explicit
// capture confirmation, and the same Thread operations as the side panel.
import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { mkdtemp, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright";
import { createRequest } from "../vendor/runtime-protocol.js";
import { PortableProjectStore } from "../../../packages/project-store/src/portable-project-store.js";
import { RuntimeService } from "../../../packages/runtime-core/src/runtime-service.js";

const extensionRoot = path.resolve(import.meta.dirname, "..");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const injectSource = await readFile(path.join(extensionRoot, "hud-inject.js"), "utf8");

const PAGES = {
  "/page.html": { body: "<!doctype html><title>Article</title><h1>An article</h1><p>Body text Dunton must not read.</p>" },
  "/locked.html": {
    body: "<!doctype html><title>Locked</title><h1>Strict CSP</h1>",
    headers: { "content-security-policy": "default-src 'none'; style-src 'none'; script-src 'none'; frame-src 'none'" }
  },
  "/embed.html": { body: "<!doctype html><title>Embed</title><iframe id='hud' src='/hud.html' style='width:400px;height:700px'></iframe>" }
};

function startServer() {
  const server = http.createServer(async (request, response) => {
    const pathname = new URL(request.url, "http://x").pathname;
    const page = PAGES[pathname];
    if (page) {
      response.writeHead(200, { "content-type": "text/html", ...(page.headers ?? {}) });
      response.end(page.body);
      return;
    }
    try {
      const file = path.join(extensionRoot, pathname.replace(/^\/+/, ""));
      response.setHeader("content-type", types[path.extname(file)] || "text/plain");
      response.end(await readFile(file));
    } catch {
      response.statusCode = 404;
      response.end("not found");
    }
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

// Counts listeners the mount script adds and removes on window/navigation.
function instrumentListeners() {
  window.__net = 0;
  for (const target of [EventTarget.prototype]) {
    const add = target.addEventListener;
    const remove = target.removeEventListener;
    target.addEventListener = function (...args) {
      if (this === window || this === globalThis.navigation) window.__net += 1;
      return add.apply(this, args);
    };
    target.removeEventListener = function (...args) {
      if (this === window || this === globalThis.navigation) window.__net -= 1;
      return remove.apply(this, args);
    };
  }
}

function stubGetUrl(base) {
  window.chrome = { runtime: { getURL: (file) => `${base}/${file}` } };
}

async function openPage(browser, base, pathname, { width = 1200 } = {}) {
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  await page.goto(`${base}${pathname}`);
  // Chrome runs the real script in an isolated world; evaluate reproduces
  // that without being subject to the page's CSP.
  await page.evaluate(instrumentListeners);
  await page.evaluate(stubGetUrl, base);
  const inject = () => page.evaluate(injectSource);
  const hudCount = () => page.evaluate(() => document.querySelectorAll("dunton-hud").length);
  return { page, inject, hudCount };
}

async function hudFrame(page) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const frame = page.frames().find((candidate) => candidate.url().endsWith("/hud.html"));
    if (frame) {
      await frame.waitForLoadState();
      return frame;
    }
    await page.waitForTimeout(20);
  }
  throw new Error("The HUD frame never attached.");
}

test("HUD mount lifecycle (hud-inject.js, rendered)", async (t) => {
  const server = await startServer();
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  try {
    await t.test("nothing exists before invocation; Escape removes the frame and every listener", async () => {
      const { page, inject, hudCount } = await openPage(browser, base, "/page.html");
      assert.equal(await hudCount(), 0);
      await inject();
      assert.equal(await hudCount(), 1);
      assert.ok(await page.evaluate(() => window.__net) > 0);
      await page.keyboard.press("Escape");
      assert.equal(await hudCount(), 0);
      assert.equal(await page.evaluate(() => window.__net), 0, "every listener is removed on close");
      assert.equal(await page.evaluate(() => globalThis.__duntonHud), undefined);
      await page.close();
    });

    await t.test("invoking again toggles it closed; navigation closes it", async () => {
      const { page, inject, hudCount } = await openPage(browser, base, "/page.html");
      await inject();
      await inject();
      assert.equal(await hudCount(), 0, "a second invocation closes the HUD");
      await inject();
      await page.evaluate(() => history.pushState({}, "", "/page.html?next"));
      assert.equal(await hudCount(), 0, "navigation removes the HUD");
      assert.equal(await page.evaluate(() => window.__net), 0);
      await page.close();
    });

    await t.test("the page cannot steer the mount; the HUD frame can", async () => {
      const { page, inject } = await openPage(browser, base, "/page.html");
      await inject();
      assert.equal(await page.evaluate(() => document.querySelector("dunton-hud").shadowRoot), null, "the shadow root is closed to the page");
      await page.evaluate(() => window.postMessage({ type: "dunton-hud:close" }, "*"));
      assert.equal(await page.evaluate(() => document.querySelectorAll("dunton-hud").length), 1, "a forged close from the page is ignored");
      const frame = await hudFrame(page);
      await frame.evaluate(() => window.parent.postMessage({ type: "dunton-hud:close" }, "*"));
      await page.waitForFunction(() => document.querySelectorAll("dunton-hud").length === 0);
      await page.close();
    });

    await t.test("a narrow viewport gets the drawer layout", async () => {
      const { page, inject } = await openPage(browser, base, "/page.html", { width: 480 });
      await inject();
      const frame = await hudFrame(page);
      const size = await frame.evaluate(() => ({ width: window.innerWidth, height: window.innerHeight }));
      assert.deepEqual(size, { width: 480, height: 320 }, "the drawer spans the viewport at 40vh");
      await page.close();
    });

    await t.test("a CSP-locked page still gets a styled, removable mount", async () => {
      const { page, inject, hudCount } = await openPage(browser, base, "/locked.html");
      await inject();
      assert.equal(await hudCount(), 1);
      await page.keyboard.press("Escape");
      assert.equal(await hudCount(), 0);
      assert.equal(await page.evaluate(() => window.__net), 0);
      await page.close();
    });
  } finally {
    await browser.close();
    server.close();
  }
});

async function createWorld({ bound = true } = {}) {
  const store = new PortableProjectStore({ dataDirectory: await mkdtemp(path.join(os.tmpdir(), "dunton-hud-")) });
  const local = {
    id: "ollama-local",
    label: "Local model",
    locality: () => "local",
    status: async () => ({ available: true, model: "local-model" }),
    complete: async () => ({ text: "HUD answer" })
  };
  const providers = { list: async () => [{ providerId: "ollama-local", label: "Local model", model: "local-model", locality: "local", available: true }], get: async () => local };
  const runtime = new RuntimeService({ projectStore: store, providers });
  const project = await store.createProject({ name: "Kitchen", objective: "Pick a worktop.", mode: "project" });
  if (bound) await store.bindWindow({ windowRef: "7", projectId: project.projectId });
  return { store, runtime, projectId: project.projectId };
}

function installHudChrome() {
  window.__sent = [];
  window.chrome = {
    sidePanel: { open: async (options) => { window.__sent.push(`sidePanel.open:${options.windowId}`); } },
    runtime: {
      sendMessage: async (message) => {
        window.__sent.push(message.type === "runtime.request" ? `runtime:${message.requestType}` : message.type);
        if (message.type === "browser.current_window") return { ok: true, data: { windowId: 7 } };
        if (message.type === "browser.page_metadata") return { ok: true, data: { title: "Quartz worktops", url: "https://worktops.test/quartz", capturable: true } };
        if (message.type === "browser.capture_current") return window.__capture(message.projectId);
        if (message.type === "runtime.request") return window.__runtime(message.requestType, message.payload ?? {});
        return { ok: false, error: { message: `unstubbed ${message.type}` } };
      }
    }
  };
}

test("HUD page over a real Runtime (hud.html, rendered)", async (t) => {
  const server = await startServer();
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const open = async (world, pathname = "/hud.html") => {
    const page = await browser.newPage();
    await page.exposeFunction("__runtime", (type, payload) => world.runtime.handle(createRequest(type, payload)));
    await page.exposeFunction("__capture", async (projectId) => {
      const result = await world.store.captureResources({
        projectId,
        method: "browser.capture.current_page",
        sources: [{ title: "Quartz worktops", url: "https://worktops.test/quartz", excerpt: "Quartz resists stains.", state: "working", trust: "untrusted_web_content" }]
      });
      return { ok: true, data: result };
    });
    await page.addInitScript(installHudChrome);
    await page.goto(`${base}${pathname}`);
    return page;
  };
  try {
    await t.test("bound: Runtime facts only; page identity only inside the capture confirmation", async () => {
      const world = await createWorld();
      const page = await open(world);
      await page.waitForSelector("#hud-project:not([hidden])");
      assert.equal(await page.locator("#hud-project-name").textContent(), "Kitchen");
      assert.equal(await page.locator("#hud-objective").textContent(), "Pick a worktop.");
      assert.match(await page.locator("#hud-reentry").textContent(), /0 working of 0 saved pages/);
      await page.waitForSelector("#thread-card:not([hidden])");
      let sent = await page.evaluate(() => window.__sent);
      assert.ok(!sent.includes("browser.page_metadata"), "opening the HUD reads no page identity");
      assert.ok(!(await page.content()).includes("worktops.test"));

      await page.click("#hud-capture-button");
      await page.waitForSelector("#hud-capture-confirm:not([hidden])");
      assert.equal(await page.locator("#hud-capture-url").textContent(), "https://worktops.test/quartz");
      sent = await page.evaluate(() => window.__sent);
      assert.ok(!sent.includes("browser.capture_current"), "the confirmation alone captures nothing");
      await page.click("#hud-capture-confirm-button");
      await page.waitForFunction(() => /1 working of 1 saved page/.test(document.getElementById("hud-reentry").textContent));
      assert.equal((await world.store.getProject(world.projectId)).resources.length, 1);
      await page.close();
    });

    await t.test("the HUD Thread uses the side panel's operations", async () => {
      const world = await createWorld();
      const page = await open(world);
      await page.waitForFunction(() => document.getElementById("thread-provider").options.length > 0);
      await page.fill("#thread-input", "Which worktop?");
      await page.click("#thread-send-button");
      await page.waitForFunction(() => document.querySelectorAll("#thread-messages .thread-message").length === 2);
      assert.match(await page.locator(".thread-message.assistant .thread-text").textContent(), /HUD answer/);
      const sent = await page.evaluate(() => window.__sent);
      assert.ok(sent.includes("runtime:threads.send"));
      await page.close();
    });

    await t.test("unbound: says what is absent and hands the filing decision to the side panel", async () => {
      const world = await createWorld({ bound: false });
      const page = await open(world);
      await page.waitForSelector("#hud-unbound:not([hidden])");
      assert.ok(await page.locator("#hud-project").isHidden());
      assert.match(await page.locator("#hud-state").textContent(), /Nothing from this page has been read or saved/);
      await page.click("#hud-choose-button");
      assert.ok((await page.evaluate(() => window.__sent)).includes("sidePanel.open:7"));
      await page.close();
    });

    await t.test("embedded: Escape inside the HUD asks its mount to close", async () => {
      const world = await createWorld();
      const page = await browser.newPage();
      await page.exposeFunction("__runtime", (type, payload) => world.runtime.handle(createRequest(type, payload)));
      await page.addInitScript(installHudChrome);
      await page.goto(`${base}/embed.html`);
      await page.evaluate(() => {
        window.__closes = 0;
        window.addEventListener("message", (event) => {
          if (event.data?.type === "dunton-hud:close") window.__closes += 1;
        });
      });
      const frame = page.frames().find((candidate) => candidate.url().endsWith("/hud.html"));
      await frame.waitForSelector("#hud-project:not([hidden])");
      await frame.focus("#hud-close");
      await page.keyboard.press("Escape");
      await page.waitForFunction(() => window.__closes === 1);
      await page.close();
    });
  } finally {
    await browser.close();
    server.close();
  }
});
