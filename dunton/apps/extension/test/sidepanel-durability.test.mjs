// @story dunton/project-continuity-loop/US-08
// Rendered coverage for the durability rider's user-facing surfacing (Q16):
// a capture or bind that committed but whose containing-directory fsync
// failed must show the existing warning notice kind — never a plain success,
// never an error. Drives the real sidepanel.html + sidepanel.js in headless
// Chromium (Playwright, hoisted at the monorepo root) against a stubbed
// `chrome.*`, like sidepanel-restore.test.mjs: check.mjs is static text
// only, so without this file no repository mechanism could re-run these
// notice paths.
import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const extensionRoot = path.resolve(import.meta.dirname, "..");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };

const PROJECT_A = "11111111-1111-4111-8111-111111111111";
const PROJECT_B = "22222222-2222-4222-8222-222222222222";

// Must stay byte-identical to sidepanel.js's durabilityNote() sentence,
// leading space included.
const DURABILITY_SENTENCE =
  " Saved, but this device could not confirm it will survive a sudden power loss right now.";

function installChromeStub({ projectA, projectB, capture, bind }) {
  window.__sent = [];
  let boundProjectId = projectA;
  const project = (projectId, name) => ({
    projectId,
    name,
    objective: "objective",
    reentry: { workingResourceCount: 1, nextAction: "Continue" }
  });
  const projects = { [projectA]: project(projectA, "Alpha"), [projectB]: project(projectB, "Beta") };
  window.chrome = {
    runtime: {
      id: "smoke-extension",
      sendMessage: async (message) => {
        window.__sent.push(message);
        if (message.type === "browser.current_window") return { ok: true, data: { windowId: 7 } };
        if (message.type === "browser.capture_current") return capture;
        if (message.type === "runtime.request") {
          switch (message.requestType) {
            case "health.check": return { ok: true, data: { projectCount: 2 } };
            case "projects.list": return { ok: true, data: { projects: [projects[projectA], projects[projectB]] } };
            case "views.get_binding": return { ok: true, data: { binding: { projectId: boundProjectId } } };
            case "views.bind_project":
              boundProjectId = message.payload.projectId;
              return bind || { ok: true, data: { binding: { projectId: boundProjectId } } };
            case "projects.get": return { ok: true, data: { project: projects[message.payload.projectId] } };
            case "workshop.list": return { ok: true, data: { drafts: [], modules: [] } };
            case "workshop.tasks.list": return { ok: true, data: { tasks: [] } };
            default: return { ok: false, error: { message: `unstubbed ${message.requestType}` } };
          }
        }
        return { ok: false, error: { message: `unstubbed ${message.type}` } };
      }
    },
    permissions: { request: async () => true, remove: async () => true }
  };
}

async function assertNotice(page, text, kind) {
  try {
    await page.waitForFunction(
      (expected) => document.getElementById("notice").textContent === expected,
      text,
      { timeout: 5000 }
    );
  } catch {
    assert.equal(await page.locator("#notice").textContent(), text, "notice text");
  }
  assert.equal(await page.locator("#notice").getAttribute("class"), `notice ${kind}`);
}

const captured = [{ resourceId: "res-1", title: "Page 1", url: "https://a.test/1", outcome: "created" }];

const scenarios = [
  {
    name: "S1 capture with a durability rider shows the warning notice, not a plain success",
    capture: { ok: true, data: { captured, outcomes: [], durability: { synced: false, reason: "injected EIO" } } },
    run: async (page) => {
      await page.click("#capture-current-button");
      await assertNotice(page, `Captured 1 new page.${DURABILITY_SENTENCE}`, "warning");
    }
  },
  {
    name: "S2 capture without a rider keeps the plain success notice",
    capture: { ok: true, data: { captured, outcomes: [] } },
    run: async (page) => {
      await page.click("#capture-current-button");
      await assertNotice(page, "Captured 1 new page.", "success");
    }
  },
  {
    name: "S3 bind with a durability rider warns, surviving the post-bind refresh",
    capture: { ok: false, error: { message: "unused" } },
    bind: { ok: true, data: { binding: { projectId: PROJECT_B }, durability: { synced: false, reason: "injected EIO" } } },
    run: async (page) => {
      await page.selectOption("#project-select", PROJECT_B);
      await page.click("#bind-project-button");
      await assertNotice(page, `This window now uses that Project.${DURABILITY_SENTENCE}`, "warning");
    }
  },
  {
    name: "S4 bind without a rider keeps its success notice visible after the refresh",
    capture: { ok: false, error: { message: "unused" } },
    run: async (page) => {
      await page.selectOption("#project-select", PROJECT_B);
      await page.click("#bind-project-button");
      await assertNotice(page, "This window now uses that Project.", "success");
    }
  }
];

test("Q16 — durability rider surfaces as the existing warning notice (rendered, headless Chromium)", async (t) => {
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
        const page = await browser.newPage();
        try {
          await page.addInitScript(installChromeStub, {
            projectA: PROJECT_A,
            projectB: PROJECT_B,
            capture: scenario.capture,
            bind: scenario.bind ?? null
          });
          await page.goto(`${base}/sidepanel.html`);
          await page.waitForSelector("#project-card:not([hidden])");
          await scenario.run(page);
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
