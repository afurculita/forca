// @story dunton/project-continuity-loop/US-12
// Committed rendered suite for the side panel's selective Working Set
// restore. Drives the real sidepanel.html + sidepanel.js in headless
// Chromium (Playwright, hoisted at the monorepo root) against a stubbed
// `chrome.*`. Committed by plan-review order (2026-08-21): check.mjs is
// static text only, so without this file no repository mechanism could
// re-run these paths.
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
const resource = (n, url) => ({
  resourceId: `res-${n}`,
  title: `Page ${n}`,
  url,
  state: "working",
  capturedAt: "2026-08-21T00:00:00Z",
  contentHash: null
});

const EMPTY_NOTICE = "There are no saved web resources in this Working Set yet.";
const ALL_BLOCKED_NOTICE =
  "None of this Working Set's saved pages can be reopened — their saved URLs are blocked by Dunton's URL policy. The Resources themselves are unchanged.";
const PROJECT_CHANGED_NOTICE = "This window's Project changed. Press Restore Working Set again.";
const PROJECT_CHANGED_MID_FETCH_NOTICE =
  "This window's Project changed before the Working Set finished loading. Press Restore Working Set again.";
const partialBlockedNotice = (count) =>
  `${count} of this Working Set's saved pages can't be reopened — their saved URLs are blocked by Dunton's URL policy. The Resources themselves are unchanged.`;

