import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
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
