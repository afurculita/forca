#!/usr/bin/env node

import { chmod, mkdir, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import process from "node:process";

const HOST_NAME = "com.dunton.runtime";
const argumentsByName = parseArguments(process.argv.slice(2));

if (argumentsByName.help || !argumentsByName["extension-id"]) {
  printUsage();
  process.exit(argumentsByName.help ? 0 : 1);
}

const extensionId = argumentsByName["extension-id"];
if (!/^[a-p]{32}$/.test(extensionId)) {
  throw new Error("--extension-id must be the 32-character Chrome extension ID shown in chrome://extensions.");
}

const browser = argumentsByName.browser || "chrome";
if (!["chrome", "arc", "both"].includes(browser)) {
  throw new Error("--browser must be chrome, arc, or both.");
}
if (!["darwin", "linux"].includes(process.platform)) {
  throw new Error("The MVP installer currently supports macOS and Linux. Add a Windows wrapper before installing there.");
}

const repositoryRoot = path.resolve(import.meta.dirname, "../../..");
const hostModule = path.join(repositoryRoot, "apps", "runtime", "bin", "dunton-runtime-host.mjs");
const installRoot = path.join(os.homedir(), ".dunton", "native-host");
const wrapperPath = path.join(installRoot, "dunton-runtime-host");
const manifest = {
  name: HOST_NAME,
  description: "Dunton local-first Project Runtime",
  path: wrapperPath,
  type: "stdio",
  allowed_origins: [`chrome-extension://${extensionId}/`]
};

await mkdir(installRoot, { recursive: true });
await writeFile(wrapperPath, `#!/bin/sh\nexec ${shellQuote(process.execPath)} ${shellQuote(hostModule)}\n`, "utf8");
await chmod(wrapperPath, 0o755);

for (const manifestDirectory of manifestDirectories(browser)) {
  await mkdir(manifestDirectory, { recursive: true });
  await writeFile(path.join(manifestDirectory, `${HOST_NAME}.json`), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  process.stdout.write(`Installed ${HOST_NAME} for ${manifestDirectory}\n`);
}

process.stdout.write("Reload the unpacked Dunton extension, then open its side panel.\n");

function manifestDirectories(selectedBrowser) {
  const home = os.homedir();
  const directories = [];
  if (selectedBrowser === "chrome" || selectedBrowser === "both") {
    directories.push(
      process.platform === "darwin"
        ? path.join(home, "Library", "Application Support", "Google", "Chrome", "NativeMessagingHosts")
        : path.join(home, ".config", "google-chrome", "NativeMessagingHosts")
    );
  }
  if (selectedBrowser === "arc" || selectedBrowser === "both") {
    if (process.platform !== "darwin") {
      throw new Error("Arc Native Messaging installation is currently macOS-only.");
    }
    directories.push(path.join(home, "Library", "Application Support", "Arc", "User Data", "NativeMessagingHosts"));
  }
  return directories;
}

function parseArguments(values) {
  const result = {};
  for (let index = 0; index < values.length; index += 1) {
    const value = values[index];
    if (value === "--help" || value === "-h") {
      result.help = true;
      continue;
    }
    if (!value.startsWith("--")) throw new Error(`Unexpected argument: ${value}`);
    const key = value.slice(2);
    const next = values[index + 1];
    if (!next || next.startsWith("--")) throw new Error(`Missing value for ${value}`);
    result[key] = next;
    index += 1;
  }
  return result;
}

function shellQuote(value) {
  return `'${value.replace(/'/g, "'\\\"'\\\"'")}'`;
}

function printUsage() {
  process.stdout.write(`Usage:\n  node apps/runtime/scripts/install-native-host.mjs --extension-id <Chrome extension ID> [--browser chrome|arc|both]\n`);
}
