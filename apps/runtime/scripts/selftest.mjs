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

const response = await receiveOne(child, createRequest("health.check"));
assert.equal(response.ok, true);
assert.equal(response.data.status, "ready");
child.stdin.end();
process.stdout.write("Native Messaging host self-test passed.\n");

function receiveOne(processHandle, request) {
  return new Promise((resolve, reject) => {
    let buffer = Buffer.alloc(0);
    const timeout = setTimeout(() => reject(new Error("Timed out waiting for Native Messaging response.")), 5_000);
    processHandle.stderr.on("data", (data) => process.stderr.write(data));
    processHandle.stdout.on("data", (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      if (buffer.length < 4) return;
      const length = buffer.readUInt32LE(0);
      if (buffer.length < length + 4) return;
      clearTimeout(timeout);
      resolve(JSON.parse(buffer.subarray(4, length + 4).toString("utf8")));
    });
    processHandle.on("error", reject);
    const body = Buffer.from(JSON.stringify(request), "utf8");
    const prefix = Buffer.alloc(4);
    prefix.writeUInt32LE(body.length, 0);
    processHandle.stdin.write(Buffer.concat([prefix, body]));
  });
}
