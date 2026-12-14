// @story dunton/project-threads
// Rendered Project Thread suite. Drives the real sidepanel.html + threads.js
// in headless Chromium (Playwright, hoisted at the monorepo root). The
// stubbed chrome.runtime forwards every Runtime request to a real
// RuntimeService and PortableProjectStore in this Node process, so the
// composer, chips, Tier-1 confirmation, remembered-consent chip, and Tier-2
// Grant are proven against real Runtime enforcement. Only models are fakes.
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
import { ConnectionRegistry } from "../../../packages/runtime-core/src/connections.js";

const extensionRoot = path.resolve(import.meta.dirname, "..");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };

function fakeConnection(id, label, locality) {
  const calls = [];
  return {
    id,
    label,
    calls,
    locality: () => locality,
    status: async () => ({ available: true, model: `${id}-model` }),
    complete: async (input) => {
      calls.push(input);
      if (input.tools?.length) return { text: "", toolCalls: [{ name: input.tools[0].function.name, arguments: { item: "vinyl" } }] };
      return { text: `${label} answer ${calls.length}` };
    }
  };
}

async function createWorld() {
  const store = new PortableProjectStore({ dataDirectory: await mkdtemp(path.join(os.tmpdir(), "dunton-thread-ui-")) });
  const local = fakeConnection("ollama-local", "Local model", "local");
  const cloud = fakeConnection("cloud-ai", "Cloud AI", "cloud");
  const providers = {
    list: async () => [local, cloud].map((connection) => ({ providerId: connection.id, label: connection.label, model: `${connection.id}-model`, locality: connection.locality(), available: true })),
    get: async (providerId) => [local, cloud].find((connection) => connection.id === providerId)
  };
  const connections = new ConnectionRegistry({
    configs: [{ id: "prices", label: "Price list", kind: "mcp_stdio", command: process.execPath, args: [path.resolve(extensionRoot, "../../packages/runtime-core/test/fixtures/price-mcp-server.mjs")] }]
  });
  const runtime = new RuntimeService({ projectStore: store, providers, connections });
  const project = await store.createProject({ name: "Flooring", objective: "Choose a kitchen floor.", mode: "project" });
  await store.captureResources({
    projectId: project.projectId,
    method: "browser.capture.current_page",
    sources: [{ title: "Oak vs vinyl", url: "https://floors.test/oak-vs-vinyl", excerpt: "Vinyl resists water.", state: "working", trust: "untrusted_web_content" }]
  });
  await store.bindWindow({ windowRef: "7", projectId: project.projectId });
  return { store, runtime, local, cloud, projectId: project.projectId };
}

function installChromeStub() {
  window.__sent = [];
  window.chrome = {
    runtime: {
      id: "thread-smoke",
      sendMessage: async (message) => {
        window.__sent.push(message.type === "runtime.request" ? `runtime:${message.requestType}` : message.type);
        if (message.type === "browser.current_window") return { ok: true, data: { windowId: 7 } };
        if (message.type === "runtime.request") return window.__runtime(message.requestType, message.payload ?? {});
        return { ok: false, error: { message: `unstubbed ${message.type}` } };
      }
    },
    permissions: { request: async () => true, remove: async () => true }
  };
}

const state = (page) => page.locator("#tier-indicator").getAttribute("data-state");
const visible = (page, selector) => page.locator(selector).isVisible();

async function waitForMessages(page, count) {
  await page.waitForFunction((expected) => document.querySelectorAll("#thread-messages .thread-message").length === expected, count, { timeout: 5000 });
}

