---
issue: 06-working-set-selective-restore
write_paths:
  - apps/dunton/apps/extension/sidepanel.js
  - apps/dunton/apps/extension/sidepanel.html
  - apps/dunton/apps/extension/test/sidepanel-restore.test.mjs
  - apps/dunton/package.json
  - apps/dunton/scripts/check.mjs
exclusive_resources:
  - dunton-static-checks-gate
---

# Working Set selective restore (preselected checklist) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development (recommended) or executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the side panel's open-everything `restoreWorkingSet()` with a preselected checklist: the panel shows the returned Working Set (≤30), the person unticks what they don't want, and confirming opens exactly the confirmed subset as background tabs — nothing else, nothing automatic (PRD US-12, architecture §4, delta D6/§8.6). Every URL the checklist displays is the URL that will actually open: rows pass through the shared capture sanitizer, so a legacy credentialed URL is opened stripped, never verbatim (application of the recorded founder decision — see § Credentials below).

**Architecture:** View-local selection only. `projects.restore_working_set` stays a pure read with an unchanged request; the confirm step reuses the existing `browser.open_resources` service-worker message with the selected subset. No Runtime change, no protocol change, no extension storage, no new listeners, no permission use. The panel imports `evaluateCaptureUrl` from the already-vendored `./vendor/runtime-protocol.js` — the same module the service worker imports today — so there is exactly one URL policy in the extension. A new `#restore-picker` section mirrors the existing `#tab-picker` capture chooser exactly (structure, classes, close semantics), so the stylesheet is expected to need zero changes.

**Tech Stack:** Build-free MV3 extension (plain ES modules, no framework; `sidepanel.html:150` already loads `sidepanel.js` with `type="module"`, so the vendored import is a one-line addition, not a build change). Verification: `npm run check` invariants (extended in Task 1), a **committed** headless rendered suite `apps/extension/test/sidepanel-restore.test.mjs` wired into `npm test` (Task 2), the untouched existing suites, and recorded whole-loop manual QA owned by issue 07.

**Solution category:** Clean & elegant — reuses the panel's existing chooser pattern, existing CSS classes, the existing worker message, and the existing vendored policy module; no new mechanisms, no second URL policy.

---

## Claim summary

- `apps/dunton/apps/extension/sidepanel.js` — the issue's named file: vendored-sanitizer import, checklist state, render, confirm/close handlers, hygiene closes.
- `apps/dunton/apps/extension/sidepanel.html` — the checklist section's static DOM (the panel's convention is static sections + JS list rendering).
- `sidepanel.css` is **not claimed and not modified** (re-gate 2026-08-21: a conditional claim is neither in nor out, so it is out). Every class the new section and its notices use already exists on disk — including the warning treatment: `.notice.warning` at `sidepanel.css:89`, `--warning` tokens at `:11` (light) / `:29` (dark), and the `"warning"` notice kind already used by the panel at `sidepanel.js:152/211`. If execution uncovers a genuine stylesheet defect, stop and report a claim widening to the orchestrator — never edit outside claims.
- `apps/dunton/apps/extension/test/sidepanel-restore.test.mjs` — **new committed test**: the eight-scenario rendered suite (plan-review order: the harness must be permanent, not scratchpad — `check.mjs` is static text and could never re-run these paths).
- `apps/dunton/package.json` — appends the new test file to the `npm test` file list so the suite actually runs in the repository's standard gate.
- `apps/dunton/scripts/check.mjs` — new static invariants (id coverage + restore wiring pins); cheap drift detection that complements, not replaces, the rendered suite.
- `exclusive_resources: dunton-static-checks-gate` — held because the repo's shared verification gates are deliberately red mid-plan: `npm run check` is red from Task 1 until Task 4 lands the HTML, and `npm test` is red from Task 2 (test-first) until Tasks 3–4 land the implementation.

