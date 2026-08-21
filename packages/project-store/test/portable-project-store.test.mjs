import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { appendFile, mkdtemp, open, readFile, readdir, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { PortableProjectStore } from "../src/portable-project-store.js";
import { createLocalTrackerDraft } from "../../workshop-core/src/workshop-blueprint.js";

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
