#!/usr/bin/env node

import { readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { extensionIdFromManifestKey, normalizeExtensionIds } from "../../../packages/installer/src/extension-identity.js";
import { discoverSupportedBrowsers, installNativeHost, resolveBrowserTargets } from "../../../packages/installer/src/native-host-installer.js";

const argumentsByName = parseArguments(process.argv.slice(2));
const repositoryRoot = path.resolve(import.meta.dirname, "../../..");
const homeDirectory = os.homedir();

if (argumentsByName.help) {
  printUsage();
  process.exit(0);
}

const discoveredBrowsers = await discoverSupportedBrowsers({ homeDirectory });
if (argumentsByName["list-browsers"]) {
  printDetectedBrowsers(discoveredBrowsers);
  process.exit(0);
}

const requestedBrowserSelection = argumentsByName.browser || "auto";
const browserSelection = requestedBrowserSelection === "both" ? "chrome,arc" : requestedBrowserSelection;
const browserTargets = resolveBrowserTargets(browserSelection, discoveredBrowsers);
const extensionIds = await resolveExtensionIds(argumentsByName, repositoryRoot);
const result = await installNativeHost({
  homeDirectory,
  repositoryRoot,
  nodePath: process.execPath,
  browserTargets,
  extensionIds,
  dryRun: Boolean(argumentsByName["dry-run"]),
  force: Boolean(argumentsByName.force)
});

printResult(result);

function parseArguments(values) {
  const result = { "allow-extension-id": [] };
  for (let index = 0; index < values.length; index += 1) {
    const value = values[index];
    if (value === "--help" || value === "-h") {
      result.help = true;
      continue;
    }
    if (["--dry-run", "--force", "--list-browsers"].includes(value)) {
      result[value.slice(2)] = true;
      continue;
    }
    if (!value.startsWith("--")) throw new Error(`Unexpected argument: ${value}`);
    const key = value.slice(2);
    const next = values[index + 1];
    if (!next || next.startsWith("--")) throw new Error(`Missing value for ${value}`);
    if (key === "allow-extension-id") result[key].push(next);
    else result[key] = next;
    index += 1;
  }
  return result;
}

async function resolveExtensionIds(values, root) {
  const requested = values["extension-id"] || "auto";
  const automaticId = requested === "auto" ? await stableDevelopmentExtensionId(root) : null;
  return normalizeExtensionIds([
    ...(automaticId ? [automaticId] : [requested]),
    ...values["allow-extension-id"]
  ]);
}

async function stableDevelopmentExtensionId(root) {
  const manifestPath = path.join(root, "apps", "extension", "manifest.json");
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  return extensionIdFromManifestKey(manifest.key);
}

function printDetectedBrowsers(browsers) {
  if (!browsers.length) {
    process.stdout.write("No recognized Chromium browsers were found in /Applications or ~/Applications.\n");
    return;
  }
  process.stdout.write("Recognized installed Chromium browsers:\n");
  for (const browser of browsers) {
    const status = browser.hostStatus === "experimental" ? " · experimental host path" : "";
    process.stdout.write(`- ${browser.key}: ${browser.name}${status}\n`);
  }
}

function printResult(result) {
  const verb = result.dryRun ? "Would register" : "Registered";
  const ids = result.extensionIds.join(", ");
  for (const registration of result.registrations) {
    const experimental = registration.browser.hostStatus === "experimental" ? " (experimental browser target)" : "";
    process.stdout.write(`${verb} ${registration.browser.name}${experimental}\n  ${registration.manifestPath}\n  ${registration.disposition}\n`);
  }
  process.stdout.write(`${result.dryRun ? "Would allow" : "Allowed"} extension ID${result.extensionIds.length === 1 ? "" : "s"}: ${ids}\n`);
  process.stdout.write(`${result.dryRun ? "Would use" : "Using"} local Runtime wrapper: ${result.wrapperPath}\n`);
  if (result.dryRun) {
    process.stdout.write("Dry run only: no host manifests or wrapper were written.\n");
    return;
  }
  process.stdout.write("Native Messaging registration is complete. Reload or re-add the unpacked extension in each browser; this does not install the extension or guarantee its side-panel UI in every Chromium browser.\n");
}

function printUsage() {
  process.stdout.write(`Usage:
  node apps/runtime/scripts/install-native-host.mjs [options]

Options:
  --browser <auto|browser[,browser...]>  Auto-detect recognized installed browsers (default: auto).
  --extension-id <auto|id[,id...]>       Allow the pinned Dunton development ID (default: auto), or exact release IDs.
  --allow-extension-id <id[,id...]>      Add a legacy/store ID during a migration; repeatable.
  --dry-run                              Report the wrapper and host-manifest files without writing them.
  --list-browsers                        List recognized installed browser bundles and exit.
  --force                                Replace a conflicting com.dunton.runtime manifest after review.

Recognized browser targets include chrome, chrome-beta, chrome-canary,
chrome-for-testing, chromium, arc, dia (experimental), edge, edge-beta,
edge-canary, brave, and vivaldi. The legacy alias --browser both means chrome,arc.

Examples:
  node apps/runtime/scripts/install-native-host.mjs --browser auto --dry-run
  node apps/runtime/scripts/install-native-host.mjs --browser auto
  node apps/runtime/scripts/install-native-host.mjs --browser chrome --extension-id abcdefghijklmnopabcdefghijklmnop
`);
}
