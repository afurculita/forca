import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { appendFile, mkdtemp, open, readFile, readdir, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { PortableProjectStore } from "../src/portable-project-store.js";
import { createLocalTrackerDraft } from "../../workshop-core/src/workshop-blueprint.js";
import { PROJECT_RESOURCE_WARNING_THRESHOLD } from "../../protocol/src/runtime-protocol.js";

test("creates a portable Project and restores captured working resources", async () => {
  const dataDirectory = await mkdtemp(path.join(os.tmpdir(), "dunton-store-"));
  const store = new PortableProjectStore({ dataDirectory });
  const project = await store.createProject({
    name: "Browser foundation",
    objective: "Keep the browser architecture research.",
    mode: "project"
  });

  await store.captureResources({
    projectId: project.projectId,
    method: "browser.capture.current_page",
    sources: [{
      title: "Architecture source",
      url: "https://example.com/architecture",
      excerpt: "The durable source excerpt.",
      state: "working",
      trust: "untrusted_web_content"
    }]
  });

  const restored = await store.restoreWorkingSet(project.projectId);
  assert.equal(restored.length, 1);
  assert.equal(restored[0].url, "https://example.com/architecture");
  const loaded = await store.getProject(project.projectId);
  assert.equal(loaded.reentry.workingResourceCount, 1);
});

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

// @story dunton/project-continuity-loop/US-08
test("a directory-fsync failure after the canonical rename still reports capture success (Q7 vs §6)", async () => {
  const { store, projectId } = await seededStore();
  const paths = metadataPaths(store, projectId);

  // The 2nd handle.sync() of this capture is the resources-directory fsync
  // (Q7): #1 is the resources temp-fd sync, which precedes the rename that
  // commits the canonical mutation. Injecting the failure there — after the
  // rename has already committed — is exactly the gap issue 05 found: the
  // pre-fix implementation let this rejection escape captureResources
  // directly, even though the rename already succeeded.
  const syncCounts = await withNthSyncFailure(2, () =>
    store.captureResources({
      projectId,
      method: "browser.capture.current_page",
      sources: [validSource({ title: "Second source", url: "https://example.com/second" })]
    })
  );

  assert.equal(syncCounts.result.captured.length, 1);
  assert.equal(syncCounts.result.durability?.synced, false, "the durability gap rides on the result, not silently discarded (Q7)");

  const lines = (await readFile(paths.resources, "utf8")).split("\n").filter(Boolean);
  assert.equal(lines.length, 2, "the committed capture is in the canonical resources.ndjson");
  const records = lines.map((line) => JSON.parse(line));
  assert.deepEqual(
    records.map((record) => record.locator.url),
    ["https://example.com/architecture", "https://example.com/second"]
  );
});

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

test("installs a local Workshop tracker and keeps its tasks portable", async () => {
  const dataDirectory = await mkdtemp(path.join(os.tmpdir(), "dunton-workshop-store-"));
  const store = new PortableProjectStore({ dataDirectory });
  const project = await store.createProject({
    name: "Reading research",
    objective: "Keep a durable list of books to evaluate.",
    mode: "project"
  });

  const draft = await store.saveWorkshopDraft({
    projectId: project.projectId,
    draft: createLocalTrackerDraft({
      request: "Create a reading tracker for the books I want to compare.",
      project
    })
  });
  const module = await store.installWorkshopModule({ projectId: project.projectId, draftId: draft.draftId });
  const task = await store.createWorkshopTask({
    projectId: project.projectId,
    moduleId: module.moduleId,
    title: "Read the installation guide"
  });
  const completed = await store.setWorkshopTaskStatus({
    projectId: project.projectId,
    moduleId: module.moduleId,
    taskId: task.taskId,
    status: "done"
  });

  assert.equal(module.status, "enabled");
  assert.equal(completed.status, "done");
  assert.ok(completed.completedAt);
  const workshop = await store.listWorkshop(project.projectId);
  assert.equal(workshop.modules[0].name, "Reading tracker");
  const tasks = await store.listWorkshopTasks(project.projectId);
  assert.deepEqual(tasks.map((item) => item.title), ["Read the installation guide"]);

  await store.setWorkshopModuleState({
    projectId: project.projectId,
    moduleId: module.moduleId,
    state: "disabled"
  });
  await assert.rejects(
    () => store.createWorkshopTask({
      projectId: project.projectId,
      moduleId: module.moduleId,
      title: "This should stay blocked"
    }),
    { code: "workshop_module_disabled" }
  );
});

// @story dunton/project-continuity-loop/US-01
test("the store independently rejects policy-violating sources with per-source reasons and writes nothing", async () => {
  const { store, projectId } = await seededStore();
  const paths = metadataPaths(store, projectId);
  const before = await snapshotAll(paths);

  await assert.rejects(
    () => store.captureResources({
      projectId,
      method: "browser.capture.selected_tabs",
      sources: [
        validSource(),
        validSource({ url: "chrome://settings" }),
        validSource({ url: "https://accounts.google.com/signin/v2" }),
        validSource({ url: "https://example.com/billing" }),
        validSource({ url: "https://example.com/callback?id_token=abc" })
      ]
    }),
    (error) => {
      assert.equal(error.code, "capture_rejected");
      assert.deepEqual(error.rejections, [
        { index: 1, reason: "url_scheme" },
        { index: 2, reason: "url_sensitive_host" },
        { index: 3, reason: "url_prohibited_path" },
        { index: 4, reason: "url_token_query" }
      ]);
      return true;
    }
  );

  const after = await snapshotAll(paths);
  assertFileUnchanged(before.resources, after.resources, "resources.ndjson");
  assertFileUnchanged(before.manifest, after.manifest, "project.json");
  assertFileUnchanged(before.events, after.events, "events.ndjson");
});

// @story dunton/project-continuity-loop/US-01
test("the store caps a capture request at the shared batch bound", async () => {
  const { store, projectId } = await seededStore();
  await assert.rejects(
    () => store.captureResources({
      projectId,
      method: "browser.capture.selected_tabs",
      sources: Array.from({ length: 11 }, (_, i) => validSource({ url: `https://example.com/page-${i}` }))
    }),
    (error) => {
      assert.equal(error.code, "capture_rejected");
      assert.deepEqual(error.rejections, [{ index: -1, reason: "sources_too_many" }]);
      return true;
    }
  );
});

// @story dunton/project-continuity-loop/US-01
test("a credentialed URL captures successfully, stores no userinfo, and converges on the credential-free identity", async () => {
  const { store, projectId } = await seededStore();
  const result = await store.captureResources({
    projectId,
    method: "browser.capture.current_page",
    sources: [validSource({
      url: "https://user:secret@example.com/reading#part-2",
      canonicalUrl: "https://other.example.net/reading"
    })]
  });
  assert.equal(result.captured[0].url, "https://example.com/reading");
  const lines = (await readFile(metadataPaths(store, projectId).resources, "utf8")).trim().split("\n");
  const record = JSON.parse(lines.at(-1));
  assert.equal(record.locator.url, "https://example.com/reading");
  assert.ok(!record.locator.url.includes("@"), "stored URL carries no userinfo");
  assert.equal(record.locator.canonical_url, undefined, "cross-origin canonical dropped");
});

// @story dunton/project-continuity-loop/US-04
test("a first capture records identity_url and url_norm under x-dunton.capture and keeps the navigable URL order", async () => {
  const { store, projectId } = await seededStore();
  await store.captureResources({
    projectId,
    method: "browser.capture.current_page",
    sources: [validSource({ url: "https://example.com/read?b=2&a=1&utm_source=news" })]
  });
  const lines = (await readFile(metadataPaths(store, projectId).resources, "utf8")).trim().split("\n");
  const record = JSON.parse(lines.at(-1));
  assert.equal(record.locator.url, "https://example.com/read?b=2&a=1&utm_source=news",
    "the navigable URL keeps its original parameter order — identity is a separate value (§2)");
  assert.equal(record.extensions["x-dunton.capture"].identity_url, "https://example.com/read?a=1&b=2");
  assert.equal(record.extensions["x-dunton.capture"].url_norm, 1);
});

// @story dunton/project-continuity-loop/US-04
test("re-capturing an existing identity key refreshes the Resource in place", async () => {
  const dataDirectory = await mkdtemp(path.join(os.tmpdir(), "dunton-dedupe-"));
  let second = 0;
  const store = new PortableProjectStore({
    dataDirectory,
    clock: () => new Date(Date.UTC(2026, 7, 21, 12, 0, second))
  });
  const project = await store.createProject({
    name: "Dedupe", objective: "Prove refresh-in-place.", mode: "project"
  });

  second = 1;
  const first = await store.captureResources({
    projectId: project.projectId,
    method: "browser.capture.current_page",
    sources: [validSource({
      title: "First title", excerpt: "First excerpt", state: "working",
      url: "https://example.com/read?b=2&a=1"
    })]
  });
  assert.equal(first.captured[0].outcome, "created");
  assert.deepEqual(first.outcomes, [
    { index: 0, outcome: "created", resourceId: first.captured[0].resourceId }
  ]);

  second = 2;
  const retry = await store.captureResources({
    projectId: project.projectId,
    method: "browser.capture.current_page",
    sources: [validSource({
      title: "Second title", excerpt: "Second excerpt", state: "reference",
      // same identity: sorted params + a tracking param; different navigable URL
      url: "https://example.com/read?a=1&b=2&utm_source=mail"
    })]
  });

  const paths = metadataPaths(store, project.projectId);
  const lines = (await readFile(paths.resources, "utf8")).split("\n").filter(Boolean);
  assert.equal(lines.length, 1, "refresh writes in place, never a duplicate");
  const record = JSON.parse(lines[0]);

  // §2 preserved:
  assert.equal(record.resource_id, first.captured[0].resourceId);
  assert.equal(record.created_at, "2026-08-21T12:00:01.000Z");
  assert.equal(record.state, "working", "incoming state applies only on first creation");
  // §2 replaced:
  assert.equal(record.title, "Second title");
  assert.equal(record.provenance.source_fragment, "Second excerpt");
  assert.equal(
    record.locator.content_hash,
    `sha256:${createHash("sha256").update("Second excerpt", "utf8").digest("hex")}`
  );
  assert.equal(record.locator.captured_at, "2026-08-21T12:00:02.000Z");
  assert.equal(record.updated_at, "2026-08-21T12:00:02.000Z");
  assert.equal(record.locator.url, "https://example.com/read?a=1&b=2&utm_source=mail",
    "the navigable URL follows the latest capture — identity is unchanged by construction");
  assert.equal(record.extensions["x-dunton.capture"].identity_url, "https://example.com/read?a=1&b=2");

  // outcome + event:
  assert.equal(retry.captured[0].outcome, "refreshed");
  assert.deepEqual(retry.outcomes, [
    { index: 0, outcome: "refreshed", resourceId: record.resource_id }
  ]);
  const events = (await readFile(paths.events, "utf8")).trim().split("\n").map((line) => JSON.parse(line));
  const recaptured = events.filter((event) => event.type === "resource.recaptured");
  assert.equal(recaptured.length, 1);
  assert.equal(recaptured[0].targets[0].entity_id, record.resource_id);
  assert.equal(events.filter((event) => event.type === "resource.captured").length, 1,
    "one captured event for the first capture, none for the refresh");
});

// @story dunton/project-continuity-loop/US-04
test("retrying a possibly-committed capture yields refreshed, never a duplicate", async () => {
  const { store, projectId } = await seededStore(); // seed already captured validSource()
  const retry = await store.captureResources({
    projectId,
    method: "browser.capture.current_page",
    sources: [validSource()]
  });
  assert.deepEqual(retry.outcomes.map((entry) => entry.outcome), ["refreshed"]);
  const lines = (await readFile(metadataPaths(store, projectId).resources, "utf8")).split("\n").filter(Boolean);
  assert.equal(lines.length, 1, "the retry converged on the committed record (US-13 leans on this)");
});

// @story dunton/project-continuity-loop/US-06
test("duplicate identity keys inside one request collapse to the last occurrence and still report each source's outcome", async () => {
  const { store, projectId } = await seededStore();
  const result = await store.captureResources({
    projectId,
    method: "browser.capture.selected_tabs",
    sources: [
      validSource({ title: "First tab", url: "https://example.com/topic?page=1&utm_source=a" }),
      validSource({ title: "Other page", url: "https://example.com/other" }),
      // same identity as source 0: tracking param differs, order differs
      validSource({ title: "Last tab", url: "https://example.com/topic?utm_medium=b&page=1" })
    ]
  });

  const lines = (await readFile(metadataPaths(store, projectId).resources, "utf8")).split("\n").filter(Boolean);
  assert.equal(lines.length, 3, "seed + topic + other — one Resource for the duplicate pair");
  const records = lines.map((line) => JSON.parse(line));
  assert.ok(records.some((record) => record.title === "Last tab"), "last occurrence wins (§2)");
  assert.ok(!records.some((record) => record.title === "First tab"));

  assert.equal(result.captured.length, 2, "two Resources written");
  assert.deepEqual(
    result.outcomes.map(({ index, outcome }) => ({ index, outcome })),
    [
      { index: 0, outcome: "created" },
      { index: 1, outcome: "created" },
      { index: 2, outcome: "created" }
    ],
    "every source still gets an outcome (§2) — a collapsed source reports its identity key's outcome"
  );
  assert.equal(result.outcomes[0].resourceId, result.outcomes[2].resourceId,
    "both duplicate sources point at the one written Resource");
});

// @story dunton/project-continuity-loop/US-06
test("an in-batch duplicate of an already-captured page collapses and refreshes — one refresh, one event", async () => {
  const { store, projectId } = await seededStore(); // seed: validSource() → https://example.com/architecture
  const paths = metadataPaths(store, projectId);
  const seeded = JSON.parse((await readFile(paths.resources, "utf8")).trim().split("\n")[0]);

  const result = await store.captureResources({
    projectId,
    method: "browser.capture.selected_tabs",
    sources: [
      // both normalize to the seeded identity: https://example.com/architecture
      validSource({ title: "Same page, first tab", url: "https://example.com/architecture?utm_source=tab1" }),
      validSource({ title: "Same page, last tab", url: "https://example.com/architecture?utm_source=tab2" })
    ]
  });

  const lines = (await readFile(paths.resources, "utf8")).split("\n").filter(Boolean);
  assert.equal(lines.length, 1, "collapse-and-refresh writes in place — never a second record");
  const record = JSON.parse(lines[0]);
  assert.equal(record.resource_id, seeded.resource_id, "resource_id preserved from the existing record");
  assert.equal(record.created_at, seeded.created_at, "created_at preserved");
  assert.equal(record.state, seeded.state, "state preserved");
  assert.equal(record.title, "Same page, last tab", "last occurrence supplies the refresh content");

  assert.equal(result.captured.length, 1);
  assert.deepEqual(result.outcomes, [
    { index: 0, outcome: "refreshed", resourceId: seeded.resource_id },
    { index: 1, outcome: "refreshed", resourceId: seeded.resource_id }
  ], "both duplicate sources report refreshed with the same resourceId");

  const events = (await readFile(paths.events, "utf8")).trim().split("\n").map((line) => JSON.parse(line));
  assert.equal(events.filter((event) => event.type === "resource.recaptured").length, 1,
    "exactly one recaptured event for the one written record, never one per duplicate source");
  assert.equal(events.filter((event) => event.type === "resource.captured").length, 1,
    "the only captured event is the seed's — the duplicate pair created nothing");
});

// @story dunton/project-continuity-loop/US-05
test("the same identity key captured into two Projects stays two Resources", async () => {
  const dataDirectory = await mkdtemp(path.join(os.tmpdir(), "dunton-scoped-"));
  const store = new PortableProjectStore({ dataDirectory });
  const left = await store.createProject({ name: "Left", objective: "Left boundary.", mode: "project" });
  const right = await store.createProject({ name: "Right", objective: "Right boundary.", mode: "project" });

  const first = await store.captureResources({
    projectId: left.projectId, method: "browser.capture.current_page", sources: [validSource()]
  });
  const second = await store.captureResources({
    projectId: right.projectId, method: "browser.capture.current_page", sources: [validSource()]
  });

  assert.equal(second.outcomes[0].outcome, "created",
    "sameness holds only within one Project (§2: same project_id AND equal identity keys)");
  assert.notEqual(first.captured[0].resourceId, second.captured[0].resourceId);
  for (const projectId of [left.projectId, right.projectId]) {
    const lines = (await readFile(metadataPaths(store, projectId).resources, "utf8")).split("\n").filter(Boolean);
    assert.equal(lines.length, 1, "each Project holds its own independent Resource");
  }
});

// @story dunton/project-continuity-loop/US-07
test("identical declared canonical URLs never merge Resources, and restore opens locator.url", async () => {
  const { store, projectId } = await seededStore();
  const result = await store.captureResources({
    projectId,
    method: "browser.capture.selected_tabs",
    sources: [
      validSource({ title: "Post A", url: "https://example.com/post-a", canonicalUrl: "https://example.com/canonical" }),
      validSource({ title: "Post B", url: "https://example.com/post-b", canonicalUrl: "https://example.com/canonical" })
    ]
  });
  assert.deepEqual(result.outcomes.map((entry) => entry.outcome), ["created", "created"],
    "an attacker-controlled canonical tag cannot merge two Resources (§2: provenance, never identity)");

  const records = (await readFile(metadataPaths(store, projectId).resources, "utf8"))
    .split("\n").filter(Boolean).map((line) => JSON.parse(line));
  const canonicals = records.filter((record) => record.locator.canonical_url === "https://example.com/canonical");
  assert.equal(canonicals.length, 2, "same-origin sanitized canonical retained on both (existing behaviour, now pinned)");

  const restored = await store.restoreWorkingSet(projectId);
  const urls = restored.map((resource) => resource.url);
  assert.ok(urls.includes("https://example.com/post-a"));
  assert.ok(urls.includes("https://example.com/post-b"));
  assert.ok(!urls.includes("https://example.com/canonical"),
    "restoration opens locator.url, never locator.canonical_url (§2)");
});

// Q1 decision (decisions.md 2026-08-21): soft warning, never a rejection.
// Counted in distinct identity keys — fixed by §2's refresh rule, not chosen.
test("the capture result warns at the Project-size threshold, not below it, and never becomes a rejection", async () => {
  const dataDirectory = await mkdtemp(path.join(os.tmpdir(), "dunton-size-"));
  const store = new PortableProjectStore({ dataDirectory });
  const project = await store.createProject({
    name: "Big", objective: "Cross the size threshold.", mode: "project"
  });
  const paths = metadataPaths(store, project.projectId);

  // Fixture: threshold − 2 distinct existing pages, written directly — valid
  // NDJSON rows carrying everything the merge reads (kind + locator.url).
  const rows = [];
  for (let index = 0; index < PROJECT_RESOURCE_WARNING_THRESHOLD - 2; index += 1) {
    rows.push(JSON.stringify({
      schema_version: "0.1",
      resource_id: randomUUID(),
      project_id: project.projectId,
      kind: "web_page",
      title: `Page ${index}`,
      state: "reference",
      storage_mode: "reference",
      locator: { type: "web", url: `https://example.com/page-${index}`, captured_at: "2026-08-21T00:00:00.000Z" },
      created_at: "2026-08-21T00:00:00.000Z",
      updated_at: "2026-08-21T00:00:00.000Z",
      extensions: {}
    }));
  }
  await writeFile(paths.resources, `${rows.join("\n")}\n`, "utf8");

  const below = await store.captureResources({
    projectId: project.projectId,
    method: "browser.capture.current_page",
    sources: [validSource({ url: "https://example.com/below" })]
  });
  assert.equal(below.projectSize, undefined, "one below the threshold: no warning (499 of 500)");

  const at = await store.captureResources({
    projectId: project.projectId,
    method: "browser.capture.current_page",
    sources: [validSource({ url: "https://example.com/at" })]
  });
  assert.deepEqual(
    at.projectSize,
    { resources: PROJECT_RESOURCE_WARNING_THRESHOLD, threshold: PROJECT_RESOURCE_WARNING_THRESHOLD },
    "the warning fires at the threshold"
  );
  assert.deepEqual(at.outcomes.map((entry) => entry.outcome), ["created"],
    "advisory only: the at-threshold capture succeeded — a warning never converts into a rejection");

  const refresh = await store.captureResources({
    projectId: project.projectId,
    method: "browser.capture.current_page",
    sources: [validSource({ url: "https://example.com/at" })]
  });
  assert.deepEqual(refresh.outcomes.map((entry) => entry.outcome), ["refreshed"]);
  assert.equal(refresh.projectSize.resources, PROJECT_RESOURCE_WARNING_THRESHOLD,
    "a refresh at the threshold reports the same count — distinct identity keys, never capture events");
});

// L3.review wave 3 (2026-08-21): waves 1-2 shipped step 3 as an unconditional
// [...existing, ...records], so a page captured in two separate batches
// already produced two on-disk rows sharing one identity key before this fix.
// decisions.md 2026-08-21 "Pre-existing duplicate Resources heal on write".
test("pre-existing duplicate rows for one identity collapse to the oldest row on re-capture, and unrelated rows are undisturbed", async () => {
  const { store, projectId, paths, duplicateUrl, rowOld, rawRowA, rawRowB } = await seedDuplicateIdentityFixture();

  const result = await store.captureResources({
    projectId,
    method: "browser.capture.current_page",
    sources: [validSource({ url: duplicateUrl, title: "Recaptured", excerpt: "Recaptured excerpt" })]
  });

  const lines = (await readFile(paths.resources, "utf8")).split("\n").filter(Boolean);
  assert.equal(lines.length, 3, "the two extra duplicate rows collapse away; the survivor plus two unrelated rows remain");

  const survivor = JSON.parse(lines[0]);
  // Discriminating: the fixture's file order is [oldest, ...unrelated, newest],
  // so a "last-indexed wins" implementation (the original defect) would keep
  // the newest row's identity here instead.
  assert.equal(survivor.resource_id, rowOld.resource_id, "the oldest row's resource_id survives, not the last-indexed one");
  assert.equal(survivor.created_at, rowOld.created_at, "the oldest row's created_at survives");
  assert.equal(survivor.title, "Recaptured", "the refreshed content is present");
  assert.equal(result.captured[0].outcome, "refreshed");
  assert.equal(result.captured[0].resourceId, rowOld.resource_id);

  assert.equal(lines[1], rawRowA, "unrelated row A is byte-preserved and keeps its position");
  assert.equal(lines[2], rawRowB, "unrelated row B is byte-preserved and keeps its position");
});

test("collapsing pre-existing duplicates emits exactly one resource.merged event naming every dropped id and the survivor", async () => {
  const { store, projectId, paths, duplicateUrl, rowOld, rowMid, rowNew } = await seedDuplicateIdentityFixture();

  await store.captureResources({
    projectId,
    method: "browser.capture.current_page",
    sources: [validSource({ url: duplicateUrl, title: "Recaptured", excerpt: "Recaptured excerpt" })]
  });

  const events = (await readFile(paths.events, "utf8")).trim().split("\n").filter(Boolean).map((line) => JSON.parse(line));
  const merged = events.filter((event) => event.type === "resource.merged");
  assert.equal(merged.length, 1, "exactly one merge event for the one collapsed group");
  assert.equal(merged[0].payload.survivor_resource_id, rowOld.resource_id);
  assert.equal(merged[0].payload.dropped_resource_ids.length, 2, "both dropped rows are named — count, not just presence");
  assert.deepEqual(
    [...merged[0].payload.dropped_resource_ids].sort(),
    [rowMid.resource_id, rowNew.resource_id].sort(),
    "every dropped id is named"
  );
});

// @story dunton/project-continuity-loop/US-04
test("a normal 1:1 refresh emits no resource.merged event", async () => {
  const { store, projectId } = await seededStore();
  const paths = metadataPaths(store, projectId);

  await store.captureResources({
    projectId,
    method: "browser.capture.current_page",
    sources: [validSource()]
  });

  const events = (await readFile(paths.events, "utf8")).trim().split("\n").filter(Boolean).map((line) => JSON.parse(line));
  assert.equal(events.filter((event) => event.type === "resource.merged").length, 0,
    "a 1:1 refresh never emits a merge event — there is nothing to heal");
});

function seedRow({ resourceId, projectId, url, createdAt, title }) {
  return JSON.stringify({
    schema_version: "0.1",
    resource_id: resourceId,
    project_id: projectId,
    kind: "web_page",
    title,
    state: "reference",
    storage_mode: "reference",
    locator: { type: "web", url, captured_at: createdAt },
    created_at: createdAt,
    updated_at: createdAt,
    extensions: {}
  });
}

/**
 * Three rows sharing one identity (oldest/mid/newest, in that file order,
 * with two unrelated rows interleaved) plus two rows of unrelated identities.
 * File order deliberately puts the oldest duplicate first and the newest
 * (highest row index) last, so a "last-indexed wins" implementation keeps the
 * wrong survivor — see the discriminating test above.
 */
async function seedDuplicateIdentityFixture() {
  const dataDirectory = await mkdtemp(path.join(os.tmpdir(), "dunton-heal-"));
  const store = new PortableProjectStore({ dataDirectory });
  const project = await store.createProject({
    name: "Heal", objective: "Prove pre-existing duplicates collapse.", mode: "project"
  });
  const paths = metadataPaths(store, project.projectId);
  const duplicateUrl = "https://example.com/architecture";

  const rawRowOld = seedRow({
    resourceId: randomUUID(), projectId: project.projectId, url: duplicateUrl,
    createdAt: "2026-01-01T00:00:00.000Z", title: "row0-old"
  });
  const rawRowA = seedRow({
    resourceId: randomUUID(), projectId: project.projectId, url: "https://example.com/other-1",
    createdAt: "2026-02-01T00:00:00.000Z", title: "unrelated-a"
  });
  const rawRowMid = seedRow({
    resourceId: randomUUID(), projectId: project.projectId, url: duplicateUrl,
    createdAt: "2026-06-01T00:00:00.000Z", title: "row1-mid"
  });
  const rawRowB = seedRow({
    resourceId: randomUUID(), projectId: project.projectId, url: "https://example.com/other-2",
    createdAt: "2026-03-01T00:00:00.000Z", title: "unrelated-b"
  });
  const rawRowNew = seedRow({
    resourceId: randomUUID(), projectId: project.projectId, url: duplicateUrl,
    createdAt: "2026-08-01T00:00:00.000Z", title: "row2-new"
  });

  await writeFile(paths.resources, `${[rawRowOld, rawRowA, rawRowMid, rawRowB, rawRowNew].join("\n")}\n`, "utf8");

  return {
    store,
    projectId: project.projectId,
    paths,
    duplicateUrl,
    rowOld: JSON.parse(rawRowOld),
    rowMid: JSON.parse(rawRowMid),
    rowNew: JSON.parse(rawRowNew),
    rawRowA,
    rawRowB
  };
}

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

/** Fails only the nth process-wide FileHandle#sync() call `run()` triggers. */
async function withNthSyncFailure(n, run) {
  const probePath = path.join(os.tmpdir(), `dunton-sync-fail-probe-${randomUUID()}`);
  await writeFile(probePath, "probe", "utf8");
  const probe = await open(probePath, "r");
  const prototype = Object.getPrototypeOf(probe);
  await probe.close();
  const originalSync = prototype.sync;
  let count = 0;
  prototype.sync = async function (...args) {
    count += 1;
    if (count === n) {
      throw new Error("injected EIO: fsync unsupported on this filesystem");
    }
    return originalSync.apply(this, args);
  };
  try {
    const result = await run();
    return { result, count };
  } finally {
    prototype.sync = originalSync;
  }
}

// @story dunton/project-continuity-loop/US-11
test("resetWindowBindings clears every window binding atomically", async () => {
  const dataDirectory = await mkdtemp(path.join(os.tmpdir(), "dunton-store-reset-"));
  const store = new PortableProjectStore({ dataDirectory });
  const project = await store.createProject({
    name: "Reset target",
    objective: "Session-scoped bindings.",
    mode: "project"
  });
  await store.bindWindow({ windowRef: "1", projectId: project.projectId });
  await store.bindWindow({ windowRef: "2", projectId: project.projectId });

  await store.resetWindowBindings();

  assert.equal(await store.getWindowBinding("1"), null);
  assert.equal(await store.getWindowBinding("2"), null);
  const state = JSON.parse(await readFile(path.join(dataDirectory, "device-state.json"), "utf8"));
  assert.deepEqual(state, { version: 1, windowBindings: {} });
  const leftovers = (await readdir(dataDirectory)).filter((name) => name.endsWith(".tmp"));
  assert.deepEqual(leftovers, [], "temp-then-rename must not leave temp files behind");
});

// @story dunton/project-continuity-loop/US-11 — the reset must heal, never
// fail on, a missing or corrupt device state: bindings are advisory and
// carry no authority (architecture §3), so discarding them is always safe.
test("resetWindowBindings succeeds when device-state.json is missing or corrupt", async () => {
  const dataDirectory = await mkdtemp(path.join(os.tmpdir(), "dunton-store-reset-heal-"));
  const store = new PortableProjectStore({ dataDirectory });
  const deviceStatePath = path.join(dataDirectory, "device-state.json");

  // Missing file: reset is idempotent and creates the canonical empty state.
  await store.resetWindowBindings();
  assert.equal(await store.getWindowBinding("1"), null);
  assert.deepEqual(JSON.parse(await readFile(deviceStatePath, "utf8")), { version: 1, windowBindings: {} });

  // Corrupt file (torn external write): reads throw today — the reset must
  // still clear it, because a read-first reset would be unable to recover.
  await writeFile(deviceStatePath, "{ this is not json", "utf8");
  await assert.rejects(store.getWindowBinding("1"), SyntaxError);
  await store.resetWindowBindings();
  assert.equal(await store.getWindowBinding("1"), null);
});

// @story dunton/project-continuity-loop/US-11 — device state written by an
// earlier version (unknown fields, stale bindings for since-deleted Projects,
// OS-reused window ids) is replaced wholesale, matching bindWindow's existing
// normalize-on-write convention.
test("resetWindowBindings replaces legacy-shaped device state wholesale", async () => {
  const dataDirectory = await mkdtemp(path.join(os.tmpdir(), "dunton-store-reset-legacy-"));
  const store = new PortableProjectStore({ dataDirectory });
  const deviceStatePath = path.join(dataDirectory, "device-state.json");
  await writeFile(deviceStatePath, JSON.stringify({
    version: 0,
    windowBindings: { "7": { projectId: "00000000-0000-4000-8000-000000000000", boundAt: "2025-01-01T00:00:00.000Z" } },
    someFutureField: true
  }), "utf8");

  await store.resetWindowBindings();

  assert.deepEqual(JSON.parse(await readFile(deviceStatePath, "utf8")), { version: 1, windowBindings: {} });
});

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
