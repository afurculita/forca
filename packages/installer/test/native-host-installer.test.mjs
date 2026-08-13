import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { discoverSupportedBrowsers, installNativeHost, resolveBrowserTargets } from "../src/native-host-installer.js";

test("auto discovery registers only recognized installed macOS browser bundles", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "dunton-browser-discovery-"));
  const applications = path.join(root, "Applications");
  await mkdir(path.join(applications, "Google Chrome.app"), { recursive: true });
  await mkdir(path.join(applications, "Arc.app"), { recursive: true });
  await mkdir(path.join(applications, "Unknown Chromium.app"), { recursive: true });

  const browsers = await discoverSupportedBrowsers({
    platform: "darwin",
    homeDirectory: root,
    applicationRoots: [applications]
  });

  assert.deepEqual(browsers.map((browser) => browser.key), ["chrome", "arc"]);
  assert.deepEqual(resolveBrowserTargets("auto", browsers).map((browser) => browser.key), ["chrome", "arc"]);
});

test("dry-run reports registrations without creating a host manifest", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "dunton-browser-install-"));
  const repositoryRoot = path.resolve(import.meta.dirname, "../../..");
  const [chrome] = resolveBrowserTargets("chrome");
  const result = await installNativeHost({
    platform: "darwin",
    homeDirectory: root,
    repositoryRoot,
    nodePath: process.execPath,
    browserTargets: [chrome],
    extensionIds: ["ofibbafcmgflgggjaaejeboaigmljjkh"],
    dryRun: true
  });

  await assert.rejects(stat(result.registrations[0].manifestPath));
  assert.equal(result.registrations[0].browser.name, "Google Chrome");
});

test("writes one narrow native host manifest for each selected browser", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "dunton-browser-install-"));
  const repositoryRoot = path.resolve(import.meta.dirname, "../../..");
  const [chrome, arc] = resolveBrowserTargets("chrome,arc");
  const result = await installNativeHost({
    platform: "darwin",
    homeDirectory: root,
    repositoryRoot,
    nodePath: process.execPath,
    browserTargets: [chrome, arc],
    extensionIds: ["ofibbafcmgflgggjaaejeboaigmljjkh", "geclelioiijgfadlgjjndhbfnimbbhej"]
  });

  const manifest = JSON.parse(await readFile(result.registrations[1].manifestPath, "utf8"));
  assert.deepEqual(manifest.allowed_origins, [
    "chrome-extension://ofibbafcmgflgggjaaejeboaigmljjkh/",
    "chrome-extension://geclelioiijgfadlgjjndhbfnimbbhej/"
  ]);
  assert.equal((await stat(result.wrapperPath)).mode & 0o111, 0o111);
});