**Not claimed, edited at planning time instead (already applied by the planner, per plan-review):** this plan file; `docs/sitemap/extension/05-working-set-restore.md` (gained its `## Claude Design prompt` section — a planning-time artifact per `.agents/skills/writing-plans/SKILL.md`, never an execute-time task); `issues/06-working-set-selective-restore.md` (front-matter `write_paths` reconciled with this plan's real scope). `open-questions.md` is **not** written by anyone in this plan — it is a canonical state file owned by the `/work` orchestrator via `harness-state-io`; the orchestrator records the Q4 resolution below.

---

## Credentials in legacy URLs — an application of a recorded decision, not a new one

**The hazard (plan-review 2026-08-21, blocking):** Resources captured before issue 03's URL policy can carry `https://user:pass@host/` in `locator.url` — live data, not hypothetical. Chromium silently retries stored HTTP-Basic credentials on navigation, and restore opens tabs with `active: false`, hiding it. Opening such a URL verbatim replays a credential with no visibility.

**The recorded decision that already covers it:** `decisions.md`, 2026-08-21 — *"Credentials in a captured URL: strip, do not reject."* The founder chose keeping the person's work over the strictest secrets posture: strip the userinfo, keep the capture. This plan applies **that same decision at restore**: strip the userinfo, open the sanitized URL, keep the tab. No new decision is made here; no founder escalation is needed. Pointer: `apps/dunton/docs/features/project-continuity-loop/decisions.md` § 2026-08-21.

**The mechanism — one shared policy, zero new policy code:** `packages/protocol/src/runtime-protocol.js:59` already exports `evaluateCaptureUrl`, which strips userinfo and fragment and returns the sanitized URL (`{ ok: true, url }`) or a stable rejection (`{ ok: false, reason, message }`). The extension already consumes this module through its byte-equal vendored copy (`apps/extension/vendor/runtime-protocol.js`; the service worker imports it at `service-worker.js:1–9`, and `sidepanel.html:150` loads the panel as `type="module"`, so the panel can import it identically — verified). The panel therefore:

1. maps every returned row through `evaluateCaptureUrl(resource.url)`;
2. rows that pass render **and open** `evaluated.url` — the checklist displays the exact string that will be opened, so what the person confirms equals what happens (the credentialed legacy row shows and opens `https://host/path`);
3. rows that fail (non-http locators from hand-edited portable folders, token-query or otherwise policy-blocked URLs) are withheld from the checklist — they are never opened, and the Resources themselves are untouched (restore writes nothing). Inventing a strip-userinfo-only helper in the extension would be a second, divergent URL policy — exactly what §5's "one deterministic URL policy" forbids — so the whole shared evaluator is reused as-is.

Issue AC 4 ("opens `locator.url`, never a canonical URL — existing behavior preserved") is intact in its actual meaning: restore still opens the navigable URL, never `canonical_url`; the userinfo strip is the single URL mutation the founder decision already licensed. `packages/protocol` is **not touched** — so `npm run sync:extension` does not run, and `check.mjs:37`'s vendored byte-equality assert stays green throughout. The worker's own `isHttpUrl` + `.slice(0, 30)` in `openResources` (`service-worker.js:146–156`) stay as untouched defense-in-depth; after this change the panel only ever hands it already-sanitized URLs.

**Withholding is always visible — three distinct states, none conflatable (re-gate 2026-08-21, blocking):**

- **Empty Working Set** — no picker; its own notice (S2).
- **All rows withheld** — no picker; a *different* notice naming the blocked state (S3).
- **Some rows withheld** — the picker opens with the surviving rows **and** a `warning` notice counting the withheld rows: `"N of this Working Set's saved pages can't be reopened — their saved URLs are blocked by Dunton's URL policy. The Resources themselves are unchanged."` A shorter list is therefore always explained — the person never confirms what merely looks like everything. S4 asserts the notice **content and kind**, not just the row count, so deleting the signal fails the suite. The `warning` kind is the panel's existing treatment (`setNotice(…, "warning")` already used at sidepanel.js:152/211; `.notice.warning` at sidepanel.css:89) — nothing new is invented and `sidepanel.css` is untouched.

**Withholding versus the ≤30 cap — different truths, never conflated:** the store slices to 30 *before* the panel sees anything (`portable-project-store.js:357`), so policy filtering happens **after** the cap, and withheld rows are never backfilled — the checklist is exactly (returned set) minus (withheld rows). The cap produces no warning because it is a contract property of the Working Set itself (§5 caps table: a restore read *is* at most 30 rows; nothing returned was withheld). The warning fires only for policy-withheld rows and states their exact count against the returned set — the only count the panel truthfully has. So every missing row is attributable: "fewer than the Project holds" is the documented 30-row Working Set contract; "fewer than the returned set" only ever happens with an explicit counted warning.

---

## Q4 — resolved by architecture citation (no founder escalation needed)

**Question** (open-questions.md): should restore reuse existing tabs when the same URL is already open? Its recorded cost: reuse makes "restore opens *only* the selected Working Set" hard to assert.

**Resolution: no tab reuse — restore always creates new background tabs.** The architecture settles it; no guess is involved:

1. **§4 pins the mechanism verbatim** (architecture.md:139–144): the panel "presents the returned set as a preselected checklist and **opens** only the subset the person confirms, **as background tabs**, on explicit action". A reused tab is not opened; reuse cannot satisfy the contract's verb. US-12's acceptance repeats it: "opens **exactly** the confirmed subset, as background tabs" (PRD.md:235–237), as does the issue's AC.
2. **§4's structural posture forbids the mechanism reuse needs** (architecture.md:133–137): reuse requires reading every open tab's URL (`chrome.tabs.query`), which consumes the `tabs` permission. `tabs` is an **existing optional permission** (`manifest.json` `optional_permissions`) that the capture chooser already requests and immediately releases (`showTabPicker` at sidepanel.js:166, `closeTabPicker` at :183) — it is not a new permission. What reuse would change is *where it is consumed*: it would extend tab-state reading to the restore flow, which today completes with no permission request at all, against §4's structural posture that tab state is read only inside the explicitly-consented capture chooser.
3. **§4 fixes the ownership frame**: "a tab is transient View state owned by Chrome". Dunton does not manage tabs it did not open — so if a confirmed page is already open elsewhere, the restore creates a second tab and that duplicate is *accepted*, not deduplicated or focused.
4. The sitemap page concurs: "Restoration **creates new browser tabs** from durable Resource records; it does not resurrect old tab processes" (docs/sitemap/extension/05-working-set-restore.md § Purpose).

**What "only" therefore means — and what issue 07 can assert:** *the restore action itself opened exactly the confirmed subset and nothing else.* Assertable manually as: (tab count before) + (confirmed count) = (tab count after), and every newly-opened tab's URL is in the confirmed set. It is **not** a claim that the window contains no other tabs — the person's own tabs were always there, and the panel cannot read them.

**Recording:** the `/work` orchestrator records this resolution in `open-questions.md` (canonical state file, `harness-state-io` owned — no implementer task writes it). Issue 07's QA script should phrase its selective-restore assertion as above.

---

## Locked restore semantics (each backed by a section)

| Semantic | Backing |
| --- | --- |
| Fetch is a pure read; request unchanged; restore writes nothing | §4 (arch:141–144), issue AC 3 |
| Checklist shows the returned set (≤30) after policy filtering, all preselected | §4, US-12, issue AC 1 |
| Every row's displayed URL is the sanitized URL that will open (`evaluateCaptureUrl(url).url`); a credentialed legacy URL opens stripped, never verbatim | founder decision `decisions.md` 2026-08-21 applied at restore (plan-review order); §5 one-policy rule |
| Rows failing the shared policy are withheld from the checklist and never opened; the Resources are untouched | §5 (single URL policy); sitemap § Required states ("blocked/unsupported URL → preserved Resource with reason") |
| Empty Working Set and all-rows-withheld are distinct notices — the two states must not look identical | plan-review medium finding; sitemap "name the state precisely" |
| Partial withholding is surfaced: the picker opens with surviving rows plus a `warning` notice counting the withheld rows — a truncated restore never looks complete | re-gate 2026-08-21 (blocking); sitemap § Required states "Partial / failed" (05-working-set-restore.md:42–44) |
| Confirm opens exactly the confirmed subset, as background tabs (`active: false`), via the unchanged `browser.open_resources` | §4, US-12; worker `openResources` (service-worker.js:146–156) untouched |
| Confirm with none selected opens nothing — completes as a no-op, not an error (deselecting everything is a legitimate explicit choice) | issue AC 2 ("confirming with none selected opens nothing") |
| Opens the (sanitized) `locator.url`, never a canonical URL | issue AC 4; store `resourceSummary` maps `url: resource.locator.url` (portable-project-store.js:922–930) — preserved by not touching store or worker |
| No tab reuse; duplicates of already-open pages accepted | Q4 resolution above (§4) |
| Confirming after this window's Project changed fails loud and opens nothing (`projectId` guard) | fail-loud rule; tested end-to-end (S8) |
| Cap: ≤30 rows (store slices at 30, portable-project-store.js:357; worker re-slices at 30) — checklist scrolls via the existing `.tab-list` max-height | §5 caps table |

## Existing state this feature meets

- **Pre-URL-policy Resources** (captured before wave 3): may carry today-blocked URLs, including credentialed `https://user:pass@host/` rows written before userinfo stripping. Credentialed rows render **and open sanitized** (the recorded strip-don't-reject decision applied at restore); rows the shared policy rejects outright are withheld — with the all-blocked notice when nothing survives, and a counted `warning` notice alongside the open picker when some rows survive. Never opened verbatim, never silently missing.
- **Legacy duplicate rows** (pre-wave-3 heal-on-write): the store's `restoreWorkingSet` read does **not** dedupe, so the same page can appear twice in the checklist — and two rows that differed only by userinfo will render with identical sanitized URLs. Render what the store returned (the View does not mask data issues; healing is wave 3's write-path mechanism and happens on the next re-capture, not here). The person can untick one.
- **Non-`web_page` / non-http rows**: the store filters `kind === "web_page"` (portable-project-store.js:351), but a hand-edited portable folder can hold a `javascript:` or `file:` locator. `evaluateCaptureUrl` rejects them (`url_scheme`), so they are withheld — one policy covers this and the credential case; the previous plan's bespoke `isRestorableUrl` helper is not built.
- **Large resources file**: the restore read loads the whole NDJSON (pre-existing, pure read) and returns ≤30. No change; the wave-2 `projectSize` advisory is the growth signal, untouched.
- **Project deleted after the checklist opened**: confirm touches only `browser.open_resources` (no Runtime read), so it opens the snapshot the person is looking at — acceptable for a pure View action; tabs are transient. Deletion *before* opening the checklist fails the fetch and shows the Runtime's error (S7).
- **Wave-4 `[hidden]` fix**: the new section is toggled purely via the `hidden` attribute and depends on `sidepanel.css:40` (`[hidden] { display: none !important; }` — verified present). Do not re-add per-element display rules; do not re-fix.

## One owner for the project-mismatch hazard (design note)

The confirm-time `projectId` guard in `openSelectedResources` is the **single** owner of the "Project changed while the checklist was open" hazard, and it is end-to-end testable (S8): open the picker under Project A, bind the window to Project B via the panel's own select + bind button, confirm — the guard closes the picker, opens nothing, and says why. `loadBoundProject` does **not** additionally auto-close the picker on a project *change*: a second, silent mechanism would (a) destroy the person's selection without telling them, and (b) make the guard unreachable dead code that no test could ever fail — wave 4's lesson is that unreachable "safety" code reads as tested when it is not. Hygiene closes remain on the torn-down paths only: `refresh()` failure, `refreshWindowBinding()` failure, and the unbound branch of `loadBoundProject` — states where the panel itself resets to "no project".

## File structure

- `sidepanel.html` — new `#restore-picker` section (static), mirroring `#tab-picker`.
- `sidepanel.js` — vendored-module import; `state.restore` snapshot; `showRestorePicker` / `renderRestoreChoices` / `openSelectedResources` / `closeRestorePicker`; hygiene closes in `refresh`/`refreshWindowBinding` error paths and `loadBoundProject`'s unbound branch.
- `sidepanel.css` — **not modified, not claimed** (reuses `.card`, `.section-heading`, `.eyebrow`, `.icon-button`, `.hint`, `.tab-list`, `.tab-choice`, `.tab-title`, `.tab-url`, `.primary-action`, and `.notice.warning` — all verified present on disk). A defect discovered at execution is a claim widening to report to the orchestrator, never a silent edit.
- `apps/extension/test/sidepanel-restore.test.mjs` — committed rendered suite (8 scenarios), run by `npm test`.
- `package.json` — `test` script gains the new file.
- `scripts/check.mjs` — id-coverage invariant + restore wiring pins.

---

### Task 1: check.mjs invariants (written first — the static red)

**Files:**
- Modify: `apps/dunton/scripts/check.mjs` (insert after the vendor byte-equality assert, line 37)

- [ ] **Step 1: Add the invariants**

```js
// Build-free UI invariants (project-continuity-loop US-12): drift between
// sidepanel.js and sidepanel.html — and silent deletion of the restore
// wiring — must fail here cheaply, before the rendered suite runs.
const sidepanelJs = await readFile(path.join(extensionRoot, "sidepanel.js"), "utf8");
const sidepanelHtml = await readFile(path.join(extensionRoot, "sidepanel.html"), "utf8");
const referencedIds = new Set([...sidepanelJs.matchAll(/element\("([^"]+)"\)/g)].map((match) => match[1]));
assert.ok(referencedIds.size > 0, "sidepanel.js must reference its DOM through element(\"…\") ids.");
for (const id of referencedIds) {
  assert.ok(sidepanelHtml.includes(`id="${id}"`), `sidepanel.js references #${id} but sidepanel.html does not define it.`);
}
for (const wiring of [
  'element("restore-button").addEventListener("click"',
  'element("close-restore-button").addEventListener("click"',
  'element("restore-selected-button").addEventListener("click"'
]) {
  assert.ok(sidepanelJs.includes(wiring), `sidepanel.js must keep the Working Set restore wiring: ${wiring} (project-continuity-loop US-12).`);
}
```

- [ ] **Step 2: Run — expect RED (proves the pins can fail)**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && npm run check`
Expected: `AssertionError` — `sidepanel.js must keep the Working Set restore wiring: element("close-restore-button").addEventListener("click" (project-continuity-loop US-12).` (the `restore-button` pin already passes against the current listener at sidepanel.js:32; the id-coverage loop is green against the current ids). If instead the **id-coverage** loop fails here, an existing id genuinely drifted — fix that HTML id, do not weaken the invariant.

