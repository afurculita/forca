---
issue: 08-durability-invariant-repairs.md
write_paths:
  - apps/dunton/packages/project-store/src/portable-project-store.js
  - apps/dunton/packages/project-store/test/portable-project-store.test.mjs
  - apps/dunton/packages/runtime-core/src/runtime-service.js
  - apps/dunton/apps/extension/service-worker.js
  - apps/dunton/apps/extension/sidepanel.js
  - apps/dunton/apps/extension/test/sidepanel-durability.test.mjs
  - apps/dunton/scripts/check.mjs
  - apps/dunton/package.json
exclusive_resources: [dunton-static-checks-gate]
---

# Durability-Invariant Repairs (Q15/Q16/Q17) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development (recommended) or executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restore architecture §6's invariant (an error surfaced to the extension always means the canonical write did not complete) on `bindWindow`/`resetWindowBindings`, surface the store's durability rider in the side panel instead of dropping it, and pin `listCurrentWindowTabs`' tab titles to `safeTabLabel` with a static invariant.

**Architecture:** Copy the one existing known-good pattern — `captureResources`' `PostCommitDurabilityError` catch plus `durability: { synced: false, reason }` rider (`portable-project-store.js:265-274`, `:330-333`) — into the other two canonical single-file writes; move their response-payload composition into the store exactly as `resources.capture` already does so the dispatch forwards raw; read the rider in `sidepanel.js` and reuse the existing `warning` notice kind; make the Q17 fix un-revertible via a `check.mjs` string invariant.

**Tech Stack:** Build-free MV3 extension (raw ES modules, no bundler, no logger), Node 24 `node --test`, Playwright headless Chromium (hoisted at monorepo root) for the rendered suite.

---

## Claim summary

- `apps/dunton/packages/project-store/src/portable-project-store.js` — Q15 fix in `bindWindow` and `resetWindowBindings`.
- `apps/dunton/packages/project-store/test/portable-project-store.test.mjs` — three new store tests (fail if Q15 is reverted).
- `apps/dunton/packages/runtime-core/src/runtime-service.js` — the two dispatch cases forward the store result raw.
- `apps/dunton/apps/extension/service-worker.js` — Q17 one-line `safeTabLabel` fix.
- `apps/dunton/apps/extension/sidepanel.js` — Q16 `durabilityNote` helper + four call sites.
- `apps/dunton/apps/extension/test/sidepanel-durability.test.mjs` — new rendered suite (fails if Q16 is reverted).
- `apps/dunton/scripts/check.mjs` — Q17 static invariant (fails `npm run check` if Q17 is reverted).
- `apps/dunton/package.json` — adds the new rendered test file to the `test` script's explicit file list.

`exclusive_resources: [dunton-static-checks-gate]` because TDD ordering makes `npm test` (Task 1) and `npm run check` (Task 4) deliberately red mid-issue.

**No protocol change.** `safeTabLabel` already exists in `packages/protocol/src/runtime-protocol.js:171` and in the vendored `apps/extension/vendor/runtime-protocol.js`, and `service-worker.js:8` already imports it. No `sync:extension` run, no vendor claim.

**Not claimed, deliberately:** `STATE.md`, `worklog.md`, `decisions.md`, `open-questions.md` (orchestrator-owned), `issues/execution-order.md` (triage-owned), `apps/runtime/scripts/selftest.mjs` and `packages/runtime-core/test/runtime-service.test.mjs` (their assertions pass unmodified — see Task 3). Do not stage or commit; L3.commit owns the shared Git index.

**UI note (founder policy 2026-08-10):** the only user-visible change is new sentence text inside the existing `#notice` element using the existing `warning` kind (`.notice.warning`, `sidepanel.css:89`; `--warning` tokens `sidepanel.css:11`/`:29`) — the same mechanism wave 3's Project-size warning and wave 5's withheld-rows count already use. Behavior only; no new UI, no layout or visual change, nothing for a Claude Design pass.

## Verified premises (read on disk 2026-08-24)

