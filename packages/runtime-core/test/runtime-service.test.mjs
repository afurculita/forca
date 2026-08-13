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
