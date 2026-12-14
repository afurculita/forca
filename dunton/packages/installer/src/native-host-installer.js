import { chmod, mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { nativeMessagingOrigins, normalizeExtensionIds } from "./extension-identity.js";

export const NATIVE_HOST_NAME = "com.dunton.runtime";

/**
 * Native Messaging locations are browser-vendor conventions, not a Chromium
 * standard. Auto mode writes only to this maintained, explicitly recognized
 * list; it never guesses a path for arbitrary .app bundles.
 */
export const BROWSER_TARGETS = Object.freeze([
  target("chrome", "Google Chrome", ["Google Chrome.app"], ["Google", "Chrome"], ["google-chrome"]),
  target("chrome-beta", "Google Chrome Beta", ["Google Chrome Beta.app"], ["Google", "Chrome Beta"], ["google-chrome-beta"]),
  target("chrome-canary", "Google Chrome Canary", ["Google Chrome Canary.app"], ["Google", "Chrome Canary"], ["google-chrome-canary"]),
  target("chrome-for-testing", "Google Chrome for Testing", ["Google Chrome for Testing.app"], ["Google", "ChromeForTesting"], ["google-chrome-for-testing"]),
  target("chromium", "Chromium", ["Chromium.app"], ["Chromium"], ["chromium"]),
  target("arc", "Arc", ["Arc.app"], ["Arc", "User Data"], [], "host-proven"),
  target("dia", "Dia", ["Dia.app"], ["Dia", "User Data"], [], "experimental"),
  target("edge", "Microsoft Edge", ["Microsoft Edge.app"], ["Microsoft Edge"], ["microsoft-edge"]),
  target("edge-beta", "Microsoft Edge Beta", ["Microsoft Edge Beta.app"], ["Microsoft Edge Beta"], ["microsoft-edge-beta"]),
  target("edge-canary", "Microsoft Edge Canary", ["Microsoft Edge Canary.app"], ["Microsoft Edge Canary"], ["microsoft-edge-canary"]),
  target("brave", "Brave Browser", ["Brave Browser.app"], ["BraveSoftware", "Brave-Browser"], ["BraveSoftware", "Brave-Browser"]),
  target("vivaldi", "Vivaldi", ["Vivaldi.app"], ["Vivaldi"], ["vivaldi"])
]);

const TARGET_BY_KEY = new Map(BROWSER_TARGETS.map((browser) => [browser.key, browser]));

export async function discoverSupportedBrowsers({
  platform = process.platform,
  homeDirectory,
  applicationRoots = defaultApplicationRoots(homeDirectory)
} = {}) {
  if (!homeDirectory) throw new Error("A home directory is required to discover browsers.");

  if (platform === "darwin") {
    const discovered = [];
    for (const browser of BROWSER_TARGETS) {
      const appPath = await firstInstalledApplication(browser.applicationNames, applicationRoots);
      if (appPath) discovered.push({ ...browser, appPath });
    }
    return discovered;
  }

  if (platform === "linux") {
    const discovered = [];
    for (const browser of BROWSER_TARGETS) {
      if (!browser.linuxDirectoryParts.length) continue;
      const configurationDirectory = path.join(homeDirectory, ".config", ...browser.linuxDirectoryParts);
      if (await isDirectory(configurationDirectory)) discovered.push({ ...browser, configurationDirectory });
    }
    return discovered;
  }

  throw new Error("Native-host discovery currently supports macOS and Linux.");
}

export function resolveBrowserTargets(selection, discovered = []) {
  if (selection === "auto" || selection === "all") return discovered;
  const keys = String(selection || "chrome").split(",").map((value) => value.trim()).filter(Boolean);
  if (!keys.length) throw new Error("Choose at least one browser target.");
  return keys.map((key) => {
    const target = TARGET_BY_KEY.get(key);
    if (!target) throw new Error(`Unsupported browser target: ${key}. Use --list-browsers to see detected supported browsers.`);
    return target;
  });
}

export async function installNativeHost({
  platform = process.platform,
  homeDirectory,
  repositoryRoot,
  nodePath,
  browserTargets,
  extensionIds,
  dryRun = false,
  force = false
}) {
  if (!homeDirectory || !repositoryRoot || !nodePath) throw new Error("Missing native-host installation context.");
  if (!browserTargets?.length) throw new Error("No recognized Chromium browser was found.");

  const normalizedIds = normalizeExtensionIds(extensionIds);
  const installRoot = path.join(homeDirectory, ".dunton", "native-host");
  const wrapperPath = path.join(installRoot, "dunton-runtime-host");
  const hostModule = path.join(repositoryRoot, "apps", "runtime", "bin", "dunton-runtime-host.mjs");
  const manifest = {
    name: NATIVE_HOST_NAME,
    description: "Dunton local-first Project Runtime",
    path: wrapperPath,
    type: "stdio",
    allowed_origins: nativeMessagingOrigins(normalizedIds)
  };
  const registrations = browserTargets.map((browser) => ({
    browser,
    manifestPath: path.join(nativeHostDirectory(browser, { platform, homeDirectory }), `${NATIVE_HOST_NAME}.json`)
  }));
  for (const registration of registrations) {
    registration.disposition = await existingRegistrationDisposition(registration.manifestPath, wrapperPath);
  }
  const conflicts = registrations.filter((registration) => registration.disposition === "conflict");
  if (conflicts.length && !force) {
    throw new Error(`Refusing to replace a non-Dunton host manifest: ${conflicts.map((registration) => registration.manifestPath).join(", ")}. Re-run with --force only after reviewing those files.`);
  }

  if (!dryRun) {
    await mkdir(installRoot, { recursive: true });
    await writeAtomic(wrapperPath, `#!/bin/sh\nexec ${shellQuote(nodePath)} ${shellQuote(hostModule)}\n`);
    await chmod(wrapperPath, 0o755);
    for (const registration of registrations) {
      await mkdir(path.dirname(registration.manifestPath), { recursive: true });
      await writeAtomic(registration.manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    }
  }

  return { manifest, wrapperPath, registrations, extensionIds: normalizedIds, dryRun };
}

export function nativeHostDirectory(browser, { platform, homeDirectory }) {
  if (platform === "darwin") {
    return path.join(homeDirectory, "Library", "Application Support", ...browser.macosDirectoryParts, "NativeMessagingHosts");
  }
  if (platform === "linux") {
    if (!browser.linuxDirectoryParts.length) {
      throw new Error(`${browser.name} does not have a configured Linux Native Messaging location.`);
    }
    return path.join(homeDirectory, ".config", ...browser.linuxDirectoryParts, "NativeMessagingHosts");
  }
  throw new Error("Native-host installation currently supports macOS and Linux.");
}

function target(key, name, applicationNames, macosDirectoryParts, linuxDirectoryParts, hostStatus = "known") {
  return Object.freeze({ key, name, applicationNames, macosDirectoryParts, linuxDirectoryParts, hostStatus });
}

function defaultApplicationRoots(homeDirectory) {
  return ["/Applications", path.join(homeDirectory, "Applications")];
}

async function firstInstalledApplication(applicationNames, applicationRoots) {
  for (const root of applicationRoots) {
    for (const applicationName of applicationNames) {
      const candidate = path.join(root, applicationName);
      if (await isDirectory(candidate)) return candidate;
    }
  }
  return null;
}

async function isDirectory(candidate) {
  try {
    return (await stat(candidate)).isDirectory();
  } catch {
    return false;
  }
}

async function existingRegistrationDisposition(manifestPath, wrapperPath) {
  try {
    const existing = JSON.parse(await readFile(manifestPath, "utf8"));
    if (existing?.name === NATIVE_HOST_NAME && existing?.path === wrapperPath) return "update";
    return "conflict";
  } catch (error) {
    if (error?.code === "ENOENT") return "new";
    return "conflict";
  }
}

async function writeAtomic(targetPath, contents) {
  const temporaryPath = `${targetPath}.${randomUUID()}.tmp`;
  await writeFile(temporaryPath, contents, "utf8");
  await rename(temporaryPath, targetPath);
}

function shellQuote(value) {
  return `'${value.replace(/'/g, "'\\\"'\\\"'")}'`;
}