- `portable-project-store.js:149` (`bindWindow`) and `:168` (`resetWindowBindings`) call `writeJsonAtomic(this.deviceStatePath, …)` bare; `captureResources` catches `PostCommitDurabilityError` at `:265-274` and attaches the rider at `:330-333`.
- `PostCommitDurabilityError` (`:48-55`) is module-private (exports are `ProjectStoreError`, `CaptureRejectedError`, `PortableProjectStore` only) with one construction site, `syncDirectoryAfterRename` (`:704`). The fix must not export it or add construction sites — `instanceof` inside the module needs neither.
- `runtime-service.js` `normalizeError` (`:89-95`) passes only `ProtocolError` or errors with a string `.code`; `PostCommitDurabilityError` has no `.code`, so it becomes generic `runtime_error` today. Dispatch: `views.bind_project` `:51-52` wraps `{ binding: … }`, `views.reset_bindings` `:53-55` returns `{ reset: true }`, `resources.capture` `:56-57` forwards raw.
- `service-worker.js:96` is `title: tab.title || tab.url,`; `safeTabLabel` is imported at `:8` and already used in `captureSelectedTabs` (`:113`); `safeTabLabel` (`runtime-protocol.js:171-183`) never throws and falls back to origin-or-placeholder. `sidepanel.js:605` is `url.textContent = tab.url;`.
- `sidepanel.js` never references `durability` (grep: zero hits). Capture notices at `:161-164` and `:220-223` use `result.projectSize ? "warning" : "success"`. `bindSelectedProject` (`:146-148`) sets its notice then calls `refresh()`, whose synchronous `clearNotice()` (`:51`) wipes it before paint; `createProject` (`:129`) already uses `refresh({ preserveNotice: true })` for exactly this reason.
- SW `captureSelectedTabs` returns `{ ...result, skipped }` (`:143`) and `captureCurrentPage` returns the runtime result raw — the rider already reaches the panel on both capture paths.
- `withNthSyncFailure(n, run)` (store test `:971-992`) fails the nth process-wide `FileHandle#sync()` during `run` only. `initialize()` is `mkdir` only (`:69-71`); reads never sync — so for both `bindWindow` and `resetWindowBindings`, sync #1 is the temp-fd sync (pre-rename) and sync #2 is the post-rename directory fsync. The existing capture test (`:271-300`, `@story US-08`) uses `withNthSyncFailure(2, …)`; copy its shape.
- `check.mjs:37` asserts vendor byte-equality; `:49-55` is the string-pin invariant precedent; `check.mjs` has no invariant on service-worker tab titles.
- Consumers of the bind/reset wire shapes: `selftest.mjs:30-40` asserts `bound.data.binding.projectId` and `reset.data.reset`; `runtime-service.test.mjs:54-76` asserts `bound.ok` and `reset.data.reset`; `sidepanel.js:120`/`:146` ignore the bind response today; `newtab.js` uses neither. The chosen shapes keep all of these passing unmodified.
- `npm test` (`package.json:11`) is an explicit file list ending in `apps/extension/test/sidepanel-restore.test.mjs`; a new test file must be appended there or it never runs.

---

### Task 1: Store tests for Q15 (red)

**Files:**
- Test: `apps/dunton/packages/project-store/test/portable-project-store.test.mjs` (append at end of file; `withNthSyncFailure` at `:971` and all needed imports already exist)

- [ ] **Step 1: Write the three failing tests**

Append to the end of `portable-project-store.test.mjs`:

