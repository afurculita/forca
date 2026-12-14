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
// Extension HUD: no static content script, and only the HUD frame is
// web-accessible, behind a per-session dynamic URL so pages cannot probe it.
assert.ok(!manifest.content_scripts, "The HUD is injected only on an explicit command; no static content scripts.");
assert.deepEqual(
  manifest.web_accessible_resources,
  [{ resources: ["hud.html"], matches: ["http://*/*", "https://*/*"], use_dynamic_url: true }],
  "Only hud.html may be web-accessible, with use_dynamic_url (extension-hud)."
);
assert.ok(!(manifest.optional_permissions ?? []).includes("tabGroups"), "Dunton must not declare the unused tabGroups permission; re-adding it is an explicit permission-posture change with its own review (project-continuity-loop US-14).");

for (const file of [
  "service-worker.js",
  "sidepanel.html",
  "sidepanel.js",
  "threads.js",
  "sidepanel.css",
  "hud.html",
  "hud.js",
  "hud.css",
  "hud-inject.js",
  "page-chat.js",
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

// Build-free UI invariants (project-continuity-loop US-12): drift between
// sidepanel.js and sidepanel.html — and silent deletion of the restore
// wiring — must fail here cheaply, before the rendered suite runs.
const sidepanelJs = await readFile(path.join(extensionRoot, "sidepanel.js"), "utf8");
const threadsJs = await readFile(path.join(extensionRoot, "threads.js"), "utf8");
const sidepanelHtml = await readFile(path.join(extensionRoot, "sidepanel.html"), "utf8");
const referencedIds = new Set([...`${sidepanelJs}\n${threadsJs}`.matchAll(/element\("([^"]+)"\)/g)].map((match) => match[1]));
assert.ok(referencedIds.size > 0, "sidepanel.js must reference its DOM through element(\"…\") ids.");
for (const id of referencedIds) {
  assert.ok(sidepanelHtml.includes(`id="${id}"`), `sidepanel.js references #${id} but sidepanel.html does not define it.`);
}
const hudJs = [
  await readFile(path.join(extensionRoot, "hud.js"), "utf8"),
  await readFile(path.join(extensionRoot, "page-chat.js"), "utf8")
].join("\n");
const hudHtml = await readFile(path.join(extensionRoot, "hud.html"), "utf8");
for (const [, id] of `${hudJs}\n${threadsJs}`.matchAll(/element\("([^"]+)"\)/g)) {
  assert.ok(hudHtml.includes(`id="${id}"`), `hud.js or threads.js references #${id} but hud.html does not define it.`);
}
// The HUD and side panel present the same Thread (extension-hud §1): the
// marked Thread card must stay byte-identical in both hosts.
const threadCard = (html) => html.slice(html.indexOf("<!-- thread-card:start -->"), html.indexOf("<!-- thread-card:end -->"));
assert.ok(threadCard(sidepanelHtml).length > 100, "sidepanel.html must mark its Thread card.");
assert.equal(threadCard(hudHtml), threadCard(sidepanelHtml), "hud.html and sidepanel.html must share one identical Thread card block.");

for (const wiring of [
  'element("restore-button").addEventListener("click"',
  'element("close-restore-button").addEventListener("click"',
  'element("restore-selected-button").addEventListener("click"'
]) {
  assert.ok(sidepanelJs.includes(wiring), `sidepanel.js must keep the Working Set restore wiring: ${wiring} (project-continuity-loop US-12).`);
}

// Q17 (project-continuity-loop US-02): tab titles sent to the panel must
// never fall back to the raw tab URL — a URL carrying userinfo credentials
// or query tokens would leak into a rendered label the moment the adjacent
// URL span is cleaned up. listCurrentWindowTabs must route through
// safeTabLabel, which reduces a URL to its origin and never throws.
const serviceWorkerJs = await readFile(path.join(extensionRoot, "service-worker.js"), "utf8");
assert.ok(
  serviceWorkerJs.includes("title: safeTabLabel(tab.title, tab.url)"),
  "service-worker.js must build listCurrentWindowTabs titles with safeTabLabel (project-continuity-loop US-02, Q17)."
);
assert.ok(
  !/title:\s*tab\.title\s*\|\|/.test(serviceWorkerJs),
  "service-worker.js must not fall back to a raw tab URL for a title (project-continuity-loop US-02, Q17)."
);

for (const sourceFile of [
  "apps/extension/service-worker.js",
  "apps/extension/sidepanel.js",
  "apps/extension/threads.js",
  "apps/extension/hud.js",
  "apps/extension/hud-inject.js",
  "apps/extension/page-chat.js",
  "apps/extension/newtab.js",
  "apps/runtime/bin/dunton-runtime-host.mjs",
  "apps/runtime/scripts/install-native-host.mjs",
  "apps/runtime/scripts/selftest.mjs",
  "packages/installer/src/extension-identity.js",
  "packages/installer/src/native-host-installer.js",
  "packages/protocol/src/runtime-protocol.js",
  "packages/project-store/src/portable-project-store.js",
  "packages/runtime-core/src/runtime-service.js",
  "packages/runtime-core/src/thread-service.js",
  "packages/runtime-core/src/model-providers.js",
  "packages/runtime-core/src/connections.js",
  "packages/workshop-core/src/workshop-blueprint.js"
]) {
  const result = spawnSync(process.execPath, ["--check", path.join(repositoryRoot, sourceFile)], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr || `Syntax check failed for ${sourceFile}`);
}

process.stdout.write("Dunton MVP static checks passed.\n");
