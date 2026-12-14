// "What changed since the last check": installed and published versions, new release-note
// entries, new or removed menu items. Collection does I/O; diffing and merging are pure so
// tests can pin down what counts as news.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { readSource, sourceKey } from "./feeds.mjs";

const seenLimit = 800;

export function appVersion(appPath) {
  const plist = path.join(appPath, "Contents/Info.plist");
  if (!existsSync(plist)) return null;
  return execFileSync("plutil", ["-extract", "CFBundleShortVersionString", "raw", "-o", "-", plist], { encoding: "utf8" }).trim();
}

// "v1.98.60 (Chromium 156.0…)" → "1.98.60"; "Safari 27.1" → "27.1".
export const versionIn = (title) => title.match(/\d+(?:\.\d+)+[a-z]?/i)?.[0] ?? null;

// Vendors format the same version differently: Brave's app says 152.1.94.119 for release 1.94.119.
export function versionsMatch(installed, published) {
  return installed === published || installed.endsWith(`.${published}`) || published.endsWith(`.${installed}`);
}

export async function collectCompetitor(competitor) {
  const collected = { installed: competitor.app ? appVersion(competitor.app) : null, latest: null, sources: {}, errors: [] };
  for (const source of competitor.sources) {
    try {
      const entries = await readSource(source);
      collected.sources[sourceKey(source)] = entries;
      // Sparkle often appends the build: "1.170.0 (89123)".
      if (source.versions && !collected.latest && entries[0]) collected.latest = versionIn(entries[0].version ?? entries[0].title);
    } catch (error) {
      collected.errors.push(`${sourceKey(source)}: ${error.message}`);
    }
  }
  return collected;
}

// previous = the competitor's snapshot record (or undefined on the first run).
// A source seen for the first time is a baseline: its entries are recorded, not reported,
// so the first report is not flooded with years of old release notes.
export function diffCompetitor(previous, collected) {
  const changes = { installed: null, latest: null, newEntries: [], baselineSources: [], errors: collected.errors };
  if (previous?.installed && collected.installed && previous.installed !== collected.installed) {
    changes.installed = { from: previous.installed, to: collected.installed };
  }
  if (previous?.latest && collected.latest && previous.latest !== collected.latest) {
    changes.latest = { from: previous.latest, to: collected.latest };
  }
  for (const [key, entries] of Object.entries(collected.sources)) {
    const seen = previous?.seen?.[key];
    if (!seen) {
      changes.baselineSources.push(key);
      continue;
    }
    const seenIds = new Set(seen);
    for (const entry of entries) if (!seenIds.has(entry.id)) changes.newEntries.push({ source: key, ...entry });
  }
  return changes;
}

// Seen ids are kept even after they drop off a feed, so an entry that flickers in and out
// is reported once. A source that failed this run keeps its old ids untouched.
export function mergeSnapshot(previous = {}, collected, checkedAt) {
  const seen = { ...previous.seen };
  for (const [key, entries] of Object.entries(collected.sources)) {
    seen[key] = [...new Set([...entries.map((entry) => entry.id), ...(seen[key] ?? [])])].slice(0, seenLimit);
  }
  return {
    ...previous,
    installed: collected.installed ?? previous.installed ?? null,
    latest: collected.latest ?? previous.latest ?? null,
    checkedAt,
    seen,
  };
}

// What a check may mark as seen. When extraction was wanted but did not run (no key, API error),
// only first-time baselines are recorded, so the unprocessed entries come back next run.
export function recordable(collected, changes, extracted) {
  if (extracted) return collected;
  return { ...collected, sources: Object.fromEntries(changes.baselineSources.map((key) => [key, collected.sources[key]])) };
}

export function diffMenus(previousItems, currentItems) {
  if (!previousItems) return { added: [], removed: [], baseline: true };
  const before = new Set(previousItems);
  const after = new Set(currentItems);
  return {
    added: currentItems.filter((item) => !before.has(item)),
    removed: previousItems.filter((item) => !after.has(item)),
    baseline: false,
  };
}