```js
// @story dunton/project-continuity-loop/US-11
// Q15: §6 names views.bind_project alongside resources.capture as canonical
// single-file atomic writes. A directory-fsync failure after the rename
// committed must report success plus a durability rider — the exact contract
// captureResources already keeps (US-08 test above). Sync #1 is the
// device-state temp-fd sync; #2 is the containing-directory fsync that runs
// after the rename already committed.
test("a directory-fsync failure after the bind commit still reports bind success (Q15 vs §6)", async () => {
  const dataDirectory = await mkdtemp(path.join(os.tmpdir(), "dunton-bind-durability-"));
  const store = new PortableProjectStore({ dataDirectory });
  const project = await store.createProject({
    name: "Bind durability",
    objective: "Q15 coverage.",
    mode: "project"
  });

  const syncCounts = await withNthSyncFailure(2, () =>
    store.bindWindow({ windowRef: "9", projectId: project.projectId })
  );

  assert.equal(syncCounts.result.binding.projectId, project.projectId);
  assert.equal(
    syncCounts.result.durability?.synced,
    false,
    "the durability gap rides on the result, not silently discarded (Q7)"
  );
  const binding = await store.getWindowBinding("9");
  assert.equal(binding.projectId, project.projectId, "the bind committed despite the fsync failure");
});

// @story dunton/project-continuity-loop/US-11
test("a directory-fsync failure after the reset commit still reports reset success (Q15 vs §6)", async () => {
  const dataDirectory = await mkdtemp(path.join(os.tmpdir(), "dunton-reset-durability-"));
  const store = new PortableProjectStore({ dataDirectory });
  const project = await store.createProject({
    name: "Reset durability",
    objective: "Q15 coverage.",
    mode: "project"
  });
  await store.bindWindow({ windowRef: "1", projectId: project.projectId });

  const syncCounts = await withNthSyncFailure(2, () => store.resetWindowBindings());

  assert.equal(syncCounts.result.reset, true);
  assert.equal(
    syncCounts.result.durability?.synced,
    false,
    "the durability gap rides on the result, not silently discarded (Q7)"
  );
  assert.equal(await store.getWindowBinding("1"), null, "the reset committed despite the fsync failure");
});

// @story dunton/project-continuity-loop/US-11
// §6's invariant is two-sided: this pins the fix to PostCommitDurabilityError
// only — a pre-rename failure (sync #1, the temp-fd sync) commits nothing and
// must still reject.
test("a pre-rename failure during bind still rejects (§6: error means nothing committed)", async () => {
  const dataDirectory = await mkdtemp(path.join(os.tmpdir(), "dunton-bind-prerename-"));
  const store = new PortableProjectStore({ dataDirectory });
  const project = await store.createProject({
    name: "Bind pre-rename",
    objective: "Q15 two-sided coverage.",
    mode: "project"
  });

  await assert.rejects(
    withNthSyncFailure(1, () => store.bindWindow({ windowRef: "9", projectId: project.projectId })),
    /injected EIO/
  );
  assert.equal(await store.getWindowBinding("9"), null, "nothing was committed");
});
```

- [ ] **Step 2: Run and verify the first two fail, the third passes**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && node --test packages/project-store/test/portable-project-store.test.mjs`
Expected: the two "directory-fsync failure … still reports … success" tests FAIL (rejected with `PostCommitDurabilityError: Canonical rename … committed, but the containing-directory fsync failed`); the pre-rename test PASSES (that behavior is already correct). All pre-existing tests pass. `npm test` is now deliberately red — the `dunton-static-checks-gate` claim is active.

### Task 2: Store fix for Q15 (green)

**Files:**
- Modify: `apps/dunton/packages/project-store/src/portable-project-store.js:142-171` (`bindWindow`, `resetWindowBindings`)

- [ ] **Step 1: Replace `bindWindow`**

Current body (`:142-151`) ends with `await writeJsonAtomic(this.deviceStatePath, state); return state.windowBindings[windowRef];`. Replace the whole method with:

```js
  async bindWindow({ windowRef, projectId }) {
    await this.readManifest(projectId);
    const state = await this.readDeviceState();
    state.windowBindings[windowRef] = {
      projectId,
      boundAt: this.now()
    };
    // §6: views.bind_project is a canonical single-file atomic write. A
    // PostCommitDurabilityError means the rename already committed, so §6
    // requires reporting success (Q15, mirroring captureResources); any
    // other failure means nothing committed and rejects exactly as before.
    let durabilityFailure = null;
    try {
      await writeJsonAtomic(this.deviceStatePath, state);
    } catch (error) {
      if (!(error instanceof PostCommitDurabilityError)) throw error;
      durabilityFailure = error;
    }
    return {
      binding: state.windowBindings[windowRef],
      // Q7: the durability gap rides on the result, never silently dropped.
      ...(durabilityFailure ? { durability: { synced: false, reason: durabilityFailure.message } } : {})
    };
  }
```

- [ ] **Step 2: Replace `resetWindowBindings`**

Keep its existing eight-line `// §3 session scoping …` comment verbatim, then:

```js
    await this.initialize();
    let durabilityFailure = null;
    try {
      await writeJsonAtomic(this.deviceStatePath, { version: 1, windowBindings: {} });
    } catch (error) {
      // Q15, mirroring captureResources: PostCommitDurabilityError means the
      // rename already committed — §6 requires success; anything else rejects.
      if (!(error instanceof PostCommitDurabilityError)) throw error;
      durabilityFailure = error;
    }
    return {
      reset: true,
      ...(durabilityFailure ? { durability: { synced: false, reason: durabilityFailure.message } } : {})
    };
```

Why these shapes: the store composes the full response payload for these two requests exactly as it already does for `resources.capture` — the layer that owns §6 semantics owns the rider; the happy-path wire shapes `{ binding }` / `{ reset: true }` stay byte-identical (no consumer changes); and the persisted binding record is never polluted with transport metadata (the rider is a sibling of `binding`, not a field inside it). Do NOT export `PostCommitDurabilityError` and do not add a construction site — it stays module-private with `syncDirectoryAfterRename` (`:704`) as its only producer.

- [ ] **Step 3: Run store tests**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && node --test packages/project-store/test/portable-project-store.test.mjs`
Expected: PASS, including the three Task 1 tests and all pre-existing binding tests (`:995-1060` never read `bindWindow`'s return value).

### Task 3: Dispatch forwards the store results raw

**Files:**
- Modify: `apps/dunton/packages/runtime-core/src/runtime-service.js:51-55`

- [ ] **Step 1: Change the two cases**

Replace:

```js
      case "views.bind_project":
        return { binding: await this.projectStore.bindWindow(payload) };
      case "views.reset_bindings":
        await this.projectStore.resetWindowBindings();
        return { reset: true };
```

with (the `resources.capture` precedent at `:56-57`):

```js
      case "views.bind_project":
        return await this.projectStore.bindWindow(payload);
      case "views.reset_bindings":
        return await this.projectStore.resetWindowBindings();
```

- [ ] **Step 2: Run the service tests and selftest**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && node --test packages/runtime-core/test/runtime-service.test.mjs && npm run selftest:runtime`
Expected: PASS unmodified — `bound.data.binding.projectId` (selftest `:32`), `reset.data.reset` (selftest `:40`, service test `:71`) match the new store-composed payloads. If either fails, the store shapes from Task 2 are wrong — fix there, not in the tests.

### Task 4: Q17 — check.mjs invariant (red), then the one-line fix (green)

**Files:**
- Modify: `apps/dunton/scripts/check.mjs` (insert after the restore-wiring block ending `:55`)
- Modify: `apps/dunton/apps/extension/service-worker.js:96`

- [ ] **Step 1: Add the failing static invariant**

Insert after the `for (const wiring of […])` block (`check.mjs:49-55`):

```js
// Q17 (project-continuity-loop US-02): tab titles sent to the panel must
// never fall back to the raw tab URL — a URL carrying userinfo credentials
// or query tokens would leak into a rendered label the moment the adjacent
// URL span is cleaned up. listCurrentWindowTabs must route through
// safeTabLabel, which reduces a URL to its origin and never throws.
const serviceWorkerJs = await readFile(path.join(extensionRoot, "service-worker.js"), "utf8");
assert.ok(
  serviceWorkerJs.includes("title: safeTabLabel(tab.title, tab.url)"),
  "service-worker.js must build listCurrentWindowTabs titles with safeTabLabel (project-continuity-loop US-02, Q17)."
);
assert.ok(
  !/title:\s*tab\.title\s*\|\|/.test(serviceWorkerJs),
  "service-worker.js must not fall back to a raw tab URL for a title (project-continuity-loop US-02, Q17)."
);
```

(`readFile` and `path` are already imported at `check.mjs:2-3`; `extensionRoot` at `:8`.)

- [ ] **Step 2: Run check to verify it fails**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && npm run check`
Expected: FAIL with "service-worker.js must build listCurrentWindowTabs titles with safeTabLabel". `npm run check` is now deliberately red — covered by the `dunton-static-checks-gate` claim.

- [ ] **Step 3: Fix service-worker.js:96**

In `listCurrentWindowTabs`, replace:

```js
        title: tab.title || tab.url,
```

with:

```js
        title: safeTabLabel(tab.title, tab.url),