function installChromeStub({ projectA, projectB, restore, open }) {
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
        if (message.type === "browser.open_resources") {
          return open || { ok: true, data: { opened: (message.resources || []).length } };
        }
        if (message.type === "runtime.request") {
          switch (message.requestType) {
            case "health.check": return { ok: true, data: { projectCount: 2 } };
            case "projects.list": return { ok: true, data: { projects: [projects[projectA], projects[projectB]] } };
            case "views.get_binding": return { ok: true, data: { binding: { projectId: boundProjectId } } };
            case "views.bind_project":
              boundProjectId = message.payload.projectId;
              return { ok: true, data: {} };
            case "projects.get": return { ok: true, data: { project: projects[message.payload.projectId] } };
            case "workshop.list": return { ok: true, data: { drafts: [], modules: [] } };
            case "workshop.tasks.list": return { ok: true, data: { tasks: [] } };
            case "projects.restore_working_set":
              if (typeof restore?.delayMs === "number") {
                await new Promise((resolve) => setTimeout(resolve, restore.delayMs));
              }
              return restore;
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
const visible = (page, selector) => page.locator(selector).isVisible();

const scenarios = [
  {
    name: "S1 selective open: preselection, credential strip, display equals what opens",
    restore: {
      ok: true,
      data: {
        resources: [
          resource(1, "https://user:secret@a.test/1"),
          resource(2, "https://b.test/2"),
          resource(3, "https://c.test/3")
        ]
      }
    },
    open: null,
    run: async (page, sent) => {
      await page.click("#restore-button");
      assert.ok(await visible(page, "#restore-picker"), "picker should open");
      assert.equal(await page.locator("#restore-list .tab-choice").count(), 3);
      assert.equal(await page.locator("#restore-list input:checked").count(), 3, "checklist must be preselected");
      assert.equal(await page.locator("#notice").textContent(), "", "no warning fires when nothing was withheld");
      assert.equal(
        await page.locator("#restore-list .tab-url").first().textContent(),
        "https://a.test/1",
        "the checklist must display the sanitized URL that will actually open (decisions.md 2026-08-21 applied at restore)"
      );
      await page.locator("#restore-list input").nth(1).uncheck();
      await page.click("#restore-selected-button");
      await assertNotice(page, "Opened 2 saved pages in background tabs.", "success");
      const calls = await sent();
      const call = calls.findLast((message) => message.type === "browser.open_resources");
      assert.ok(call, "confirm must call browser.open_resources");
      assert.deepEqual(
        call.resources.map((entry) => entry.url),
        ["https://a.test/1", "https://c.test/3"],
        "opens exactly the confirmed subset, credential-stripped, never verbatim"
      );
      assert.ok(!(await visible(page, "#restore-picker")), "picker closes on success");
    }
  },
  {
    name: "S2 empty Working Set has its own notice",
    restore: { ok: true, data: { resources: [] } },
    open: null,
    run: async (page, sent) => {
      await page.click("#restore-button");
      await assertNotice(page, EMPTY_NOTICE, "error");
      assert.ok(!(await visible(page, "#restore-picker")));
      assert.ok(!(await sent()).some((message) => message.type === "browser.open_resources"));
    }
  },
  {
    name: "S3 all rows policy-blocked is a DIFFERENT state from empty",
    restore: {
      ok: true,
      data: { resources: [resource(1, "javascript:alert(1)"), resource(2, "https://a.test/cb?token=abc")] }
    },
    open: null,
    run: async (page, sent) => {
      assert.notEqual(ALL_BLOCKED_NOTICE, EMPTY_NOTICE, "the two states must never collapse into one notice");
      await page.click("#restore-button");
      await assertNotice(page, ALL_BLOCKED_NOTICE, "error");
      assert.ok(!(await visible(page, "#restore-picker")));
      assert.ok(!(await sent()).some((message) => message.type === "browser.open_resources"));
    }
  },
  {
    name: "S4 partial withholding: surviving rows offered, withheld rows counted in a warning notice",
    restore: {
      ok: true,
      data: { resources: [resource(1, "https://a.test/1"), resource(2, "javascript:alert(1)")] }
    },
    open: null,
    run: async (page, sent) => {
      await page.click("#restore-button");
      assert.ok(await visible(page, "#restore-picker"), "the picker still opens for the surviving rows");
      assert.equal(await page.locator("#restore-list .tab-choice").count(), 1);
      assert.equal(await page.locator("#restore-list .tab-url").first().textContent(), "https://a.test/1");
      await assertNotice(page, partialBlockedNotice(1), "warning");
      await page.click("#restore-selected-button");
      await assertNotice(page, "Opened 1 saved page in background tabs.", "success");
      const call = (await sent()).findLast((message) => message.type === "browser.open_resources");
      assert.ok(call, "confirm must call browser.open_resources");
      assert.deepEqual(
        call.resources.map((entry) => entry.url),
        ["https://a.test/1"],
        "withheld rows must never reach the worker"
      );
    }
  },
  {
    name: "S5 confirm with none selected opens nothing",
    restore: { ok: true, data: { resources: [resource(1, "https://a.test/1")] } },
    open: null,
    run: async (page, sent) => {
      await page.click("#restore-button");
      await page.locator("#restore-list input").first().uncheck();
      await page.click("#restore-selected-button");
      await assertNotice(page, "Opened no pages — none were selected.", "success");
      assert.ok(!(await sent()).some((message) => message.type === "browser.open_resources"), "no-op confirm must not message the worker");
      assert.ok(!(await visible(page, "#restore-picker")));
    }
  },
  {
    name: "S6 tab-open failure keeps the picker and reports the error",
    restore: { ok: true, data: { resources: [resource(1, "https://a.test/1")] } },
    open: { ok: false, error: { message: "Chrome could not open a tab." } },
    run: async (page) => {
      await page.click("#restore-button");
      await page.click("#restore-selected-button");
      await assertNotice(page, "Chrome could not open a tab.", "error");
      assert.ok(await visible(page, "#restore-picker"), "picker stays open for retry");
    }
  },
  {
    name: "S7 restore read fails (Project deleted / Runtime error)",
    restore: { ok: false, error: { message: "That Dunton Project is not available." } },
    open: null,
    run: async (page) => {
      await page.click("#restore-button");
      await assertNotice(page, "That Dunton Project is not available.", "error");
      assert.ok(!(await visible(page, "#restore-picker")));
    }
  },
  {
    name: "S8 confirming after the window's Project changed fails loud and opens nothing",
    restore: { ok: true, data: { resources: [resource(1, "https://a.test/1")] } },
    open: null,
    run: async (page, sent) => {
      await page.click("#restore-button");
      assert.ok(await visible(page, "#restore-picker"));
      await page.selectOption("#project-select", "22222222-2222-4222-8222-222222222222");
      await page.click("#bind-project-button");
      await page.waitForFunction(() => document.getElementById("current-project-heading").textContent === "Beta");
      assert.ok(await visible(page, "#restore-picker"), "the checklist survives a rebind until the person acts on it");
      await page.click("#restore-selected-button");
      await assertNotice(page, PROJECT_CHANGED_NOTICE, "error");
      assert.ok(!(await visible(page, "#restore-picker")), "the stale checklist closes at the guard");
      assert.ok(
        !(await sent()).some((message) => message.type === "browser.open_resources"),
        "a stale confirm must never open another Project's pages"
      );
    }
  },
  {
    // TOCTOU regression (rework finding 1, 2026-08-21): the rebind happens
    // WHILE projects.restore_working_set is in flight, not after the picker
    // is already showing (that's S8). Before the fix, the late-resolving
    // fetch re-read state.project.projectId AFTER the await to stamp
    // state.restore, so it stamped the NEW Project (B) onto the OLD
    // Project's (A) fetched resources. The confirm-time guard then compared
    // B against B and passed, silently opening Project A's saved pages
    // under Project B's binding.
    //
    // setBusy(true) currently disables #project-select / #bind-project-button
    // for the whole in-flight window too (it excludes their ids from the
    // generic disable sweep, then immediately re-disables both explicitly
    // via the same `busy` flag), so a real mouse click cannot land on Bind
    // while this fetch is in flight. That incidentally closes the window a
    // real person could hit today. The rebind below dispatches the Bind
    // button's click handler directly — the exact code path a real click
    // invokes — so the guard is proven against the state mutation itself,
    // not against whichever UI affordance happens to gate it this week.
    name: "S9 rebind while the restore fetch is in flight must abandon the stale fetch, never open it",
    restore: {
      ok: true,
      data: { resources: [resource(1, "https://a.test/1")] },
      delayMs: 150
    },
    open: null,
    run: async (page, sent) => {
      await page.click("#restore-button");
      // Rebind to Project B while projects.restore_working_set (issued for
      // Project A) is still in flight.
      await page.evaluate((pid) => {
        document.getElementById("project-select").value = pid;
        document.getElementById("bind-project-button")
          .dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
      }, PROJECT_B);
      await page.waitForFunction(() => document.getElementById("current-project-heading").textContent === "Beta");
      // Let the delayed fetch resolve and observe the outcome.
      await assertNotice(page, PROJECT_CHANGED_MID_FETCH_NOTICE, "error");
      assert.ok(
        !(await visible(page, "#restore-picker")),
        "a rebind during the fetch must abandon the stale result, never display Project A's pages under Project B"
      );
      // Drive the sequence through to a confirm attempt, as the bug only
      // manifests once someone tries to open the (stale, mis-stamped) list.
      if (await visible(page, "#restore-selected-button")) {
        await page.click("#restore-selected-button");
      }
      assert.ok(
        !(await sent()).some((message) => message.type === "browser.open_resources"),
        "Project A's saved pages must never open under Project B's binding"
      );
    }
  }
];

test("US-12 — selective Working Set restore (rendered, headless Chromium)", async (t) => {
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
            restore: scenario.restore,
            open: scenario.open
          });
          await page.goto(`${base}/sidepanel.html`);
          await page.waitForSelector("#project-card:not([hidden])");
          const sent = () => page.evaluate(() => window.__sent);
          await scenario.run(page, sent);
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
