import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createRequest } from "../../../packages/protocol/src/runtime-protocol.js";

const dataDirectory = await mkdtemp(path.join(os.tmpdir(), "dunton-native-host-"));
const hostPath = path.resolve(import.meta.dirname, "../bin/dunton-runtime-host.mjs");
const child = spawn(process.execPath, [hostPath], {
  env: { ...process.env, DUNTON_DATA_DIR: dataDirectory },
  stdio: ["pipe", "pipe", "pipe"]
});
const session = createSession(child);

const health = await session.send(createRequest("health.check"));
assert.equal(health.ok, true);
assert.equal(health.data.status, "ready");

// @story dunton/project-continuity-loop/US-11 — bind → reset → unbound over
// the real Native Messaging framing and host process (architecture §9, second bullet).
const created = await session.send(createRequest("projects.create", {
  name: "Continuity selftest",
  objective: "Verify browser-session-scoped window bindings.",
  mode: "project"
}));
assert.equal(created.ok, true);
const projectId = created.data.project.projectId;

const bound = await session.send(createRequest("views.bind_project", { windowRef: "42", projectId }));
assert.equal(bound.ok, true);
assert.equal(bound.data.binding.projectId, projectId);

const before = await session.send(createRequest("views.get_binding", { windowRef: "42" }));
assert.equal(before.ok, true);
assert.equal(before.data.binding.projectId, projectId);

const reset = await session.send(createRequest("views.reset_bindings"));
assert.equal(reset.ok, true, `views.reset_bindings failed: ${JSON.stringify(reset.error ?? null)}`);
assert.equal(reset.data.reset, true);

const after = await session.send(createRequest("views.get_binding", { windowRef: "42" }));
assert.equal(after.ok, true);
assert.equal(after.data.binding, null);

child.stdin.end();
process.stdout.write("Native Messaging host self-test passed.\n");

function createSession(processHandle) {
  let buffer = Buffer.alloc(0);
  const waiting = [];
  processHandle.stderr.on("data", (data) => process.stderr.write(data));
  processHandle.on("error", (error) => {
    while (waiting.length) {
      const pending = waiting.shift();
      clearTimeout(pending.timeout);
      pending.reject(error);
    }
  });
  processHandle.stdout.on("data", (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    while (buffer.length >= 4) {
      const length = buffer.readUInt32LE(0);
      if (buffer.length < length + 4) return;
      const body = buffer.subarray(4, length + 4);
      buffer = buffer.subarray(length + 4);
      const pending = waiting.shift();
      if (!pending) continue;
      clearTimeout(pending.timeout);
      pending.resolve(JSON.parse(body.toString("utf8")));
    }
  });
  return {
    send(request) {
      return new Promise((resolve, reject) => {
        const timeout = setTimeout(
          () => reject(new Error(`Timed out waiting for Native Messaging response to ${request.type}.`)),
          5_000
        );
        waiting.push({ resolve, reject, timeout });
        const body = Buffer.from(JSON.stringify(request), "utf8");
        const prefix = Buffer.alloc(4);
        prefix.writeUInt32LE(body.length, 0);
        processHandle.stdin.write(Buffer.concat([prefix, body]));
      });
    }
  };
}