### Task 2: the committed rendered suite (test-first — the behavioral red)

**Files:**
- Create: `apps/dunton/apps/extension/test/sidepanel-restore.test.mjs`
- Modify: `apps/dunton/package.json` (the `test` script)

Plan-review order (2026-08-21): the S1–S8 harness is a **permanent committed test**, because `check.mjs` is static text checks and nothing else in the repository could ever re-run these error paths. It is wired into `npm test`, the standard gate. Playwright resolves from the monorepo root's hoisted `node_modules` via normal walk-up resolution — **verified on this machine**: a probe `node --test` file inside `apps/dunton/apps/extension/` imported `playwright` and launched headless Chromium green before this plan was written. If Playwright is genuinely absent in some future environment the suite fails loud with a resolution error; it never skips silently.

This supersedes PRD § Testing Decisions' "**Extension**: no unit harness exists" bullet for the restore surface — by gate order, not by this plan's preference. The orchestrator should note the supersession when it records this wave (PRD.md is not in this plan's write scope); issue 07 still owns the whole-loop *manual* QA record.

- [ ] **Step 1: Write the test file** — complete content:

```js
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
            case "projects.restore_working_set": return restore;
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
```

- [ ] **Step 2: Wire it into `npm test`.** In `apps/dunton/package.json`, append the file to the `test` script's file list. The full new value:

```json
"test": "node --test scripts/test/feature-contract.test.mjs scripts/test/validate-dpps.test.mjs packages/protocol/test/runtime-protocol.test.mjs packages/project-store/test/portable-project-store.test.mjs packages/runtime-core/test/runtime-service.test.mjs packages/workshop-core/test/workshop-blueprint.test.mjs packages/installer/test/extension-identity.test.mjs packages/installer/test/native-host-installer.test.mjs apps/extension/test/sidepanel-restore.test.mjs",
```

- [ ] **Step 3: Run — expect RED (the test fails against today's open-everything behavior)**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && npm test`
Expected: every existing suite green; `sidepanel-restore.test.mjs` FAILS — S1 fails first at `picker should open` (`#restore-picker` does not exist; the current `restoreWorkingSet()` opens everything immediately). This is the behavioral red that Tasks 3–4 turn green.

### Task 3: sidepanel.js — sanitizer import, selection state, handlers, hygiene

**Files:**
- Modify: `apps/dunton/apps/extension/sidepanel.js`

- [ ] **Step 1: Import + state + element handle.** At the very top of the file (line 1, before `const state`), add:

```js
import { evaluateCaptureUrl } from "./vendor/runtime-protocol.js";
```

(`sidepanel.html:150` loads this file with `type="module"`; the service worker already imports the same vendored module — this adds no build step and no new file.) In the `state` literal (currently lines 1–13), after `tabs: [],` add:

```js
  restore: {
    projectId: null,
    resources: []
  },
```

After `const tabPicker = element("tab-picker");` (currently line 20) add:

```js
const restorePicker = element("restore-picker");
```

- [ ] **Step 2: Wiring.** Replace the current line 32:

```js
element("restore-button").addEventListener("click", () => restoreWorkingSet());
```

with:

```js
element("restore-button").addEventListener("click", () => showRestorePicker());
element("close-restore-button").addEventListener("click", () => closeRestorePicker());
element("restore-selected-button").addEventListener("click", () => openSelectedResources());
```

- [ ] **Step 3: Replace `restoreWorkingSet()` (currently lines 223–239) entirely with:**

```js
async function showRestorePicker() {
  if (!requireRuntime() || !requireProject()) return;
  clearNotice();
  setBusy(true);
  try {
    const { resources } = await runtime("projects.restore_working_set", { projectId: state.project.projectId });
    // One shared URL policy (§5): rows pass through the same vendored
    // sanitizer capture uses. A row that passes renders AND opens the
    // sanitized URL — userinfo stripped per the recorded founder decision
    // (decisions.md 2026-08-21, applied at restore) — so the checklist
    // always displays exactly what confirming will open. A row that fails
    // is withheld, never opened; the Resource itself is untouched — and
    // withholding is never silent: when some rows survive, a warning
    // notice counts the withheld so a shorter list is always explained
    // (re-gate 2026-08-21).
    const restorable = resources
      .map((entry) => {
        if (typeof entry?.url !== "string") return null;
        const evaluated = evaluateCaptureUrl(entry.url);
        return evaluated.ok ? { ...entry, url: evaluated.url } : null;
      })
      .filter(Boolean);
    const withheld = resources.length - restorable.length;
    if (!resources.length) {
      closeRestorePicker();
      setNotice("There are no saved web resources in this Working Set yet.", "error");
      return;
    }
    if (!restorable.length) {
      closeRestorePicker();
      setNotice("None of this Working Set's saved pages can be reopened — their saved URLs are blocked by Dunton's URL policy. The Resources themselves are unchanged.", "error");
      return;
    }
    state.restore = { projectId: state.project.projectId, resources: restorable };
    renderRestoreChoices();
    restorePicker.hidden = false;
    if (withheld > 0) {
      setNotice(`${withheld} of this Working Set's saved pages can't be reopened — their saved URLs are blocked by Dunton's URL policy. The Resources themselves are unchanged.`, "warning");
    }
  } catch (error) {
    closeRestorePicker();
    setNotice(error.message, "error");
  } finally {
    setBusy(false);
  }
}

