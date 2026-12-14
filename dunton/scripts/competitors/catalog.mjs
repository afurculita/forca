// The tracker's data: who we track (competitors.json), what features exist (features.json),
// what we saw last time (snapshot.json), and features Claude proposed that wait for review
// (proposals.json). Everything durable lives in competitors/ and is committed.
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const dataDir = path.join(repositoryRoot, "competitors");

export const categories = [
  "tabs-and-windows", "spaces-and-profiles", "navigation-and-search", "ai-chat", "ai-agent", "ai-memory",
  "automation", "privacy-and-blocking", "media-and-drm", "reading-and-capture", "sync-and-portability",
  "developer-and-extensions", "notes-and-library", "sharing-and-collaboration", "platform-and-distribution",
  "ui-and-accessibility", "integrations",
];
// has = shipped; planned = queue, ADR, RFC or charter; wont = excluded on purpose; gap = nobody decided yet.
export const duntonStatuses = ["has", "planned", "wont", "gap"];
export const claimStatuses = ["ga", "beta", "plan-gated", "regional", "announced", "deprecated"];
// pass/fail come from a real use of the feature; present/absent from the app's menu bar.
export const probeResults = ["pass", "fail", "present", "absent", "error", "skipped"];

function readJson(name, fallback) {
  const file = path.join(dataDir, name);
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : fallback;
}

export function writeJson(name, value) {
  writeFileSync(path.join(dataDir, name), `${JSON.stringify(value, null, 2)}\n`);
}

export const loadCompetitors = () => readJson("competitors.json", { competitors: [] }).competitors;
export const loadFeatures = () => readJson("features.json", { features: [] });
export const loadSnapshot = () => readJson("snapshot.json", { checkedAt: null, competitors: {} });
export const loadProposals = () => readJson("proposals.json", { proposals: [] });

// Returns a list of problems; empty means the data is consistent. Tests and `validate` both use it.
export function validateData({ competitors, features, probeFeatureIds = [] }) {
  const problems = [];
  const competitorIds = new Set(competitors.map((competitor) => competitor.id));
  if (competitorIds.size !== competitors.length) problems.push("competitors.json has duplicate ids");
  const featureIds = new Set();
  for (const feature of features.features) {
    const where = `feature ${feature.id}`;
    if (featureIds.has(feature.id)) problems.push(`${where}: duplicate id`);
    featureIds.add(feature.id);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(feature.id)) problems.push(`${where}: id must be kebab-case`);
    if (!categories.includes(feature.category)) problems.push(`${where}: unknown category ${feature.category}`);
    if (!duntonStatuses.includes(feature.dunton?.status)) problems.push(`${where}: dunton.status must be one of ${duntonStatuses.join(", ")}`);
    if (feature.menuPattern) {
      try {
        new RegExp(feature.menuPattern, "i");
      } catch {
        problems.push(`${where}: menuPattern does not compile`);
      }
    }
    for (const [competitorId, claim] of Object.entries(feature.competitors ?? {})) {
      if (!competitorIds.has(competitorId)) problems.push(`${where}: unknown competitor ${competitorId}`);
      if (!claimStatuses.includes(claim.claim)) problems.push(`${where}/${competitorId}: unknown claim ${claim.claim}`);
    }
  }
  for (const id of probeFeatureIds) if (!featureIds.has(id)) problems.push(`probe targets unknown feature ${id}`);
  return problems;
}

export function assertValid(data) {
  const problems = validateData(data);
  assert.deepEqual(problems, [], `competitor data is inconsistent:\n${problems.join("\n")}`);
}
