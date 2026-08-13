import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { PortableProjectStore } from "../src/portable-project-store.js";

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
