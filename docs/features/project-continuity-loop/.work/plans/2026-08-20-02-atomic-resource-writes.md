---
issue: 02-atomic-resource-writes
write_paths:
  - apps/dunton/packages/project-store/src/portable-project-store.js
  - apps/dunton/packages/project-store/test/portable-project-store.test.mjs
exclusive_resources:
  - dunton-static-checks-gate
---

# Atomic resources-file replace and the §6 commit order — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development (recommended) or executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `captureResources` follows architecture §6's six-step commit order — validate before any I/O, atomic whole-file replace of the resources NDJSON (dropping `appendFile`), then manifest and events as derived/advisory layers — so a rejected or failed capture writes nothing (US-08).

**Architecture:** The resources file becomes the single canonical mutation, replaced via the store's existing write-temp-then-rename helper `writeNdjsonAtomic` (already present at `portable-project-store.js:453`), which — per resolved Q7 — gains `fsync` of the temp fd before the `rename` and of the containing directory after it, in lockstep with its sibling `writeJsonAtomic` (Tasks 4–5). Two small instance-method seams (`writeResourcesSnapshot`, `writeManifest`) route the step-4 and step-5 writes so crash-injection tests can subvert them without test-only hooks. Steps 5–6 run best-effort after the rename commits: per the AC, an error surfaced to the extension must always mean step 4 did not complete, so a post-commit manifest/event failure returns success (stale manifest / missing events are an audit gap, never corruption — §6).

**Tech Stack:** Plain Node (`node:fs/promises`, `node:crypto`), `node:test` + `node:assert/strict`. No new dependencies. Zero protocol/schema change.

---

## Claim summary

Exactly two files change, both under the project-store package:

- `apps/dunton/packages/project-store/src/portable-project-store.js` — restructure `captureResources`, add `CaptureRejectedError`, validation helpers, and the two write seams; upgrade both shared atomic-write helpers with Q7's `fsync`.
- `apps/dunton/packages/project-store/test/portable-project-store.test.mjs` — add US-08 rejection + crash-injection tests, the two Q7 fsync durability tests, and shared snapshot helpers.

Q7's resolution ([decisions.md](../../decisions.md), 2026-08-20) widens the *behavioral* claim, not the file claim: the `fsync` upgrade to both shared helpers lands inside the same two files. Verified caller inventory (every call site lives in `portable-project-store.js`): `writeJsonAtomic` ← `createProject` (line 62, initial manifest), `bindWindow` (115, device state), `captureResources` (131, manifest — becomes the `writeManifest` seam), `saveWorkshopDraft` (190), `installWorkshopModule` (259), `setWorkshopModuleState` (285), `createWorkshopTask` (328), `setWorkshopTaskStatus` (354); `writeNdjsonAtomic` ← `setWorkshopTaskStatus` (352, tasks NDJSON) plus the new step-4 `writeResourcesSnapshot` seam. Downstream consumers reach the helpers only through these store methods — `packages/runtime-core/src/runtime-service.js` (dispatch), `packages/runtime-core/test/runtime-service.test.mjs` (real store on `mkdtemp`), `apps/runtime/bin/dunton-runtime-host.mjs` (host wiring) — and none needs an edit: they observe added write latency only, and no existing assertion inspects write timing. `write_paths` therefore stays exactly the two claimed files.

Nothing under `apps/dunton/apps/extension/` is touched (issue 01 owns `manifest.json` in this wave). Exclusive resource: `dunton-static-checks-gate`, shared with issue 01 — every task here holds `npm test` deliberately red between its red and green steps, so under the disjoint-claims rule the shared resource serializes wave 1 as 01 → 02; this plan starts only after issue 01 has finished and released the gate green. Tests use `mkdtemp` sandboxes; no runtime selftest, no e2e fixture.

## Grill-with-docs check (Step 0.5)

Detection ran against `/AGENTS.md`, `apps/dunton/AGENTS.md`, the feature `README.md`, `decisions.md`, and `docs/decisions/`. No glossary entries conflict; `decisions.md` records process decisions only. Every domain term in this plan (commit order, canonical mutation, derived/advisory layer, post-state, audit gap, no-partial-write) is used verbatim from the normative architecture §6 / issue record. No new vocabulary, no decision conflicts → full grilling skipped per the skill's skip rule.

## Design decisions this plan locks in