```

`safeTabLabel` is already imported at `:8` — no new identifier, no wiring, nothing for the build-free module graph.

- [ ] **Step 4: Run check to verify it passes**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && npm run check`
Expected: "Dunton MVP static checks passed." (both new assertions green; the regex no longer matches because line 96 now starts `title: safeTabLabel(`). Reverting Step 3 makes `npm run check` fail — that is Q17's fails-if-reverted test.

### Task 5: Rendered test for Q16 (red)

**Files:**
- Create: `apps/dunton/apps/extension/test/sidepanel-durability.test.mjs`
- Modify: `apps/dunton/package.json:11` (append the file to the `test` script list)

- [ ] **Step 1: Create the test file**

Full contents (harness copied from `sidepanel-restore.test.mjs`, trimmed to what these flows need):

```js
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
```

- [ ] **Step 2: Wire it into `npm test`**

In `apps/dunton/package.json`, append ` apps/extension/test/sidepanel-durability.test.mjs` to the end of the `test` script's file list (after `apps/extension/test/sidepanel-restore.test.mjs`). Without this the suite never runs — the list is explicit.

- [ ] **Step 3: Run it and verify it fails**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && node --test apps/extension/test/sidepanel-durability.test.mjs`
Expected: S1 FAILS (notice reads `Captured 1 new page.` with kind `success` — the rider is dropped), S3 and S4 FAIL (notice is empty: `refresh()`'s synchronous `clearNotice()` wipes the bind notice before paint), S2 PASSES. Do not run concurrently with any other e2e-driving agent (shared Playwright fixture rule).

### Task 6: Sidepanel surfacing for Q16 (green)

**Files:**
- Modify: `apps/dunton/apps/extension/sidepanel.js:119-129, 146-148, 161-164, 220-223, ~666`

- [ ] **Step 1: Add the shared helper**

Directly after `projectSizeNote` (`:666-670`), add:

```js
function durabilityNote(result) {
  // Q16 (architecture §6 / Q7): a committed write whose post-commit fsync
  // failed must warn — calmly, never as an error. The store guarantees
  // `durability` only ever appears on a write that committed.
  return result?.durability
    ? " Saved, but this device could not confirm it will survive a sudden power loss right now."
    : "";
}
```

The sentence must stay byte-identical to the test's `DURABILITY_SENTENCE`. Wording rationale: the write committed and normal use is safe — only sudden power loss is at risk — so the copy states what saved and what is unconfirmed, without failure language and without promising a re-check we cannot guarantee (device state and each Project directory fsync independently).

- [ ] **Step 2: Capture current page (`:161-164`)**

Replace:

```js
    setNotice(
      `${captureOutcomeSummary(result.captured)}.${projectSizeNote(result)}`,
      result.projectSize ? "warning" : "success"
    );
```

with:

```js
    setNotice(
      `${captureOutcomeSummary(result.captured)}.${projectSizeNote(result)}${durabilityNote(result)}`,
      result.projectSize || result.durability ? "warning" : "success"
    );
```

- [ ] **Step 3: Capture selected tabs (`:220-223`)**

Replace:

```js
    setNotice(
      `${captureOutcomeSummary(result.captured)}.${projectSizeNote(result)}${skippedNote}`,
      result.projectSize ? "warning" : "success"
    );
```

with:

```js
    setNotice(
      `${captureOutcomeSummary(result.captured)}.${projectSizeNote(result)}${durabilityNote(result)}${skippedNote}`,
      result.projectSize || result.durability ? "warning" : "success"
    );
```

(The SW returns `{ ...result, skipped }`, so the rider is already present on this path.)

- [ ] **Step 4: Bind selected project (`:146-148`)**

Replace:

```js
    await runtime("views.bind_project", { windowRef: String(state.windowId), projectId });
    setNotice("This window now uses that Project.", "success");
    await refresh();
```

with:

```js
    const bound = await runtime("views.bind_project", { windowRef: String(state.windowId), projectId });
    setNotice(
      `This window now uses that Project.${durabilityNote(bound)}`,
      bound.durability ? "warning" : "success"
    );
    await refresh({ preserveNotice: true });
