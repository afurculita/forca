import assert from "node:assert/strict";
import { test } from "node:test";

import { buildValidationConfig } from "../validate-dpps.mjs";

test("DPPS validation uses an isolated dependency cache and both examples", () => {
  const config = buildValidationConfig({
    appRoot: "/workspace/apps/dunton",
    cacheRoot: "/tmp/dunton-tests",
    platform: "darwin",
    requirementsHash: "abc123",
  });

  assert.equal(config.venvRoot, "/tmp/dunton-tests/dunton-dpps-abc123");
  assert.equal(config.venvPython, "/tmp/dunton-tests/dunton-dpps-abc123/bin/python");
  assert.deepEqual(config.examples, [
    "/workspace/apps/dunton/docs/specs/dpps-v0.1/examples/minimal",
    "/workspace/apps/dunton/docs/specs/dpps-v0.1/examples/software-product",
  ]);
});

test("DPPS validation resolves the Windows virtual-environment interpreter", () => {
  const config = buildValidationConfig({
    appRoot: "C:\\workspace\\apps\\dunton",
    cacheRoot: "C:\\Temp",
    platform: "win32",
    requirementsHash: "abc123",
  });

  assert.match(config.venvPython, /Scripts[\\/]python\.exe$/);
});