function renderRestoreChoices() {
  const list = element("restore-list");
  list.replaceChildren();
  state.restore.resources.forEach((entry, index) => {
    const label = document.createElement("label");
    label.className = "tab-choice";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.name = "restore-resource";
    checkbox.value = String(index);
    checkbox.checked = true;
    const text = document.createElement("span");
    const title = document.createElement("span");
    title.className = "tab-title";
    title.textContent = entry.title || entry.url;
    const url = document.createElement("span");
    url.className = "tab-url";
    url.textContent = entry.url;
    text.append(title, url);
    label.append(checkbox, text);
    list.append(label);
  });
}

function closeRestorePicker() {
  restorePicker.hidden = true;
  state.restore = { projectId: null, resources: [] };
  element("restore-list").replaceChildren();
}

async function openSelectedResources() {
  if (!requireRuntime() || !requireProject()) return;
  if (state.project.projectId !== state.restore.projectId) {
    closeRestorePicker();
    setNotice("This window's Project changed. Press Restore Working Set again.", "error");
    return;
  }
  const selected = [...document.querySelectorAll("input[name='restore-resource']:checked")]
    .map((input) => state.restore.resources[Number(input.value)])
    .filter(Boolean);
  if (!selected.length) {
    closeRestorePicker();
    setNotice("Opened no pages — none were selected.", "success");
    return;
  }
  setBusy(true);
  try {
    const result = await request("browser.open_resources", { resources: selected });
    closeRestorePicker();
    setNotice(`Opened ${result.opened} saved page${result.opened === 1 ? "" : "s"} in background tabs.`, "success");
  } catch (error) {
    setNotice(error.message, "error");
  } finally {
    setBusy(false);
  }
}
```

Notes the implementer must not "improve" away: the checklist renders each surviving row (legacy duplicates included — the View does not mask store data); on an **open** failure the picker stays open so the person can retry, while a failed **fetch** closes it (nothing stale to act on); the `projectId` guard is the single owner of the project-change hazard (see design note) — do not add a second close in `loadBoundProject`'s bound path; the partial-withholding warning is set **after** the picker opens (it describes the state the person is deciding in), uses the existing `"warning"` kind (`.notice.warning`, sidepanel.css:89), and its count must come from the returned set, not from any other total.

- [ ] **Step 4: Hygiene closes (torn-down states only).** (a) In `refresh()`'s catch, after `element("workshop-card").hidden = true;` (currently line 65) add `closeRestorePicker();`. (b) Same addition in `refreshWindowBinding()`'s catch, after `element("workshop-card").hidden = true;` (currently line 89). (c) In `loadBoundProject`, in the `if (!projectId)` branch, add `closeRestorePicker();` immediately before its `return;` (currently line 362). Do **not** add a project-mismatch close in the bound path — the confirm guard owns that case, and S8 fails if a silent close makes the guard unreachable. Note: `closeRestorePicker` is referenced by `refresh()` before its declaration — fine, function declarations hoist; `restorePicker` is initialized before the top-level `await refresh()` runs.

- [ ] **Step 5: Run — expect RED from the id-coverage invariant (the wiring pins now pass)**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && npm run check`
Expected: `AssertionError` — `sidepanel.js references #restore-picker but sidepanel.html does not define it.`

