#!/usr/bin/env node

import { PortableProjectStore } from "../../../packages/project-store/src/portable-project-store.js";
import { RuntimeService } from "../../../packages/runtime-core/src/runtime-service.js";
import { createErrorResponse } from "../../../packages/protocol/src/runtime-protocol.js";

const MAX_NATIVE_MESSAGE_BYTES = 256 * 1024;
const runtime = new RuntimeService({ projectStore: new PortableProjectStore() });
let inputBuffer = Buffer.alloc(0);
let queue = Promise.resolve();

// Native Messaging reserves stdout for framed JSON. Diagnostics intentionally
// go to stderr so a browser never mistakes them for a Runtime response.
process.on("uncaughtException", (error) => {
  process.stderr.write(`[dunton-runtime] uncaught error: ${error.message}\n`);
});

process.stdin.on("data", (chunk) => {
  inputBuffer = Buffer.concat([inputBuffer, chunk]);
  drainFrames();
});

process.stdin.on("error", (error) => {
  process.stderr.write(`[dunton-runtime] stdin error: ${error.message}\n`);
});

function drainFrames() {
  while (inputBuffer.length >= 4) {
    const length = inputBuffer.readUInt32LE(0);
    if (length > MAX_NATIVE_MESSAGE_BYTES) {
      inputBuffer = Buffer.alloc(0);
      enqueueResponse(createErrorResponse(null, {
        code: "message_too_large",
        message: "The Dunton Runtime accepts messages up to 256 KiB."
      }));
      return;
    }
    if (inputBuffer.length < length + 4) return;
    const body = inputBuffer.subarray(4, length + 4);
    inputBuffer = inputBuffer.subarray(length + 4);
    queue = queue.then(() => dispatch(body)).catch((error) => {
      process.stderr.write(`[dunton-runtime] request error: ${error.message}\n`);
    });
  }
}

async function dispatch(body) {
  let rawRequest;
  try {
    rawRequest = JSON.parse(body.toString("utf8"));
  } catch {
    writeFrame(createErrorResponse(null, {
      code: "invalid_json",
      message: "The Dunton Runtime received malformed JSON."
    }));
    return;
  }
  writeFrame(await runtime.handle(rawRequest));
}

function enqueueResponse(response) {
  queue = queue.then(() => writeFrame(response));
}

function writeFrame(response) {
  const body = Buffer.from(JSON.stringify(response), "utf8");
  const prefix = Buffer.alloc(4);
  prefix.writeUInt32LE(body.length, 0);
  process.stdout.write(Buffer.concat([prefix, body]));
}