1. **Step 1 is structural validation only.** Per-source checks: plain object, non-blank `title`, non-blank `url`, `state` ∈ {`working`, `reference`}, `excerpt` (when present) is a string. The whole request rejects with per-source reasons (`capture_rejected`) — all-or-nothing, before any I/O. **No URL policy** (scheme/host/path/token checks) — that is issue 03, which plugs into this same stage. The `excerpt` type check exists because step 3 hashes the excerpt; a non-string must be rejected in step 1, not thrown mid-compute.
2. **Steps 5–6 are best-effort after the rename.** One `try/catch` wraps manifest write + event appends; a failure there is swallowed (with an explanatory comment) and the call still returns the captured summaries. Forced by the AC "any error surfaced to the extension implies step 4 did not complete": once the canonical mutation committed, reporting failure would be false and would induce a duplicating retry (dedupe lands only in issue 04). §6 names these layers derived/advisory: stale manifest is repaired by the next successful write; missing events are an audit gap.
3. **Reuse `writeNdjsonAtomic` (line 453) for step 4.** The issue's "NDJSON equivalent of the same pattern" already exists (prior art: `setWorkshopTaskStatus` line 352). Per resolved Q7 ([decisions.md](../../decisions.md), 2026-08-20) both `writeNdjsonAtomic` **and** `writeJsonAtomic` gain `fsync` — temp fd before the `rename`, containing directory after — in one change, so the two interchangeable-looking siblings never diverge in durability guarantees (Tasks 4–5). Beyond that, no new atomic-write code.
4. **Injection seams are ordinary instance methods**, not test hooks: `writeResourcesSnapshot(projectId, records)` (step 4) and `writeManifest(projectId, manifest)` (step 5), alongside the existing `readManifest` (step 2) and `appendEvent` (step 6) seams. Tests override them on an instance and assert seam behavior (request in → durable state + response out), never call sequences. Other `writeJsonAtomic(this.manifestPath(...))` call sites (workshop paths) stay as-is at the call-site level — surgical scope; they inherit Q7's `fsync` through the shared helper with no call-site edits.
5. **A torn resources file fails loud.** If a legacy partial append left an unparseable last line, step 2's read throws and nothing is written — the replace never silently destroys or "repairs" existing state.
6. **Response shape is unchanged** (`{ projectId, captured }`), error surface stays `code` + `message` (runtime `normalizeError` passes any such error through); the structured `rejections` array rides on the error object for future runtime surfacing (issue 03's concern). No `sync:extension`, no `validate:dpps`.

## Recorded risks (flagged, not solved here)

- **Durability — Q7 RESOLVED: `fsync` is in scope (was: open deferral).** The founder decided Q7 on 2026-08-20 ([decisions.md](../../decisions.md)): `writeNdjsonAtomic` **and** `writeJsonAtomic` both gain `fsync` — the temp file descriptor before the `rename`, the containing directory after — because temp+rename alone is process-crash atomic but not power-loss durable (the rename can persist before the data blocks, leaving an **empty** canonical `resources.ndjson`, a larger blast radius than the torn-tail append it replaces), and because two interchangeable-looking sibling helpers must not diverge in durability guarantees. Tasks 4–5 implement it. Accepted cost, named in the decision: real write latency on every store write — two `fsync`s per `writeJsonAtomic` call; `captureResources` and `setWorkshopTaskStatus` pay four (data file + manifest). Hot-path check across all eight `writeJsonAtomic` call sites: none sits on a per-navigation or streaming path; the most interaction-frequent writers are `bindWindow` (window↔Project binding, 2 fsyncs) and `setWorkshopTaskStatus` (task-toggle click, 4 fsyncs) — single-digit-ms per discrete user action on local disks, flagged here as the latency-bearing callers. The `project-store` and `runtime-core` suites also pay the fsyncs on real `mkdtemp` dirs — slightly longer wall time, no assertion impact. Platform caveat: opening a directory to `fsync` it is unsupported on Windows; the store targets POSIX Runtime hosts, so `syncDirectory` stays strict and fails loud — a Windows host (none planned) would need a guarded error swallow then, not now.
- **Single-writer assumption.** Steps 2–4 are a read→compute→replace; correctness assumes one Runtime writer per data directory (§6 stated constraint, deferred to `architecture/06-events-sync-and-branching.md`). Under two concurrent hosts, rename atomicity still prevents torn files, but whole-file replace is strictly lossier than append on interleaving: the last rename wins and drops the other writer's capture entirely. §6 accepts this for the loop; no locking is added.
- **Silent advisory-failure swallow.** The store has no logger (plain package, no debug dependency), so a post-commit manifest/event failure is swallowed silently, marked only by a code comment explaining the constraint. If observability is wanted, a later delta threads a logger through.

## File structure

| File | Responsibility of the change |
| --- | --- |
| `apps/dunton/packages/project-store/src/portable-project-store.js` | `CaptureRejectedError` + `captureRequestRejections`/`captureSourceRejections` (step 1); restructured `captureResources` (§6 order); `writeResourcesSnapshot` + `writeManifest` seams; reuse `touchManifest`, `writeNdjsonAtomic`, `readNdjson` — all already in this file. `appendFile` import stays (events line 374, tasks line 326 remain append-only per §6). Q7: `fsync` upgrade inside `writeJsonAtomic` + `writeNdjsonAtomic`, new `syncDirectory` helper — `open` joins the `node:fs/promises` import; `writeFile` stays (`createProject`'s `DUNTON.md` write at line 63 still uses it). |
| `apps/dunton/packages/project-store/test/portable-project-store.test.mjs` | Snapshot/byte-identical helpers, seeded-store fixture, `FileHandle.prototype.sync` spy, nine new `// @story dunton/project-continuity-loop/US-08` seam tests plus two Q7 fsync durability tests (Tasks 4–5). Existing two tests must keep passing unmodified. |

Verification commands (all from `/Users/afurculita/Developer/workspace/apps/dunton`):

- Inner loop per task: `node --test packages/project-store/test/portable-project-store.test.mjs`
- Final gate (harness `static-checks`): `npm run check && npm test`

---

### Task 1: Step-1 validation — all-or-nothing rejection with per-source reasons

**Files:**
- Modify: `apps/dunton/packages/project-store/test/portable-project-store.test.mjs`
- Modify: `apps/dunton/packages/project-store/src/portable-project-store.js`

- [ ] **Step 1: Extend test-file imports and add shared helpers + fixture**

At the top of `test/portable-project-store.test.mjs`, replace the current `node:fs/promises` import line and add `node:crypto`:

```js
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { appendFile, mkdtemp, readFile, readdir, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { PortableProjectStore } from "../src/portable-project-store.js";
import { createLocalTrackerDraft } from "../../workshop-core/src/workshop-blueprint.js";
```

Append these helpers at the bottom of the file (below all tests):

```js
function validSource(overrides = {}) {
  return {
    title: "Architecture source",
    url: "https://example.com/architecture",
    excerpt: "The durable source excerpt.",
    state: "working",
    trust: "untrusted_web_content",
    ...overrides
  };
}

function metadataPaths(store, projectId) {
  const directory = path.join(store.projectsDirectory, projectId, ".dunton");
  return {
    directory,
    resources: path.join(directory, "resources.ndjson"),
    manifest: path.join(directory, "project.json"),
    events: path.join(directory, "events.ndjson")
  };
}

async function fileSnapshot(filePath) {
  try {
    return await readFile(filePath);
  } catch (error) {
    if (error?.code === "ENOENT") return null;
    throw error;
  }
}

async function snapshotAll(paths) {
  return {
    resources: await fileSnapshot(paths.resources),
    manifest: await fileSnapshot(paths.manifest),
    events: await fileSnapshot(paths.events)
  };
}

function assertFileUnchanged(before, after, label) {
  if (before === null) {
    assert.equal(after, null, `${label} should still be absent`);
    return;
  }
  assert.ok(after !== null && before.equals(after), `${label} should be byte-identical`);
}

async function seededStore() {
  const dataDirectory = await mkdtemp(path.join(os.tmpdir(), "dunton-atomic-"));
  const store = new PortableProjectStore({ dataDirectory });
  const project = await store.createProject({
    name: "Continuity loop",
    objective: "Prove the durable write contract.",
    mode: "project"
  });
  await store.captureResources({
    projectId: project.projectId,
    method: "browser.capture.current_page",
    sources: [validSource()]
  });
  return { store, projectId: project.projectId };
}
```

- [ ] **Step 2: Write the failing rejection tests**

Add after the existing first test:

```js
// @story dunton/project-continuity-loop/US-08
test("rejects the whole capture request with per-source reasons and writes nothing", async () => {
  const { store, projectId } = await seededStore();
  const paths = metadataPaths(store, projectId);
  const before = await snapshotAll(paths);

  await assert.rejects(
    () => store.captureResources({
      projectId,
      method: "browser.capture.selected_tabs",
      sources: [
        validSource(),
        validSource({ state: "pinned" }),
        validSource({ url: "   " })
      ]
    }),
    (error) => {
      assert.equal(error.code, "capture_rejected");
      assert.deepEqual(error.rejections, [
        { index: 1, reason: "state_invalid" },
        { index: 2, reason: "url_required" }
      ]);
      return true;
    }
  );

  const after = await snapshotAll(paths);
  assertFileUnchanged(before.resources, after.resources, "resources.ndjson");
  assertFileUnchanged(before.manifest, after.manifest, "project.json");
  assertFileUnchanged(before.events, after.events, "events.ndjson");
});

// @story dunton/project-continuity-loop/US-08
test("an empty capture request is rejected before any I/O", async () => {
  const { store, projectId } = await seededStore();
  const paths = metadataPaths(store, projectId);
  const before = await snapshotAll(paths);

  await assert.rejects(
    () => store.captureResources({ projectId, method: "browser.capture.current_page", sources: [] }),
    (error) => {
      assert.equal(error.code, "capture_rejected");
      assert.deepEqual(error.rejections, [{ index: -1, reason: "sources_empty" }]);
      return true;
    }
  );

  const after = await snapshotAll(paths);
  assertFileUnchanged(before.resources, after.resources, "resources.ndjson");
  assertFileUnchanged(before.manifest, after.manifest, "project.json");
});
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && node --test packages/project-store/test/portable-project-store.test.mjs`
Expected: the two new tests FAIL (current code writes the invalid sources happily — no rejection, files change); the two pre-existing tests PASS.

- [ ] **Step 4: Implement `CaptureRejectedError` and validation**

In `src/portable-project-store.js`, directly below the `ProjectStoreError` class (after line 21), add:

```js
export class CaptureRejectedError extends ProjectStoreError {
  constructor(rejections) {
    super("capture_rejected", "Nothing was captured: the request failed validation and no Project data was changed.");
    this.name = "CaptureRejectedError";
    this.rejections = rejections;
  }
}
```

Among the module-level helper functions (next to `toResourceRecord`), add:

```js
const CAPTURE_STATES = new Set(["working", "reference"]);

/**
 * §6 step 1 — structural validation only. The shared URL policy joins this
 * stage in issue 03; nothing here inspects URL contents.
 */
function captureRequestRejections(sources) {
  if (!Array.isArray(sources) || sources.length === 0) {
    return [{ index: -1, reason: "sources_empty" }];
  }
  const rejections = [];
  sources.forEach((source, index) => {
    for (const reason of captureSourceRejections(source)) {
      rejections.push({ index, reason });
    }
  });
  return rejections;
}

function captureSourceRejections(source) {
  if (!isPlainObject(source)) return ["source_not_object"];
  const reasons = [];
  if (typeof source.title !== "string" || !source.title.trim()) reasons.push("title_required");
  if (typeof source.url !== "string" || !source.url.trim()) reasons.push("url_required");
  if (!CAPTURE_STATES.has(source.state)) reasons.push("state_invalid");
  if (source.excerpt !== undefined && typeof source.excerpt !== "string") reasons.push("excerpt_invalid");
  return reasons;
}
```

Then make `captureResources` reject before any I/O by inserting at the top of the method (line 124), before `readManifest`:

```js
    const rejections = captureRequestRejections(sources);
    if (rejections.length > 0) throw new CaptureRejectedError(rejections);
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && node --test packages/project-store/test/portable-project-store.test.mjs`
Expected: all tests PASS.

### Task 2: §6 steps 2–4 — atomic replace with crash-injection tests (before the rename)

**Files:**
- Modify: `apps/dunton/packages/project-store/test/portable-project-store.test.mjs`
- Modify: `apps/dunton/packages/project-store/src/portable-project-store.js` (the `captureResources` body, lines 124–147, plus two new instance methods)

- [ ] **Step 1: Write the failing crash-injection tests**

```js
// @story dunton/project-continuity-loop/US-08
test("a failure injected before the rename leaves every store file byte-identical", async () => {
  const { store, projectId } = await seededStore();
  const paths = metadataPaths(store, projectId);
  const before = await snapshotAll(paths);

  store.writeResourcesSnapshot = async () => {
    throw new Error("injected crash before the canonical rename");
  };

  await assert.rejects(
    () => store.captureResources({
      projectId,
      method: "browser.capture.current_page",
      sources: [validSource({ title: "Second source", url: "https://example.com/second" })]
    }),
    { message: "injected crash before the canonical rename" }
  );

  const after = await snapshotAll(paths);
  assertFileUnchanged(before.resources, after.resources, "resources.ndjson");
  assertFileUnchanged(before.manifest, after.manifest, "project.json");
  assertFileUnchanged(before.events, after.events, "events.ndjson");
});

// @story dunton/project-continuity-loop/US-08
test("a crash between the temp write and the rename leaves the canonical file untouched", async () => {
  const { store, projectId } = await seededStore();
  const paths = metadataPaths(store, projectId);
  const before = await snapshotAll(paths);

  store.writeResourcesSnapshot = async function (id) {
    await writeFile(`${this.resourcePath(id)}.injected.tmp`, "torn partial write", "utf8");
    throw new Error("injected crash after the temp write, before the rename");
  };

  await assert.rejects(
    () => store.captureResources({
      projectId,
      method: "browser.capture.current_page",
      sources: [validSource({ title: "Second source", url: "https://example.com/second" })]
    }),
    { message: "injected crash after the temp write, before the rename" }
  );

  const after = await snapshotAll(paths);
  assertFileUnchanged(before.resources, after.resources, "resources.ndjson");
  assertFileUnchanged(before.manifest, after.manifest, "project.json");
  assertFileUnchanged(before.events, after.events, "events.ndjson");
});

// @story dunton/project-continuity-loop/US-08
test("capturing into a missing Project writes nothing", async () => {
  const dataDirectory = await mkdtemp(path.join(os.tmpdir(), "dunton-atomic-"));
  const store = new PortableProjectStore({ dataDirectory });
  await store.initialize();

  await assert.rejects(
    () => store.captureResources({
      projectId: randomUUID(),
      method: "browser.capture.current_page",
      sources: [validSource()]
    }),
    { code: "project_not_found" }
  );

  const entries = await readdir(path.join(dataDirectory, "projects"));
  assert.deepEqual(entries, []);
});

// @story dunton/project-continuity-loop/US-08
test("a torn resources file from a legacy partial append fails loud and is never replaced", async () => {
  const { store, projectId } = await seededStore();
  const paths = metadataPaths(store, projectId);
  await appendFile(paths.resources, '{"schema_version":"0.1","resource_id":"torn', "utf8");
  const before = await snapshotAll(paths);

  await assert.rejects(
    () => store.captureResources({
      projectId,
      method: "browser.capture.current_page",
      sources: [validSource({ title: "Second source", url: "https://example.com/second" })]
    }),
    SyntaxError
  );

  const after = await snapshotAll(paths);
  assertFileUnchanged(before.resources, after.resources, "resources.ndjson");
  assertFileUnchanged(before.manifest, after.manifest, "project.json");
});

// @story dunton/project-continuity-loop/US-08
test("sequential captures preserve earlier records, parse line-by-line, and leave no temp files", async () => {
  const { store, projectId } = await seededStore();
  await store.captureResources({
    projectId,
    method: "browser.capture.current_page",
    sources: [validSource({ title: "Second source", url: "https://example.com/second" })]
  });

  const paths = metadataPaths(store, projectId);
  const lines = (await readFile(paths.resources, "utf8")).split("\n").filter(Boolean);
  assert.equal(lines.length, 2);
  const records = lines.map((line) => JSON.parse(line));
  assert.deepEqual(
    records.map((record) => record.locator.url),
    ["https://example.com/architecture", "https://example.com/second"]
  );
  const entries = await readdir(paths.directory);
  assert.deepEqual(entries.filter((name) => name.includes(".tmp")), []);
});
```

- [ ] **Step 2: Run tests to verify the injection tests fail**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && node --test packages/project-store/test/portable-project-store.test.mjs`
Expected: the two injection tests FAIL red for the right reason — `writeResourcesSnapshot` does not exist yet, so the override is never called, the old `appendFile` writes anyway, and the byte-identical assertion fails. The torn-file test FAILS (old code never reads the resources file, so the append "succeeds"). The missing-Project and sequential-captures tests PASS already (existing `readManifest` guard / append behavior) — they are regression locks for the restructure.

- [ ] **Step 3: Restructure `captureResources` steps 2–4 and add the seams**

Replace the body of `captureResources` (currently lines 124–147) with the §6 order — steps 5–6 keep their current failure behavior for now (Task 3 changes that):

```js
  async captureResources({ projectId, method, sources }) {
    // §6 step 1 — validate the full request before any I/O. All-or-nothing:
    // one bad source rejects the whole request with per-source reasons.
    // Structural checks only; the shared URL policy joins this stage in issue 03.
    const rejections = captureRequestRejections(sources);
    if (rejections.length > 0) throw new CaptureRejectedError(rejections);

    // §6 step 2 — the Project must exist; read the current resources file.
    const manifest = await this.readManifest(projectId);
    const existing = await readNdjson(this.resourcePath(projectId));

    // §6 step 3 — compute the complete post-state in memory.
    const now = this.now();
    const records = sources.map((source) => toResourceRecord({ projectId, source, now }));
    const postState = [...existing, ...records];

    // §6 step 4 — the single canonical mutation: atomic whole-file replace.
    await this.writeResourcesSnapshot(projectId, postState);

    // §6 steps 5–6 — derived layers (made advisory in the next change).
    touchManifest(manifest, now);
    await this.writeManifest(projectId, manifest);
    for (const record of records) {
      await this.appendEvent(projectId, {
        type: "resource.captured",
        actor: { type: "user", id: "local-user" },
        targets: [{ entity_type: "resource", entity_id: record.resource_id }],
        payload: {
          method,
          url: record.locator.url,
          trust: "untrusted_web_content"
        }
      });
    }

    return { projectId, captured: records.map(resourceSummary) };
  }

  /** §6 step 4 seam — replaces the resources NDJSON whole, write-temp-then-rename. */
  async writeResourcesSnapshot(projectId, records) {
    await writeNdjsonAtomic(this.resourcePath(projectId), records);
  }

  /** §6 step 5 seam — manifest write via the existing atomic pattern. */
  async writeManifest(projectId, manifest) {
    await writeJsonAtomic(this.manifestPath(projectId), manifest);
  }
```

Notes: `touchManifest` (line 484) replaces the previous inline `updated_at`/`revision` assignment — identical behavior, DRY. The `appendFile` import remains (events line 374, tasks line 326 stay append-only per §6).

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && node --test packages/project-store/test/portable-project-store.test.mjs`
Expected: all tests PASS.

### Task 3: §6 steps 5–6 — advisory layers never fail a committed capture (after the rename)

**Files:**
- Modify: `apps/dunton/packages/project-store/test/portable-project-store.test.mjs`
- Modify: `apps/dunton/packages/project-store/src/portable-project-store.js` (`captureResources` steps 5–6 only)

- [ ] **Step 1: Write the failing after-rename tests**

```js
// @story dunton/project-continuity-loop/US-08
test("a crash after the rename leaves complete resource state; a manifest failure never fails a committed capture", async () => {
  const { store, projectId } = await seededStore();
  const paths = metadataPaths(store, projectId);
  const before = await snapshotAll(paths);

  store.writeManifest = async () => {
    throw new Error("injected crash after the canonical rename");
  };

  const result = await store.captureResources({
    projectId,
    method: "browser.capture.current_page",
    sources: [validSource({ title: "Second source", url: "https://example.com/second" })]
  });
  assert.equal(result.captured.length, 1);

  const mid = await snapshotAll(paths);
  const lines = mid.resources.toString("utf8").split("\n").filter(Boolean);
  assert.equal(lines.length, 2);
  const records = lines.map((line) => JSON.parse(line));
  assert.deepEqual(
    records.map((record) => record.locator.url),
    ["https://example.com/architecture", "https://example.com/second"]
  );
  // Stale manifest and missing events are an audit gap, never corruption (§6).
  assertFileUnchanged(before.manifest, mid.manifest, "project.json");
  assertFileUnchanged(before.events, mid.events, "events.ndjson");

  // The next successful write repairs the manifest.
  delete store.writeManifest;
  await store.captureResources({
    projectId,
    method: "browser.capture.current_page",
    sources: [validSource({ title: "Third source", url: "https://example.com/third" })]
  });
  const repaired = await snapshotAll(paths);
  assert.ok(!before.manifest.equals(repaired.manifest), "manifest revision advances on the next successful capture");
  const loaded = await store.getProject(projectId);
  assert.equal(loaded.resources.length, 3);
});

// @story dunton/project-continuity-loop/US-08
test("an event-append failure after the rename is an audit gap, not a capture failure", async () => {
  const { store, projectId } = await seededStore();
  const paths = metadataPaths(store, projectId);
  const before = await snapshotAll(paths);

  store.appendEvent = async () => {
    throw new Error("injected event crash");
  };

  const result = await store.captureResources({
    projectId,
    method: "browser.capture.current_page",
    sources: [validSource({ title: "Second source", url: "https://example.com/second" })]
  });
  assert.equal(result.captured.length, 1);

  const after = await snapshotAll(paths);
  assertFileUnchanged(before.events, after.events, "events.ndjson");
  assert.ok(!before.manifest.equals(after.manifest), "manifest was updated");
  const lines = after.resources.toString("utf8").split("\n").filter(Boolean);
  assert.equal(lines.length, 2);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && node --test packages/project-store/test/portable-project-store.test.mjs`
Expected: both new tests FAIL — the injected step-5/step-6 errors currently propagate, so `captureResources` rejects instead of resolving.

- [ ] **Step 3: Make steps 5–6 best-effort**

In `captureResources`, wrap steps 5–6 in one `try/catch`:

```js
    // §6 steps 5–6 — derived/advisory layers. After the rename commits, a
    // failure here must never surface as a capture error: an error returned
    // to the extension always means step 4 did not complete (US-08). A stale
    // manifest is repaired by the next successful write; missing events are
    // an audit gap, never corruption. Reporting failure here would be false
    // and would induce a duplicating retry (dedupe lands in issue 04).
    try {
      touchManifest(manifest, now);
      await this.writeManifest(projectId, manifest);
      for (const record of records) {
        await this.appendEvent(projectId, {
          type: "resource.captured",
          actor: { type: "user", id: "local-user" },
          targets: [{ entity_type: "resource", entity_id: record.resource_id }],
          payload: {
            method,
            url: record.locator.url,
            trust: "untrusted_web_content"
          }
        });
      }
    } catch {
      // Intentionally swallowed (§6): the canonical mutation committed.
    }
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && node --test packages/project-store/test/portable-project-store.test.mjs`
Expected: all tests PASS (2 pre-existing + 9 new).

### Task 4: Q7 fsync — `writeNdjsonAtomic` syncs the temp fd before the rename and the directory after

Q7 is resolved ([decisions.md](../../decisions.md), 2026-08-20): both shared atomic-write helpers gain `fsync`. This task upgrades `writeNdjsonAtomic` (the step-4 canonical resources replace + workshop tasks); Task 5 gives `writeJsonAtomic` the identical guarantee so the siblings never diverge.

**Files:**
- Modify: `apps/dunton/packages/project-store/test/portable-project-store.test.mjs`
- Modify: `apps/dunton/packages/project-store/src/portable-project-store.js` (`writeNdjsonAtomic`, new `syncDirectory`, import line)

- [ ] **Step 1: Write the failing durability test**

Extend the test-file imports (Task 1 wrote the current lines) — add `readFileSync` and `open`:

```js
import { readFileSync } from "node:fs";
import { appendFile, mkdtemp, open, readFile, readdir, writeFile } from "node:fs/promises";
```

Append the spy helper below the other shared helpers. It patches `FileHandle.prototype.sync` — the prototype is reached from a real `open()` of a throwaway probe file, so this needs no `node:fs` fault injection, no module mocks, no flags — and records what the canonical file contained at the instant of every real `fsync`. Ordering is therefore asserted from durable bytes, never call sequences (AC-5):

```js
async function withFileHandleSyncSpy(canonicalPath, run) {
  const probePath = path.join(os.tmpdir(), `dunton-sync-probe-${randomUUID()}`);
  await writeFile(probePath, "probe", "utf8");
  const probe = await open(probePath, "r");
  const prototype = Object.getPrototypeOf(probe);
  await probe.close();
  const originalSync = prototype.sync;
  const canonicalAtSync = [];
  prototype.sync = async function (...args) {
    let snapshot = null;
    try {
      snapshot = readFileSync(canonicalPath, "utf8");
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
    }
    canonicalAtSync.push(snapshot);
    return originalSync.apply(this, args);
  };
  try {
    await run();
  } finally {
    prototype.sync = originalSync;
  }
  return canonicalAtSync;
}
```

Add the test:

```js
// @story dunton/project-continuity-loop/US-08
test("writeNdjsonAtomic fsyncs the temp fd before the rename and the directory after (Q7)", async () => {
  const { store, projectId } = await seededStore();
  const paths = metadataPaths(store, projectId);
  const before = await readFile(paths.resources, "utf8");
  const existing = before.split("\n").filter(Boolean).map((line) => JSON.parse(line));
  const postState = [...existing, { ...existing[0], resource_id: "res-fsync-probe" }];

  const canonicalAtSync = await withFileHandleSyncSpy(paths.resources, () =>
    store.writeResourcesSnapshot(projectId, postState)
  );

  assert.equal(canonicalAtSync.length, 2, "exactly two fsyncs: temp fd, then containing directory");
  assert.equal(canonicalAtSync[0], before, "temp-fd fsync precedes the rename: canonical bytes still old");
  const after = await readFile(paths.resources, "utf8");
  assert.equal(after.split("\n").filter(Boolean).length, 2, "post-state committed");
  assert.equal(canonicalAtSync[1], after, "directory fsync follows the rename: canonical bytes already new");
  const entries = await readdir(paths.directory);
  assert.deepEqual(entries.filter((name) => name.includes(".tmp")), []);
});
```

This also closes the truncate-write gap the self-review previously accepted: a `writeNdjsonAtomic` regressed to truncate-then-write records zero fsyncs (or shows the new bytes at the first one) and fails here, through the real helper body.

- [ ] **Step 2: Run tests to verify it fails**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && node --test packages/project-store/test/portable-project-store.test.mjs`
Expected: the new test FAILS — `canonicalAtSync.length` is `0`, neither helper calls `fsync` today. The other 11 tests (2 pre-existing + 9 seam) PASS.

- [ ] **Step 3: Implement fsync in `writeNdjsonAtomic`**

In `src/portable-project-store.js`, add `open` to the imports (keep `writeFile` — `createProject`'s `DUNTON.md` write at line 63 still uses it, independent of the helpers):

```js
import { mkdir, open, readFile, readdir, rename, writeFile, appendFile } from "node:fs/promises";
```

Replace `writeNdjsonAtomic` (line 453) and add `syncDirectory` below it:

```js
async function writeNdjsonAtomic(filePath, records) {
  await mkdir(path.dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.${process.pid}.${randomUUID()}.tmp`;
  const content = records.length ? `${records.map((record) => JSON.stringify(record)).join("\n")}\n` : "";
  const handle = await open(temporaryPath, "w");
  try {
    // Q7 (decisions.md 2026-08-20): fsync the temp fd before the rename.
    // Temp+rename alone is process-crash atomic but not power-loss durable —
    // the rename can persist before the data blocks, leaving an empty file.
    await handle.writeFile(content, "utf8");
    await handle.sync();
  } finally {
    await handle.close();
  }
  await rename(temporaryPath, filePath);
  await syncDirectory(path.dirname(filePath));
}

/**
 * Q7: after the rename, fsync the containing directory so the rename itself
 * is durable. POSIX-only — opening a directory is unsupported on Windows; the
 * store targets POSIX Runtime hosts (see recorded risks).
 */
async function syncDirectory(directoryPath) {
  const handle = await open(directoryPath, "r");
  try {
    await handle.sync();
  } finally {
    await handle.close();
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && node --test packages/project-store/test/portable-project-store.test.mjs`
Expected: all 12 PASS (2 pre-existing + 9 seam + this durability test). The Task 2 "leaves no temp files" test confirms the handle-based rewrite still cleans up.

### Task 5: Q7 fsync — `writeJsonAtomic` gains the identical durability guarantee

**Files:**
- Modify: `apps/dunton/packages/project-store/test/portable-project-store.test.mjs`
- Modify: `apps/dunton/packages/project-store/src/portable-project-store.js` (`writeJsonAtomic`, import line)

- [ ] **Step 1: Write the failing durability test**

Reuses `withFileHandleSyncSpy`, driven through the `writeManifest` seam:

```js
// @story dunton/project-continuity-loop/US-08
test("writeJsonAtomic fsyncs the temp fd before the rename and the directory after (Q7)", async () => {
  const { store, projectId } = await seededStore();
  const paths = metadataPaths(store, projectId);
  const before = await readFile(paths.manifest, "utf8");
  const manifest = JSON.parse(before);
  manifest.revision = "local:fsync-probe";

  const canonicalAtSync = await withFileHandleSyncSpy(paths.manifest, () =>
    store.writeManifest(projectId, manifest)
  );

  assert.equal(canonicalAtSync.length, 2, "exactly two fsyncs: temp fd, then containing directory");
  assert.equal(canonicalAtSync[0], before, "temp-fd fsync precedes the rename");
  const after = await readFile(paths.manifest, "utf8");
  assert.equal(JSON.parse(after).revision, "local:fsync-probe");
  assert.equal(canonicalAtSync[1], after, "directory fsync follows the rename");
});
```

- [ ] **Step 2: Run tests to verify it fails**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && node --test packages/project-store/test/portable-project-store.test.mjs`
Expected: the new test FAILS with `canonicalAtSync.length` `0` — `writeJsonAtomic` is still rename-only. The Task 4 test PASSES: the two helpers have diverged, exactly the state Q7 forbids shipping.

- [ ] **Step 3: Implement fsync in `writeJsonAtomic`**

Replace `writeJsonAtomic` (line 446) with the same handle-based pattern, reusing `syncDirectory`. The import line is untouched from Task 4 — `writeFile` remains in use by `createProject`'s `DUNTON.md` write (line 63):

```js
async function writeJsonAtomic(filePath, value) {
  await mkdir(path.dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.${process.pid}.${randomUUID()}.tmp`;
  const handle = await open(temporaryPath, "w");
  try {
    // Q7: identical durability to writeNdjsonAtomic — the two siblings must
    // never diverge (decisions.md 2026-08-20).
    await handle.writeFile(`${JSON.stringify(value, null, 2)}\n`, "utf8");
    await handle.sync();
  } finally {
    await handle.close();
  }
  await rename(temporaryPath, filePath);
  await syncDirectory(path.dirname(filePath));
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && node --test packages/project-store/test/portable-project-store.test.mjs`
Expected: all 13 PASS (2 pre-existing + 9 seam + 2 durability).

### Task 6: Full verification gate and hand-off

- [ ] **Step 1: Run the harness static-checks gate**

Run: `cd /Users/afurculita/Developer/workspace/apps/dunton && npm run check && npm test`
Expected: both exit 0; the full suite (feature-contract, validate-dpps, protocol, store, runtime-core, workshop-core, installer) passes. `npm run validate:dpps` standalone is not required (resource schema unchanged); `npm run sync:extension` is not required (`packages/protocol` untouched); `npm run selftest:runtime` is not required (no Native Messaging path change).

- [ ] **Step 2: Confirm scope stayed inside the claim**

Run: `cd /Users/afurculita/Developer/workspace && git status --porcelain apps/dunton`
Expected: only the two claimed paths appear modified. Nothing under `apps/dunton/apps/extension/`.

- [ ] **Step 3: Hand off**

Report the exact paths touched, the tests added (names + `@story` marker), and the two gate commands' passing output. Do not stage or commit; `L3.commit` owns the shared Git index.

---

## Self-review record

- **Spec coverage:** AC-1 six-step order → Task 2 Step 3 + Task 3 Step 3 (order encoded with §-numbered comments). AC-2 crash injection before/after rename → Task 2 (before: plain throw, temp-then-throw, torn file, missing Project) + Task 3 (after: manifest fail, event fail, repair-on-next-write). AC-3 all-or-nothing per-source rejection → Task 1. AC-4 error ⇒ step 4 incomplete → Task 3 best-effort guard + both Task 3 tests assert resolve-on-post-commit-failure. AC-5 `@story` markers + seam-level assertions → every new test; no test asserts call order, only durable bytes + response. AC-6 gate → Task 6. Q7 fsync durability ([decisions.md](../../decisions.md), 2026-08-20) → Tasks 4–5, asserted from durable bytes at each `fsync`.
- **Placeholder scan:** none — every step carries the exact code and command.
- **Type consistency:** `writeResourcesSnapshot(projectId, records)` / `writeManifest(projectId, manifest)` names and signatures identical across Task 2 implementation, Task 2 tests, and Task 3 tests; `rejections` shape `{ index, reason }` identical in Task 1 code and tests.
- **Durability test gap — re-assessed under Q7 and CLOSED (was: accepted).** The plan-review pass had recorded that no test could fail if `writeNdjsonAtomic` regressed to a truncate-write, judging helper-level coverage "not cheap" because it appeared to need fault injection inside `node:fs`. With the founder paying real latency for durability, that judgment was re-assessed and no longer holds — no fault injection is required. Tasks 4–5 patch `FileHandle.prototype.sync` (prototype obtained from a real `open()` of a probe file; plain `node:test`, no flags, no module mocks, restored in `finally`) and record the canonical file's bytes at the instant of each real `fsync`. From durable bytes, not call sequences, the two durability tests assert: exactly two `fsync`s per helper call; the temp-fd `fsync` lands while the canonical file still holds its old bytes (so it strictly precedes the rename — and a truncate-in-place regression fails this assertion); the directory `fsync` lands once the canonical file holds the new bytes (so it strictly follows the rename). Both tests drive the *real* helper bodies through the ordinary seams (`writeResourcesSnapshot`, `writeManifest`), so a regression of either helper to a non-atomic or non-durable write now fails the suite. Remaining un-asserted residue: whether the kernel honors `fsync` (not testable in-process), and the crash-injection tests still override the seams by design — the seam-level §6 pinning is unchanged.