### Task 4: sidepanel.html — the checklist section (turns everything green)

**Files:**
- Modify: `apps/dunton/apps/extension/sidepanel.html`

- [ ] **Step 1: Insert after the `#tab-picker` section's closing `</section>` (line 146), before the `#notice` paragraph:**

```html
      <section id="restore-picker" class="card" hidden aria-labelledby="restore-picker-heading">
        <div class="section-heading">
          <div>
            <p class="eyebrow">RE-ENTRY</p>
            <h2 id="restore-picker-heading">Restore Working Set</h2>
          </div>
          <button id="close-restore-button" class="icon-button" type="button" aria-label="Close Working Set restore">×</button>
        </div>
        <p class="hint">Everything is preselected. Untick what you don't need — Dunton opens only what you confirm, as background tabs.</p>
        <div id="restore-list" class="tab-list"></div>
        <button id="restore-selected-button" class="primary-action" type="button">Open selected pages</button>
      </section>
```

- [ ] **Step 2: Run — expect GREEN**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && npm run check && npm test`
Expected: `Dunton MVP static checks passed.`; every existing suite green; `sidepanel-restore.test.mjs` green — all eight scenarios pass.

**UI policy note (founder policy 2026-08-10):** this task pins behavior only — content, states, interactions, gating per `docs/sitemap/extension/05-working-set-restore.md` (whose `## Claude Design prompt` section was authored at planning time). Layout/visuals belong to the founder's Claude Design export; a later design pass restyles this functional build. The sitemap page's fuller design (progress, Stop, target-window choice, per-Resource outcomes, retry) is **not** in this issue — US-12's acceptance and architecture §4's delta define the MVP: selection only.

