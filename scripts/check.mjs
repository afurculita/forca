import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { extensionIdFromManifestKey } from "../packages/installer/src/extension-identity.js";

const repositoryRoot = path.resolve(import.meta.dirname, "..");
const extensionRoot = path.join(repositoryRoot, "apps", "extension");
const manifest = JSON.parse(await readFile(path.join(extensionRoot, "manifest.json"), "utf8"));

assert.equal(manifest.manifest_version, 3, "The Dunton extension must remain Manifest V3.");
assert.equal(typeof manifest.key, "string", "The unpacked extension needs a pinned public key for stable Native Messaging registration.");
assert.equal(extensionIdFromManifestKey(manifest.key), "ofibbafcmgflgggjaaejeboaigmljjkh", "The Dunton extension's pinned development ID changed unexpectedly.");
assert.ok(manifest.permissions.includes("sidePanel"), "The Project surface must use Chrome's Side Panel.");
assert.ok(manifest.permissions.includes("nativeMessaging"), "The local Runtime bridge must be explicit.");
assert.ok(!manifest.permissions.includes("cookies"), "Dunton must not request cookies.");
assert.ok(!manifest.permissions.includes("history"), "Dunton must not request history.");
assert.ok(!manifest.permissions.includes("debugger"), "Dunton must not expose a browser debugger.");
assert.ok(!manifest.host_permissions, "The MVP must not ship persistent host permissions.");
assert.ok(!(manifest.optional_permissions ?? []).includes("tabGroups"), "Dunton must not declare the unused tabGroups permission; re-adding it is an explicit permission-posture change with its own review (project-continuity-loop US-14).");

for (const file of [
  "service-worker.js",
  "sidepanel.html",
  "sidepanel.js",
  "sidepanel.css",
  "newtab.html",
  "newtab.js",
  "newtab.css",
  "vendor/runtime-protocol.js"
]) {
  await stat(path.join(extensionRoot, file));
}

const sharedProtocol = await readFile(path.join(repositoryRoot, "packages", "protocol", "src", "runtime-protocol.js"), "utf8");
const extensionProtocol = await readFile(path.join(extensionRoot, "vendor", "runtime-protocol.js"), "utf8");
assert.equal(extensionProtocol, sharedProtocol, "Run npm run sync:extension after changing the shared protocol.");

for (const sourceFile of [
  "apps/extension/service-worker.js",
  "apps/extension/sidepanel.js",
  "apps/extension/newtab.js",
  "apps/runtime/bin/dunton-runtime-host.mjs",
  "apps/runtime/scripts/install-native-host.mjs",
  "apps/runtime/scripts/selftest.mjs",
  "packages/installer/src/extension-identity.js",
  "packages/installer/src/native-host-installer.js",
  "packages/protocol/src/runtime-protocol.js",
  "packages/project-store/src/portable-project-store.js",
  "packages/runtime-core/src/runtime-service.js",
  "packages/workshop-core/src/workshop-blueprint.js"
]) {
  const result = spawnSync(process.execPath, ["--check", path.join(repositoryRoot, sourceFile)], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr || `Syntax check failed for ${sourceFile}`);
}

process.stdout.write("Dunton MVP static checks passed.\n");
