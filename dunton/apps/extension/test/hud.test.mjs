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

    await t.test("a page that removes the host leaves no listener behind", async () => {
      const { page, inject, hudCount } = await openPage(browser, base, "/page.html");
      await inject();
      await page.evaluate(() => document.querySelector("dunton-hud").remove());
      // Poll with evaluate: Playwright's waitForFunction adds its own window listeners.
      for (let attempt = 0; attempt < 50 && await page.evaluate(() => globalThis.__duntonHud !== undefined); attempt += 1) {
        await page.waitForTimeout(20);
      }
      assert.equal(await hudCount(), 0);
      assert.equal(await page.evaluate(() => window.__net), 0);
      await page.close();
    });

    await t.test("anti-clickjacking: a page that makes the HUD transparent pauses its controls", async () => {
      const { page, inject } = await openPage(browser, base, "/page.html");
      await inject();
      const frame = await hudFrame(page);
      await frame.waitForFunction(() => document.body.dataset.obscured === "false", null, { timeout: 5000 });
      await page.evaluate(() => { document.querySelector("dunton-hud").style.opacity = "0.05"; });
      await frame.waitForFunction(() => document.body.dataset.obscured === "true" && document.querySelector("main").inert, null, { timeout: 5000 });
      assert.ok(await frame.locator("#hud-obscured").isVisible(), "the person is told why the buttons are paused");
      await page.evaluate(() => { document.querySelector("dunton-hud").style.opacity = ""; });
      await frame.waitForFunction(() => document.body.dataset.obscured === "false" && !document.querySelector("main").inert, null, { timeout: 5000 });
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
  const calls = [];
  const make = (id, label, locality) => ({
    id,
    label,
    locality: () => locality,
    status: async () => ({ available: true, model: `${id}-model` }),
    complete: async (input) => {
      calls.push({ id, input });
      return { text: "HUD answer" };
    }
  });
  const local = make("ollama-local", "Local model", "local");
  const cloud = make("cloud-ai", "Cloud AI", "cloud");
  const providers = {
    list: async () => [local, cloud].map((provider) => ({ providerId: provider.id, label: provider.label, model: `${provider.id}-model`, locality: provider.locality(), available: true })),
    get: async (id) => (id === "cloud-ai" ? cloud : local)
  };
  const runtime = new RuntimeService({ projectStore: store, providers });
  const project = await store.createProject({ name: "Kitchen", objective: "Pick a worktop.", mode: "project" });
  if (bound) await store.bindWindow({ windowRef: "7", projectId: project.projectId });
  return { store, runtime, calls, projectId: project.projectId };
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
        if (message.type === "browser.extract_current") {
          return { ok: true, data: { source: { title: "Quartz worktops", url: "https://worktops.test/quartz", excerpt: "Quartz resists stains.", state: "working" } } };
        }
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

    const sentTypes = (page) => page.evaluate(() => window.__sent);
    const turnCount = (page) => page.locator("#page-chat-messages .thread-message").count();

    await t.test("page chat, unbound: opening reads metadata only, answers write nothing, Keep promotes once", async () => {
      const world = await createWorld({ bound: false });
      const page = await open(world);
      await page.waitForSelector("#hud-unbound:not([hidden])");
      await page.click("#hud-tab-page");
      await page.waitForFunction(() => /pending capture · not read yet/.test(document.getElementById("page-chat-chip").textContent));
      assert.ok(!(await sentTypes(page)).includes("browser.extract_current"), "opening a page chat reads no body");
      assert.match(await page.locator("#page-chat-marker").textContent(), /nothing durable yet · keeping it is your choice/);

      await page.fill("#page-chat-input", "Does quartz stain?");
      await page.click("#page-chat-send");
      await page.waitForFunction(() => document.querySelectorAll("#page-chat-messages .thread-message").length === 2);
      assert.equal((await sentTypes(page)).filter((type) => type === "browser.extract_current").length, 1, "the excerpt is taken at first send");
      assert.ok(JSON.stringify(world.calls[0].input.messages).includes("Quartz resists stains."));
      assert.equal((await world.store.listThreads(world.projectId)).length, 0, "an unbound page chat is not durable");
      assert.equal((await world.store.getProject(world.projectId)).resources.length, 0);

      await page.waitForSelector("#page-chat-keep-row:not([hidden])");
      await page.selectOption("#page-chat-project", world.projectId);
      await page.click("#page-chat-keep");
      await page.waitForFunction(() => document.getElementById("notice").textContent.startsWith("Kept in Kitchen"));
      const [thread] = await world.store.listThreads(world.projectId);
      assert.equal(thread.title, "Quartz worktops");
      const { messages } = await world.store.getThread(world.projectId, thread.thread_id);
      assert.deepEqual(messages.map((message) => message.role), ["user", "assistant", "receipt"]);
      assert.equal((await world.store.getProject(world.projectId)).resources.length, 1);
      await page.close();
    });

    await t.test("page chat, bound: the first send promotes and answers, then shows the Project Thread", async () => {
      const world = await createWorld();
      const page = await open(world);
      await page.waitForSelector("#hud-project:not([hidden])");
      await page.click("#hud-tab-page");
      await page.waitForFunction(() => /Kitchen is bound/.test(document.getElementById("page-chat-marker").textContent));
      assert.match(await page.locator("#page-chat-consequence").textContent(), /files this as a new thread in Kitchen · one receipt for both/);
      await page.fill("#page-chat-input", "Does quartz stain?");
      await page.click("#page-chat-send");
      await page.waitForSelector("#thread-card:not([hidden])");
      await page.waitForFunction(() => document.querySelectorAll("#thread-messages .thread-message").length === 3);
      assert.match(await page.locator("#thread-messages .receipt").textContent(), /Captured 1 page and kept this page chat/);
      assert.ok(await page.locator("#page-chat").isHidden());
      assert.equal((await world.store.listThreads(world.projectId)).length, 1);
      await page.close();
    });

    await t.test("page chat, held: a reopened HUD offers the chat for this page; nothing durable was written", async () => {
      const world = await createWorld({ bound: false });
      const page = await open(world);
      await page.click("#hud-tab-page");
      await page.waitForFunction(() => document.getElementById("page-chat-provider").options.length > 0);
      await page.fill("#page-chat-input", "Does quartz stain?");
      await page.click("#page-chat-send");
      await page.waitForFunction(() => document.querySelectorAll("#page-chat-messages .thread-message").length === 2);
      await page.reload();
      await page.click("#hud-tab-page");
      await page.waitForSelector("#page-chat-held:not([hidden])");
      assert.match(await page.locator("#page-chat-held-label").textContent(), /1 turn · nothing durable/);
      assert.equal(await turnCount(page), 0, "a held chat is offered, not silently restored");
      await page.click("#page-chat-resume");
      assert.equal(await turnCount(page), 2);
      assert.equal((await world.store.listThreads(world.projectId)).length, 0);
      await page.close();
    });

    await t.test("page chat, Tier 1: confirmed per send, with no way to remember it", async () => {
      const world = await createWorld({ bound: false });
      const page = await open(world);
      await page.click("#hud-tab-page");
      await page.waitForFunction(() => document.getElementById("page-chat-provider").options.length > 1);
      await page.selectOption("#page-chat-provider", "cloud-ai");
      assert.match(await page.locator("#page-chat-tier").textContent(), /asks every time in a page chat/);
      await page.fill("#page-chat-input", "Summarise");
      await page.click("#page-chat-send");
      await page.waitForSelector("#page-chat-confirm:not([hidden])");
      assert.match(await page.locator("#page-chat-confirm-detail").textContent(), /can't remember this choice/);
      assert.equal(world.calls.length, 0);
      await page.click("#page-chat-confirm-send");
      await page.waitForFunction(() => document.querySelectorAll("#page-chat-messages .thread-message").length === 2);
      assert.equal(world.calls[0].id, "cloud-ai");
      assert.deepEqual(await world.store.readProjectRecords(world.projectId, "consents"), [], "no consent record exists before a Project does");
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