### Task 5: Full verification + handoff

- [ ] **Step 1:** `cd /Users/afurculita/Developer/workspace/apps/dunton && npm run check && npm test` — expect `Dunton MVP static checks passed.` and all suites green, including the eight restore scenarios. `sidepanel.css` is not claimed: if a scenario exposes a genuine stylesheet defect, stop and report a claim widening to the orchestrator — do not edit outside claims.
- [ ] **Step 2:** `git -C /Users/afurculita/Developer/workspace diff --name-only` — expect exactly this plan's `write_paths` plus the planning-time artifacts that were edited at L3.plan and travel with the planning record: this plan file, `docs/sitemap/extension/05-working-set-restore.md`, and `issues/06-working-set-selective-restore.md`. Any store/protocol/worker/newtab path in the list is a plan violation — stop and report. `npm run sync:extension` does **not** run: `packages/protocol` is untouched, and check.mjs's byte-equality assert (scripts/check.mjs:37) proves the vendored copy is still in sync.
- [ ] **Step 3: Hand off** — report exact touched paths; the Task 1 and Task 2 red outputs and Task 4 green output; that `dunton-static-checks-gate` is released green; and remind the orchestrator to (a) record the Q4 resolution in `open-questions.md` and (b) note that the committed rendered suite supersedes PRD § Testing Decisions' "no unit harness" bullet for the restore surface. Do not stage or commit; L3.commit owns the shared Git index. Do not write `STATE.md`, `worklog.md`, `decisions.md`, or `open-questions.md`.

