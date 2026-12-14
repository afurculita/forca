import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createRequest } from "../../protocol/src/runtime-protocol.js";
import { PortableProjectStore } from "../../project-store/src/portable-project-store.js";
import { RuntimeService } from "../src/runtime-service.js";

test("returns a structured error instead of throwing across the native boundary", async () => {
  const store = new PortableProjectStore({ dataDirectory: await mkdtemp(path.join(os.tmpdir(), "dunton-runtime-")) });
  const runtime = new RuntimeService({ projectStore: store });

  const response = await runtime.handle(createRequest("projects.get", {
    projectId: "c609ca5a-9e4e-4923-8390-4c6a28b5f809"
  }));

  assert.equal(response.ok, false);
  assert.equal(response.error.code, "project_not_found");
});

test("turns a Workshop draft into a local tracker through the Runtime boundary", async () => {
  const store = new PortableProjectStore({ dataDirectory: await mkdtemp(path.join(os.tmpdir(), "dunton-workshop-runtime-")) });
  const runtime = new RuntimeService({ projectStore: store });
  const project = await store.createProject({
    name: "Product work",
    objective: "Track the SDK evaluation decisions.",
    mode: "project"
  });

  const proposed = await runtime.handle(createRequest("workshop.drafts.create", {
    projectId: project.projectId,
    request: "Create a research tracker for SDK evaluation."
  }));
  assert.equal(proposed.ok, true);
  assert.equal(proposed.data.draft.name, "Research tracker");

  const installed = await runtime.handle(createRequest("workshop.modules.install", {
    projectId: project.projectId,
    draftId: proposed.data.draft.draftId
  }));
  assert.equal(installed.ok, true);

  const created = await runtime.handle(createRequest("workshop.tasks.create", {
    projectId: project.projectId,
    moduleId: installed.data.module.moduleId,
    title: "Compare retention policies"
  }));
  assert.equal(created.ok, true);
  assert.equal(created.data.task.status, "todo");
});

// @story dunton/project-continuity-loop/US-11
test("views.reset_bindings clears bindings across the Runtime boundary", async () => {
  const store = new PortableProjectStore({ dataDirectory: await mkdtemp(path.join(os.tmpdir(), "dunton-runtime-reset-")) });
  const runtime = new RuntimeService({ projectStore: store });
  const project = await store.createProject({
    name: "Reset boundary",
    objective: "US-11 dispatch coverage.",
    mode: "project"
  });

  const bound = await runtime.handle(createRequest("views.bind_project", {
    windowRef: "11",
    projectId: project.projectId
  }));
  assert.equal(bound.ok, true);

  const reset = await runtime.handle(createRequest("views.reset_bindings"));
  assert.equal(reset.ok, true);
  assert.equal(reset.data.reset, true);

  const after = await runtime.handle(createRequest("views.get_binding", { windowRef: "11" }));
  assert.equal(after.ok, true);
  assert.equal(after.data.binding, null);
});
