// @story dunton/project-threads
// End-to-end over the real stack: Chromium loads the real unpacked extension,
// the real native host is registered in a throwaway profile, and the real
// Runtime talks Native Messaging to it. Only the model is replaced — by a
// tiny Ollama-compatible HTTP server on loopback — so answers are
// deterministic. Nothing touches the person's real browser profile or data.
import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { mkdtemp, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright";
import { installNativeHost, resolveBrowserTargets } from "../../../packages/installer/src/native-host-installer.js";
import { extensionIdFromManifestKey } from "../../../packages/installer/src/extension-identity.js";
import { PortableProjectStore } from "../../../packages/project-store/src/portable-project-store.js";

const extensionRoot = path.resolve(import.meta.dirname, "..");
const repositoryRoot = path.resolve(extensionRoot, "../..");

function fakeOllama() {
  const prompts = [];
  const server = http.createServer(async (request, response) => {
    if (request.url === "/api/tags") {
      response.setHeader("content-type", "application/json");
      response.end(JSON.stringify({ models: [{ name: "fake-local", capabilities: ["completion"] }] }));
      return;
    }
    if (request.url === "/api/chat" && request.method === "POST") {
      let body = "";
      for await (const chunk of request) body += chunk;
      const { messages } = JSON.parse(body);
      prompts.push(messages);
      const sawSource = JSON.stringify(messages).includes("Quartz resists stains.");
      response.setHeader("content-type", "application/json");
      response.end(JSON.stringify({ message: { role: "assistant", content: `Fake local answer ${prompts.length}${sawSource ? " [S1]" : ""}` } }));
      return;
    }
    response.statusCode = 404;
    response.end();
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve({ server, prompts, url: `http://127.0.0.1:${server.address().port}` })));
}

test("real Chromium + unpacked extension + native host: a Tier-0 Thread survives a browser restart", async () => {
  const home = await mkdtemp(path.join(os.tmpdir(), "dunton-e2e-home-"));
  const dataDirectory = path.join(home, "dunton-data");
  // Chromium reads per-profile host manifests from <user-data-dir>/NativeMessagingHosts;
  // the installer's Chromium target resolves to exactly that folder under this home.
  const userDataDir = path.join(home, "Library", "Application Support", "Chromium");
  const manifest = JSON.parse(await readFile(path.join(extensionRoot, "manifest.json"), "utf8"));
  const extensionId = extensionIdFromManifestKey(manifest.key);
  await installNativeHost({
    platform: "darwin",
    homeDirectory: home,
    repositoryRoot,
    nodePath: process.execPath,
    browserTargets: resolveBrowserTargets(["chromium"]),
    extensionIds: [extensionId]
  });

  const store = new PortableProjectStore({ dataDirectory });
  const project = await store.createProject({ name: "Kitchen", objective: "Pick a worktop.", mode: "project" });
  await store.captureResources({
    projectId: project.projectId,
    method: "browser.capture.current_page",
    sources: [{ title: "Quartz worktops", url: "https://worktops.test/quartz", excerpt: "Quartz resists stains.", state: "working", trust: "untrusted_web_content" }]
  });

  const model = await fakeOllama();
  const launch = () => chromium.launchPersistentContext(userDataDir, {
    channel: "chromium",
    headless: true,
    args: [`--disable-extensions-except=${extensionRoot}`, `--load-extension=${extensionRoot}`],
    env: { ...process.env, DUNTON_DATA_DIR: dataDirectory, DUNTON_OLLAMA_URL: model.url, DUNTON_LOCAL_MODEL: "fake-local" }
  });
  const panelUrl = `chrome-extension://${extensionId}/sidepanel.html`;

  let context = await launch();
  try {
    const page = await context.newPage();
    await page.goto(panelUrl);
    await page.waitForFunction(() => /Local Runtime · 1 Project/.test(document.getElementById("runtime-status").textContent), null, { timeout: 15_000 });
    await page.selectOption("#project-select", project.projectId);
    await page.click("#bind-project-button");
    await page.waitForSelector("#thread-card:not([hidden])");
    await page.waitForFunction(() => document.getElementById("tier-indicator").dataset.state === "local");

    await page.click("summary:has-text('Choose sources')");
    await page.check('#context-options input[name="context-resource"]');
    await page.fill("#thread-input", "Does quartz stain?");
    await page.click("#thread-send-button");
    await page.waitForFunction(() => document.querySelectorAll("#thread-messages .thread-message").length === 2, null, { timeout: 15_000 });
    assert.match(await page.locator(".thread-message.assistant .thread-text").textContent(), /Fake local answer 1 \[S1\]/);

    await page.click("button[data-memory-from]");
    await page.waitForSelector("#memory-preview:not([hidden])");
    await page.click("#memory-commit-button");
    await page.waitForFunction(() => document.querySelectorAll("#thread-messages .thread-message.receipt").length === 1, null, { timeout: 15_000 });

    const hud = await context.newPage();
    await hud.goto(`chrome-extension://${extensionId}/hud.html`);
    await hud.waitForFunction(() => document.getElementById("hud-project-name").textContent === "Kitchen", null, { timeout: 15_000 });
  } finally {
    await context.close();
  }

  // Restart the browser: the Thread is Runtime-owned, so it comes back from
  // the portable Project folder with no repeated model call.
  const callsBeforeRestart = model.prompts.length;
  context = await launch();
  try {
    const page = await context.newPage();
    await page.goto(panelUrl);
    await page.selectOption("#project-select", project.projectId);
    await page.click("#bind-project-button");
    await page.waitForFunction(() => document.querySelectorAll("#thread-messages .thread-message").length === 3, null, { timeout: 15_000 });
    assert.match(await page.locator("#thread-reentry").textContent(), /last asked: “Does quartz stain\?”/);
    assert.equal(model.prompts.length, callsBeforeRestart, "re-entry repeats no model call");
  } finally {
    await context.close();
    model.server.close();
  }

  const [thread] = await store.listThreads(project.projectId);
  const { messages } = await store.getThread(project.projectId, thread.thread_id);
  assert.deepEqual(messages.map((message) => message.role), ["user", "assistant", "receipt"]);
  assert.equal((await store.readProjectRecords(project.projectId, "knowledge")).length, 1);
});