---

## Proof that nothing regresses

| Invariant (waves 1–4) | Why untouched | Evidence |
| --- | --- | --- |
| §6 six-step commit order; all-or-nothing step-1 `CaptureRejectedError`; fsync ordering; `PostCommitDurabilityError` | `packages/project-store` not in write_paths; restore is the store's existing pure read | `npm test` store suite green; Task 5 diff check |
| URL-policy single source (`packages/protocol`, vendored copy byte-equal) | protocol not in write_paths; the panel now **consumes** the vendored module read-only — the same §5 vendoring mechanism the worker already uses (`service-worker.js:1–9`); nothing is forked or duplicated | check.mjs:37 byte-equality green throughout; protocol suite green |
| `safeTabLabel` non-echoing labels | service-worker.js untouched (issue forbids it) | Task 5 diff check |
| Identity/dedupe/heal-on-write/`resource.merged` | store untouched; restore-time sanitization rewrites nothing durable (restore writes nothing, AC 3); checklist renders duplicates rather than masking them | store suite green; S1/S4 |
| `projectSize` advisory (warns, never rejects) | panel's `projectSizeNote`/`captureOutcomeSummary` (sidepanel.js:546–562) untouched | Task 5 diff review |
| `views.reset_bindings` / fresh-session-starts-unbound | worker's `onStartup` listener untouched; restore happens after explicit re-binding, exactly the flow §3 produces | Task 5 diff check |
| `[hidden]` CSS fix | new section toggles purely via the `hidden` attribute; `sidepanel.css` is not modified at all (not in write_paths) | S1/S2 toggle the section both ways |
| Restore cap 30 / chooser cap 10 | store slice (portable-project-store.js:357) and worker slice untouched; chooser cap is capture-only | store suite green; diff check |
| Capture tab chooser UI + its `tabs` permission request/release cycle | shared `.tab-*` classes unmodified; `#tab-picker`, `showTabPicker`, `closeTabPicker` untouched; restore performs no permission request | S1–S8 leave `#tab-picker` hidden; diff review |
| Manifest permission posture | `manifest.json` not in write_paths; `evaluateCaptureUrl` is pure string work | check.mjs manifest asserts green |

