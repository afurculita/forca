// Runs real-usage probes against installed competitors. One launch per competitor: page probes
// (a real page, a real feature call), then CLI probes, then a read of the app's menu bar.
// Results: pass/fail (the feature was used), present/absent (menu bar), error, skipped (+ reason).
import { existsSync } from "node:fs";
import { mkdir, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { dataDir, repositoryRoot } from "./catalog.mjs";
import { AccessibilityDenied, appExecutable, bundleIdOf, launchBidi, launchChromium, launchRawCdp, launchSafari, newProfileDir, pidOf, readMenus, run, stopProcessGroup } from "./drivers.mjs";
import { spawn } from "node:child_process";

const probeTimeoutMs = 90000;
const pageDrivers = ["chromium", "bidi", "safari"];

// Profiles you signed into once with `npm run competitors -- login <id>`. Never your everyday profile.
export const testProfileDir = (competitorId) => path.join(os.homedir(), "Library/Application Support/Dunton Competitors", competitorId);

export async function loadProbes() {
  const probesDir = path.join(dataDir, "probes");
  const files = (await readdir(probesDir)).filter((file) => file.endsWith(".mjs")).sort();
  return Promise.all(files.map(async (file) => ({ file, ...(await import(pathToFileURL(path.join(probesDir, file)))).default })));
}

const withTimeout = (promise, ms, what) => Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error(`${what} timed out after ${ms / 1000}s`)), ms))]);

function selectProbes(competitor, probes, options) {
  const chosen = [];
  const skipped = [];
  const loggedIn = existsSync(testProfileDir(competitor.id));
  for (const probe of probes) {
    if (probe.appliesTo && !probe.appliesTo.includes(competitor.id)) continue;
    const usable = probe.kind === "cli" ? competitor.drivers.includes("cli") : competitor.drivers.some((driver) => pageDrivers.includes(driver));
    if (!usable) continue;
    if (probe.costly && !options.costly) skipped.push([probe, "costly: run with --costly"]);
    else if (probe.needsLogin && !loggedIn) skipped.push([probe, `needs a test account: npm run competitors -- login ${competitor.id}`]);
    else chosen.push(probe);
  }
  return { chosen, skipped };
}

async function launch(competitor, { menusOnly = false } = {}) {
  const driver = menusOnly ? null : competitor.drivers.find((name) => pageDrivers.includes(name));
  const profile = existsSync(testProfileDir(competitor.id)) ? testProfileDir(competitor.id) : await newProfileDir(competitor.id);
  const temporary = profile !== testProfileDir(competitor.id) ? profile : null;
  let launched;
  if (competitor.launch?.playwrightChromium) {
    const extension = path.join(repositoryRoot, competitor.launch.extension);
    launched = await launchChromium({ binary: chromium.executablePath(), userDataDir: profile, extraArgs: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`] });
  } else if (driver === "chromium" && competitor.rawCdp) launched = await launchRawCdp({ binary: appExecutable(competitor.app), userDataDir: profile });
  else if (driver === "chromium") launched = await launchChromium({ binary: appExecutable(competitor.app), userDataDir: profile });
  else if (driver === "bidi") launched = await launchBidi({ binary: appExecutable(competitor.app), profileDir: profile });
  else if (driver === "safari") {
    launched = await launchSafari();
    launched.pid = (await pidOf("Safari")) ?? launched.pid;
  } else {
    // Menus only: start the app bare (with a throwaway Chromium profile when it is a Chromium fork).
    const args = competitor.chromiumProfile || competitor.drivers.includes("chromium") ? [`--user-data-dir=${profile}`, "--no-first-run"] : [];
    const child = spawn(appExecutable(competitor.app), args, { detached: true, stdio: "ignore" });
    launched = { pid: child.pid, session: null, close: () => stopProcessGroup(child.pid) };
  }
  return { ...launched, close: async () => { await launched.close(); if (temporary) await rm(temporary, { recursive: true, force: true }); } };
}

export async function probeCompetitor({ competitor, probes, features, options }) {
  const results = {};
  const notes = [];
  if (competitor.app && !existsSync(competitor.app)) return { status: `not installed at ${competitor.app}`, results, menus: null, notes };
  const { chosen, skipped } = selectProbes(competitor, probes, options);
  const record = (probe, result) => {
    for (const featureId of probe.features) results[featureId] = { ...result, evidence: probe.kind, probe: probe.file, at: options.date };
  };
  for (const [probe, reason] of skipped) record(probe, { result: "skipped", detail: reason });
  const wantsMenus = competitor.drivers.includes("menus") && options.menus !== false;
  if (chosen.length === 0 && !wantsMenus) return { status: "nothing to probe", results, menus: null, notes };

  const evidenceDir = path.join(dataDir, "evidence", options.date, competitor.id);
  await mkdir(evidenceDir, { recursive: true });
  let launched;
  try {
    launched = await withTimeout(launch(competitor), 120000, "launch");
  } catch (error) {
    for (const probe of chosen) record(probe, { result: "error", detail: `launch failed: ${error.message}` });
    if (!wantsMenus || competitor.launch) return { status: `launch failed: ${error.message}`, results, menus: null, notes };
    // The page driver could not attach; the menu bar is still worth reading.
    notes.push(`page probes could not attach (${error.message}); read menus from a plain launch`);
    chosen.length = 0;
    launched = await launch(competitor, { menusOnly: true });
  }
  let menus = null;
  try {
    for (const probe of chosen) {
      try {
        const context = { competitor, session: launched.session, exec: (command, args, runOptions) => run(command, args, runOptions) };
        if (probe.kind === "page" && !launched.session) throw new Error("no page session for this app");
        const outcome = await withTimeout(probe.run(context), probe.timeoutMs ?? probeTimeoutMs, probe.file);
        record(probe, outcome);
        if (probe.kind === "page") await launched.session.screenshot(path.join(evidenceDir, `${probe.file.replace(/\.mjs$/, "")}.png`)).catch(() => {});
      } catch (error) {
        record(probe, { result: "error", detail: error.message.split("\n")[0] });
      }
    }
    if (wantsMenus) {
      try {
        menus = await readMenus(launched.pid, competitor.app ? bundleIdOf(competitor.app) : null);
        for (const feature of features.features) {
          if (!feature.menuPattern) continue;
          const pattern = new RegExp(feature.menuPattern, "i");
          const item = menus.find((title) => pattern.test(title.split(" > ").slice(1).join(" > ")));
          // A real probe result outranks a menu read for the same feature.
          if (results[feature.id] && results[feature.id].evidence !== "menu") continue;
          results[feature.id] = item ? { result: "present", detail: item, evidence: "menu", at: options.date } : { result: "absent", evidence: "menu", at: options.date };
        }
      } catch (error) {
        notes.push(error instanceof AccessibilityDenied ? "menus skipped: grant Accessibility to the app running node (System Settings → Privacy & Security → Accessibility)" : `menus failed: ${error.message}`);
      }
    }
  } finally {
    await launched.close();
  }
  return { status: "probed", results, menus, notes };
}