```

`preserveNotice: true` is the established pattern (`createProject`, `:129`); without it `refresh()`'s synchronous `clearNotice()` erases the notice before paint — which would silently discard the durability note all over again (and today erases the success message).

- [ ] **Step 5: Create-project bind site (`:119-128`)**

Replace:

```js
    if (state.windowId !== null) {
      await runtime("views.bind_project", { windowRef: String(state.windowId), projectId: response.project.projectId });
    }
    event.currentTarget.reset();
    setNotice(
      state.windowId === null
        ? `Created “${response.project.name}” locally. Reopen Dunton from its toolbar button to bind it to this window.`
        : `Created “${response.project.name}” locally.`,
      "success"
    );
```

with:

```js
    let bound = null;
    if (state.windowId !== null) {
      bound = await runtime("views.bind_project", { windowRef: String(state.windowId), projectId: response.project.projectId });
    }
    event.currentTarget.reset();
    setNotice(
      state.windowId === null
        ? `Created “${response.project.name}” locally. Reopen Dunton from its toolbar button to bind it to this window.`
        : `Created “${response.project.name}” locally.${durabilityNote(bound)}`,
      bound?.durability ? "warning" : "success"
    );
```

(The following `await refresh({ preserveNotice: true });` at `:129` is already correct — leave it.)

The startup `views.reset_bindings` caller (`service-worker.js:24`) is deliberately untouched: it is fire-and-forget with no user surface, and whether that path gets a diagnostic trail is open question Q9 — a founder call this issue must not preempt. The rider now exists in reset's response for whichever consumer Q9 decides on.

- [ ] **Step 6: Run the rendered suite to verify it passes**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && node --test apps/extension/test/sidepanel-durability.test.mjs`
Expected: PASS — all four scenarios. Reverting any Step 1-5 change makes S1/S3/S4 fail — that is Q16's fails-if-reverted test.

### Task 7: Full verification and hand-off

- [ ] **Step 1: Full local gates**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && npm run check && npm test && npm run selftest:runtime`
Expected: all green — static checks (including the new Q17 invariant and vendor byte-equality, untouched), the full `node --test` list (including both rendered suites; the restore suite's `views.bind_project` stub returns `{ ok: true, data: {} }`, which the panel still ignores in that flow's assertions), and the Native Messaging selftest. The `dunton-static-checks-gate` claim can be released only after this step is green.

- [ ] **Step 2: Manual spot-check (build-free surface)**

Load `apps/extension/` unpacked in Chrome, open the panel, capture a page, and open the tab picker: capture shows the normal success notice, the tab list shows titles (now `safeTabLabel`-derived) with URLs beneath. This confirms no `ReferenceError` from the raw-ES-module graph (the only new identifier, `durabilityNote`, is defined in the same file that calls it; `safeTabLabel` was already imported).

- [ ] **Step 3: Hand off**

Report the exact paths touched (the eight claimed `write_paths`), the commands run with results, and that `dunton-static-checks-gate` was held during Tasks 1-6 and released green. Do not stage or commit; do not write `STATE.md`, `worklog.md`, `decisions.md`, or `open-questions.md` — the orchestrator owns those.

---

## Self-review

- **Spec coverage:** Q15 → Tasks 1-3 (both writes, both directions of §6, store composes payloads, dispatch dumb); Q16 → Tasks 5-6 (all four rider-bearing call sites, existing warning kind, calm wording, rendered fails-if-reverted coverage); Q17 → Task 4 (fix + check.mjs invariant, invariant-first so the red run proves it bites). Every fix has a test that fails on revert: Task 1 tests (Q15), Task 5 S1/S3/S4 (Q16), Task 4 Step 1 invariant (Q17).
- **Placeholder scan:** every code step carries the complete code; no TBDs.
- **Type consistency:** `durability: { synced: false, reason }` shape identical across store (`:330-333` precedent), both new store methods, stub payloads, and store tests; `DURABILITY_SENTENCE` byte-matches `durabilityNote`'s string (leading space included); `{ binding }` / `{ reset: true }` shapes verified against `selftest.mjs:30-40` and `runtime-service.test.mjs:54-76`.
- **Premises:** every cited line number was read on disk 2026-08-24 (see Verified premises); none inherited from the triage brief unchecked.