## Non-goals

- **Whole-loop manual QA** — issue 07 owns the recorded restart → re-enter → selective-restore evidence in `qa/`. The committed suite covers the panel's rendered behavior against a stubbed `chrome.*`; it does not exercise a real Runtime or real tab creation.
- The sitemap page's fuller restore design (progress, Stop, target-window choice, per-Resource outcome receipt, retry-failed) — not in US-12's acceptance or §4's delta. Per-row "withheld because blocked" receipts belong there too; the MVP names the aggregate state precisely.
- Tab reuse, focusing existing tabs, or deduplicating against open tabs (Q4 resolution).
- Re-writing stored Resources at restore (restore writes nothing; sanitization is presentation-time only; durable healing stays wave 3's write-path mechanism).
- Dedupe-on-display of legacy duplicate rows.
- Service-worker/newtab/protocol/store changes, new permissions, or extension storage.

## Self-review notes

Spec coverage: issue AC 1 → Tasks 3–4 + S1 (preselected ≤30 checklist); AC 2 → S1/S5 (exact subset, background tabs, none-selected no-op); AC 3 → design (request unchanged, no Runtime/protocol/storage change; Task 5 diff proves it); AC 4 → locked-semantics table (opens sanitized `locator.url`, never canonical; store/worker untouched); AC 5 → Tasks 1/2/4/5 (`npm run check` + `npm test` green, with the new suite inside `npm test`). Gate findings: credentials → § Credentials + S1; state-file ownership → no open-questions task, orchestrator noted; CD prompt → authored at planning time in the sitemap page; harness permanence → Task 2 committed + wired; guard / all-filtered / partial-withholding coverage → S8 + S3 + S4 (S4 asserts the warning's content and kind, not just a shorter list; S1 pins that no warning fires when nothing is withheld); `tabs`-permission wording → Q4 item 2; issue write_paths → reconciled at planning time; `sidepanel.css` resolved out of write_paths (re-gate: a conditional claim is neither in nor out). Names used consistently: `showRestorePicker`, `renderRestoreChoices`, `openSelectedResources`, `closeRestorePicker`, `state.restore`, `evaluateCaptureUrl`, ids `restore-picker`/`restore-picker-heading`/`restore-list`/`restore-selected-button`/`close-restore-button`. S1's notice ("Opened 2 saved pages…") matches the stub's `opened: resources.length` default and the panel's message template. Machine-verified premises: Playwright resolves and launches from a `node --test` file inside `apps/dunton/apps/extension/` (probe run green, 2026-08-21); `sidepanel.html:150` is `type="module"`; vendored `evaluateCaptureUrl` export at `vendor/runtime-protocol.js:59`; `optional_permissions: ["tabs"]` in `manifest.json`; `[hidden]` rule at `sidepanel.css:40`; store slice at `portable-project-store.js:357` and `resourceSummary` URL mapping at `:922–930`; body font is IBM Plex Sans (`sidepanel.css:47`); `.notice.warning` at `sidepanel.css:89` with `--warning` tokens at `:11`/`:29`, and the `"warning"` notice kind already in use at `sidepanel.js:152/211`.