const scenarios = [
  {
    name: "Tier 0: a local answer over one chosen source, with the chip naming it and nothing recorded as egress",
    run: async (page, world) => {
      assert.equal(await state(page), "local");
      assert.ok(await visible(page, "#context-empty"), "an empty selection is shown as empty");
      await page.click(".context-picker summary");
      await page.check('#context-options input[name="context-resource"]');
      assert.equal(await page.locator("#context-chips .context-chip").count(), 1);
      assert.match(await page.locator("#context-chips").textContent(), /Oak vs vinyl/);
      await page.fill("#thread-input", "Which floor handles water?");
      await page.click("#thread-send-button");
      await waitForMessages(page, 2);
      assert.match(await page.locator(".thread-message.user .thread-sources").textContent(), /Sources: Oak vs vinyl/);
      assert.match(await page.locator(".thread-message.assistant .thread-text").textContent(), /Local model answer 1/);
      assert.ok(JSON.stringify(world.local.calls[0].messages).includes("Vinyl resists water."));
      assert.equal(world.cloud.calls.length, 0);
      assert.deepEqual(await world.store.readProjectRecords(world.projectId, "consents"), []);
    }
  },
  {
    name: "Tier 1: the confirmation names provider and exact sources, and the remembered chip never looks like Tier 0",
    run: async (page, world) => {
      const localText = await page.locator("#tier-indicator").textContent();
      await page.selectOption("#thread-provider", "cloud-ai");
      assert.equal(await state(page), "ask");
      await page.fill("#thread-input", "Summarise for me");
      await page.click("#thread-send-button");
      assert.ok(await visible(page, "#consent-confirm"), "Tier 1 must ask first");
      assert.match(await page.locator("#consent-confirm-heading").textContent(), /Cloud AI/);
      assert.match(await page.locator("#consent-confirm-detail").textContent(), /no sources/);
      assert.equal(world.cloud.calls.length, 0, "nothing leaves before the confirmation");

      await page.click("#consent-remember-button");
      await waitForMessages(page, 2);
      assert.equal(world.cloud.calls.length, 1);
      await page.waitForFunction(() => document.getElementById("tier-indicator").dataset.state === "remembered");
      assert.ok(await visible(page, "#consent-chip"), "the remembered-consent chip is visible");
      assert.match(await page.locator("#consent-chip-label").textContent(), /Cloud AI allowed for this Project until/);
      const rememberedText = await page.locator("#tier-indicator").textContent();
      assert.notEqual(rememberedText, localText, "a remembered consent must never render identically to Tier 0");
      assert.notEqual(await page.locator("#thread-send-button").textContent(), "Ask locally");

      await page.fill("#thread-input", "And the cost?");
      await page.click("#thread-send-button");
      await waitForMessages(page, 4);
      assert.ok(!(await visible(page, "#consent-confirm")), "a remembered consent skips the prompt");
      assert.equal(world.cloud.calls.length, 2);

      await page.click("#consent-revoke-button");
      await page.waitForFunction(() => document.getElementById("tier-indicator").dataset.state === "ask");
      assert.ok(!(await visible(page, "#consent-chip")));
      assert.equal((await world.store.readProjectRecords(world.projectId, "consents")).filter((record) => record.revoked_at).length, 1);
    }
  },
  {
    name: "Tier 1 denial: nothing is sent, the draft stays, and the denial is recorded",
    run: async (page, world) => {
      await page.selectOption("#thread-provider", "cloud-ai");
      await page.fill("#thread-input", "Keep this local");
      await page.click("#thread-send-button");
      await page.click("#consent-deny-button");
      await page.waitForFunction(() => document.getElementById("notice").textContent.startsWith("Not sent"));
      assert.equal(await page.inputValue("#thread-input"), "Keep this local");
      assert.equal(world.cloud.calls.length, 0);
      const [record] = await world.store.readProjectRecords(world.projectId, "consents");
      assert.equal(record.decision, "deny");
    }
  },
  {
    name: "Tier 2: saving a memory is a reviewed draft, written only on Grant, with a receipt in the Thread",
    run: async (page, world) => {
      await page.fill("#thread-input", "What should I remember?");
      await page.click("#thread-send-button");
      await waitForMessages(page, 2);
      await page.click("button[data-memory-from]");
      await page.waitForSelector("#memory-preview:not([hidden])");
      assert.match(await page.locator("#memory-grant").textContent(), /memory\.propose/);
      assert.equal((await world.store.readProjectRecords(world.projectId, "knowledge")).length, 0, "the preview writes nothing");

      await page.click("#memory-commit-button");
      await waitForMessages(page, 3);
      assert.match(await page.locator(".thread-message.receipt").textContent(), /Receipt · Tier 2 · memory\.propose/);
      assert.equal((await world.store.readProjectRecords(world.projectId, "knowledge")).length, 1);
      await page.click(".context-picker summary");
      assert.equal(await page.locator('#context-options input[name="context-knowledge"]').count(), 1, "the memory is now selectable context");
    }
  },
  {
    name: "Tier 2 connector: turning on a Connection, offering its tools, and granting one call leaves a receipt with the result",
    run: async (page) => {
      assert.ok(!(await visible(page, "#tool-offer")), "no tool offer before a Connection is on");
      await page.click("summary:has-text('Connections')");
      assert.match(await page.locator("#connection-list").textContent(), /Price list · off/);
      await page.click('#connection-list button[data-connection="prices"]');
      await page.waitForSelector("#tool-offer:not([hidden])");
      assert.match(await page.locator("#connection-list").textContent(), /tools: lookup_price/);
      await page.check("#tool-offer-input");
      await page.fill("#thread-input", "Price of vinyl?");
      await page.click("#thread-send-button");
      await waitForMessages(page, 2);
      assert.match(await page.locator(".tool-proposal").textContent(), /Price list · lookup_price · proposed/);
      assert.match(await page.locator(".tool-arguments").textContent(), /"item": "vinyl"/);
      await page.click('.tool-proposal button[data-decision="run"]');
      await waitForMessages(page, 3);
      assert.match(await page.locator(".thread-message.receipt").textContent(), /Receipt · Tier 2 · connector\.tool\.call/);
      assert.match(await page.locator(".tool-result").textContent(), /vinyl: 42 EUR/);
      assert.equal(await page.locator('.tool-proposal button[data-decision="run"]').count(), 0, "a ran proposal offers no second run");
    }
  }
];

test("Project Threads — rendered side panel over a real Runtime (headless Chromium)", async (t) => {
  const server = http.createServer(async (request, response) => {
    try {
      const file = path.join(extensionRoot, new URL(request.url, "http://x").pathname.replace(/^\/+/, "") || "sidepanel.html");
      response.setHeader("content-type", types[path.extname(file)] || "text/plain");
      response.end(await readFile(file));
    } catch {
      response.statusCode = 404;
      response.end("not found");
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  try {
    for (const scenario of scenarios) {
      await t.test(scenario.name, async () => {
        const world = await createWorld();
        const page = await browser.newPage();
        try {
          await page.exposeFunction("__runtime", (type, payload) => world.runtime.handle(createRequest(type, payload)));
          await page.addInitScript(installChromeStub);
          await page.goto(`${base}/sidepanel.html`);
          await page.waitForSelector("#thread-card:not([hidden])");
          await page.waitForFunction(() => document.getElementById("thread-provider").options.length > 0);
          const sentOnOpen = await page.evaluate(() => window.__sent);
          assert.ok(
            !sentOnOpen.some((type) => type.startsWith("browser.") && type !== "browser.current_window"),
            `opening a Thread reads no page or tab: ${sentOnOpen.join(", ")}`
          );
          await scenario.run(page, world);
        } finally {
          await page.close();
        }
      });
    }
  } finally {
    await browser.close();
    server.close();
  }
});
