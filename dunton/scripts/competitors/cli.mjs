// npm run competitors -- <command>. See competitors/README.md for what each command does.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { dataDir, loadCompetitors, loadFeatures, loadProposals, loadSnapshot, repositoryRoot, validateData, writeJson } from "./catalog.mjs";
import { collectCompetitor, diffCompetitor, diffMenus, mergeSnapshot, recordable, versionsMatch } from "./changes.mjs";
import { appExecutable, run } from "./drivers.mjs";
import { anthropicKey, applyExtraction, extractFeatures, itemsForExtraction } from "./extract.mjs";
import { writeParity } from "./parity.mjs";
import { loadProbes, probeCompetitor, testProfileDir } from "./probe.mjs";
import { renderReport } from "./report.mjs";

const [command = "help", ...rest] = process.argv.slice(2);
const flags = new Set(rest.filter((arg) => arg.startsWith("--")));
const valueOf = (flag) => (rest.includes(flag) ? rest[rest.indexOf(flag) + 1] : null);
const positional = rest.filter((arg, index) => !arg.startsWith("--") && !rest[index - 1]?.match(/^--(as|dunton)$/));
const today = new Date().toISOString().slice(0, 10);
const log = (line) => process.stdout.write(`${line}\n`);

function selectCompetitors(ids) {
  const competitors = loadCompetitors();
  const unknown = ids.filter((id) => !competitors.some((competitor) => competitor.id === id));
  if (unknown.length) throw new Error(`unknown competitor id(s): ${unknown.join(", ")}`);
  return ids.length ? competitors.filter((competitor) => ids.includes(competitor.id)) : competitors;
}

async function check({ ids, extract }) {
  const features = loadFeatures();
  const snapshot = loadSnapshot();
  const proposals = loadProposals();
  const warnings = [];
  const canExtract = extract && Boolean(anthropicKey());
  if (extract && !canExtract) warnings.push("Feature extraction skipped: no Anthropic credentials. Set ANTHROPIC_API_KEY or `security add-generic-password -s dunton-competitors-anthropic -a \"$USER\" -w <key>`. New entries stay unseen so the next run extracts them.");
  const sections = [];
  for (const competitor of selectCompetitors(ids).filter((candidate) => !candidate.self)) {
    log(`check ${competitor.id}`);
    const previous = snapshot.competitors[competitor.id];
    const collected = await collectCompetitor(competitor);
    const changes = diffCompetitor(previous, collected);
    const section = { id: competitor.id, name: competitor.name, installed: collected.installed, changes, newEntries: changes.newEntries, notes: [] };
    if (competitor.app && !collected.installed) section.notes.push(`not installed at ${competitor.app}`);
    if (collected.installed && collected.latest && !versionsMatch(collected.installed, collected.latest)) section.updateAvailable = { installed: collected.installed, latest: collected.latest };
    let extracted = !extract || changes.newEntries.length === 0;
    if (canExtract && changes.newEntries.length) {
      try {
        const items = itemsForExtraction(changes.newEntries);
        const { result, skippedItems } = await extractFeatures({ competitor, items, features });
        Object.assign(section, applyExtraction({ features, proposals, competitorId: competitor.id, items, result, date: today }));
        if (skippedItems) section.notes.push(`${skippedItems} item(s) were over the request size limit and not sent to Claude`);
        extracted = true;
      } catch (error) {
        warnings.push(`${competitor.name}: extraction failed (${error.message}); its new entries stay unseen and are retried next run.`);
      }
    }
    snapshot.competitors[competitor.id] = mergeSnapshot(previous, recordable(collected, changes, extracted), today);
    sections.push(section);
  }
  snapshot.checkedAt = today;
  writeJson("snapshot.json", snapshot);
  writeJson("features.json", features);
  writeJson("proposals.json", proposals);
  return { sections, warnings };
}

async function probe({ ids, costly, menus }) {
  const features = loadFeatures();
  const snapshot = loadSnapshot();
  const probes = await loadProbes();
  const sections = [];
  const warnings = [];
  const menusDir = path.join(dataDir, "menus");
  mkdirSync(menusDir, { recursive: true });
  for (const competitor of selectCompetitors(ids)) {
    log(`probe ${competitor.id}`);
    const outcome = await probeCompetitor({ competitor, probes, features, options: { costly, menus, date: today } });
    const previous = snapshot.competitors[competitor.id] ?? {};
    const installed = previous.installed ?? null;
    const probeFlips = [];
    const merged = { ...previous.probes };
    for (const [featureId, result] of Object.entries(outcome.results)) {
      const before = merged[featureId];
      if (result.result === "skipped" && before && before.result !== "skipped") continue; // keep the last real answer
      if (before && before.result !== result.result && result.result !== "skipped") probeFlips.push({ featureId, from: before.result, to: result.result, detail: result.detail });
      merged[featureId] = { ...result, version: installed };
    }
    snapshot.competitors[competitor.id] = { ...previous, probes: merged, probedAt: today, probeStatus: outcome.status };
    const section = { id: competitor.id, name: competitor.name, installed, probeFlips, notes: [...outcome.notes] };
    if (outcome.status !== "probed") section.notes.push(`probes: ${outcome.status}`);
    if (outcome.menus) {
      const menuFile = path.join(menusDir, `${competitor.id}.txt`);
      const before = existsSync(menuFile) ? readFileSync(menuFile, "utf8").split("\n").filter(Boolean) : null;
      section.menuDiff = diffMenus(before, outcome.menus);
      writeFileSync(menuFile, `${outcome.menus.join("\n")}\n`);
    }
    const counts = {};
    for (const result of Object.values(outcome.results)) counts[result.result] = (counts[result.result] ?? 0) + 1;
    if (Object.keys(counts).length) section.probeSummary = Object.entries(counts).map(([result, count]) => `${count} ${result}`).join(", ");
    for (const [featureId, result] of Object.entries(outcome.results)) {
      if (result.evidence !== "menu" && ["pass", "fail", "error"].includes(result.result)) section.notes.push(`\`${featureId}\` ${result.result}: ${result.detail ?? ""}`);
    }
    if (outcome.notes.some((note) => note.startsWith("menus skipped"))) warnings.push(outcome.notes.find((note) => note.startsWith("menus skipped")));
    sections.push(section);
  }
  writeJson("snapshot.json", snapshot);
  return { sections, warnings: [...new Set(warnings)] };
}

function writeReport(kind, { sections, warnings }) {
  const reportsDir = path.join(dataDir, "reports");
  mkdirSync(reportsDir, { recursive: true });
  const file = path.join(reportsDir, kind === "weekly" ? `${today}.md` : `${today}-${kind}.md`);
  writeFileSync(file, renderReport({ date: today, kind, sections, warnings }));
  log(`report: ${path.relative(repositoryRoot, file)}`);
  return file;
}

function mergeSections(...results) {
  const byId = new Map();
  for (const { sections } of results) for (const section of sections) byId.set(section.id, { ...byId.get(section.id), ...section, notes: [...(byId.get(section.id)?.notes ?? []), ...(section.notes ?? [])] });
  return { sections: [...byId.values()], warnings: results.flatMap((result) => result.warnings) };
}

// TRACKER.md holds one machine-written line between these markers.
function updateTracker(line) {
  const trackerFile = path.join(repositoryRoot, "TRACKER.md");
  const tracker = readFileSync(trackerFile, "utf8");
  const pattern = /(<!-- competitors:latest -->\n)[\s\S]*?(\n<!-- \/competitors:latest -->)/;
  if (!pattern.test(tracker)) return log("TRACKER.md has no competitors:latest markers; not updated");
  writeFileSync(trackerFile, tracker.replace(pattern, `$1${line}$2`));
}

function parity() {
  const competitors = loadCompetitors();
  const matrix = writeParity({ competitors, features: loadFeatures(), snapshot: loadSnapshot(), date: today });
  log(`parity: ${matrix.length} features → competitors/PARITY.md, competitors/parity.html`);
  return matrix;
}

function importSeed() {
  const seedDir = path.join(repositoryRoot, ".work/competitors/seed");
  const catalogDir = path.join(repositoryRoot, ".work/competitors/catalog");
  const seeds = new Map();
  for (const file of readdirSync(seedDir).filter((name) => name.endsWith(".json"))) {
    const seed = JSON.parse(readFileSync(path.join(seedDir, file), "utf8"));
    seeds.set(seed.competitor, { sources: new Map(seed.sources.map((source) => [source.id, source.url])), features: new Map(seed.features.map((feature) => [feature.name, feature])) });
  }
  const relative = (url) => (url?.startsWith(repositoryRoot) ? path.relative(repositoryRoot, url) : url);
  const existing = new Map(loadFeatures().features.map((feature) => [feature.id, feature]));
  const features = [];
  for (const file of readdirSync(catalogDir).filter((name) => name.endsWith(".json"))) {
    for (const canonical of JSON.parse(readFileSync(path.join(catalogDir, file), "utf8")).features) {
      const competitors = {};
      for (const member of canonical.members) {
        const seedFeature = seeds.get(member.competitor)?.features.get(member.name);
        if (!seedFeature) throw new Error(`${canonical.id}: no seed feature ${member.competitor} / ${member.name}`);
        const sources = seedFeature.sources.map((id) => relative(seeds.get(member.competitor).sources.get(id))).filter(Boolean);
        const prior = competitors[member.competitor];
        if (prior) {
          prior.name = `${prior.name} / ${seedFeature.name}`;
          prior.sources = [...new Set([...prior.sources, ...sources])];
          continue;
        }
        competitors[member.competitor] = Object.fromEntries(
          Object.entries({ claim: seedFeature.status, name: seedFeature.name, plan: seedFeature.plan, since: seedFeature.sinceVersion ?? seedFeature.sinceDate, needsLogin: seedFeature.needsLogin || undefined, sources, probeHint: seedFeature.probeHint === "none" ? undefined : seedFeature.probeHint }).filter(([, value]) => value !== null && value !== undefined),
        );
      }
      const prior = existing.get(canonical.id);
      features.push({
        id: canonical.id,
        name: canonical.name,
        category: canonical.category,
        summary: canonical.summary,
        dunton: prior?.dunton?.decidedBy === "founder" ? prior.dunton : { ...canonical.dunton, decidedBy: "proposed" },
        ...(canonical.menuPattern ? { menuPattern: canonical.menuPattern } : {}),
        competitors,
      });
    }
  }
  features.sort((a, b) => a.category.localeCompare(b.category) || a.id.localeCompare(b.id));
  writeJson("features.json", { $comment: "Canonical feature catalog. dunton.decidedBy is 'proposed' until the founder confirms a status (then 'founder'). Competitor claims come from research seeds and release-note extraction; probe results live in snapshot.json.", features });
  log(`import-seed: ${features.length} features`);
}

function validate() {
  return loadProbes().then((probes) => {
    const problems = validateData({ competitors: loadCompetitors(), features: loadFeatures(), probeFeatureIds: probes.flatMap((probe) => probe.features) });
    for (const problem of problems) log(`✗ ${problem}`);
    if (problems.length) process.exitCode = 1;
    else log("competitor data is consistent");
  });
}

function approve(proposalId) {
  const proposals = loadProposals();
  const features = loadFeatures();
  const proposal = proposals.proposals.find((candidate) => candidate.id === proposalId);
  if (!proposal) throw new Error(`no proposal ${proposalId}`);
  const claim = { claim: "ga", name: proposal.name, sources: proposal.link ? [proposal.link] : [], since: proposal.version ?? today.slice(0, 7), lastNoted: today };
  const target = valueOf("--as");
  if (target) {
    const feature = features.features.find((candidate) => candidate.id === target);
    if (!feature) throw new Error(`no feature ${target}`);
    feature.competitors[proposal.competitor] ??= claim;
  } else {
    let id = proposal.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    while (features.features.some((feature) => feature.id === id)) id = `${id}-${proposal.competitor}`;
    features.features.push({ id, name: proposal.name, category: proposal.category, summary: proposal.summary, dunton: { status: valueOf("--dunton") ?? "gap", ref: null, note: `Proposed from ${proposal.competitor} release notes on ${proposal.id.slice(0, 10)}.`, decidedBy: valueOf("--dunton") ? "founder" : "proposed" }, competitors: { [proposal.competitor]: claim } });
    log(`added feature ${id}`);
  }
  proposals.proposals = proposals.proposals.filter((candidate) => candidate !== proposal);
  writeJson("features.json", features);
  writeJson("proposals.json", proposals);
}

function reject(proposalId) {
  const proposals = loadProposals();
  const before = proposals.proposals.length;
  proposals.proposals = proposals.proposals.filter((candidate) => candidate.id !== proposalId);
  if (proposals.proposals.length === before) throw new Error(`no proposal ${proposalId}`);
  writeJson("proposals.json", proposals);
}

// Opens the app on its dedicated test-account profile and waits until you quit it.
async function login(id) {
  const [competitor] = selectCompetitors([id]);
  if (!competitor.app || !existsSync(competitor.app)) throw new Error(`${id} is not installed at ${competitor.app}`);
  const profile = testProfileDir(id);
  mkdirSync(profile, { recursive: true });
  let args;
  if (competitor.drivers.includes("chromium")) args = [`--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check"];
  else if (competitor.drivers.includes("bidi")) args = ["--profile", profile, "--no-remote", "--new-instance"];
  else throw new Error(`${id} has no profile-based driver; Safari automation always runs in an isolated window`);
  log(`Opening ${competitor.name} on its test profile (${profile}).\nSign in to a test account made for this (never your own), then quit the app.`);
  await new Promise((resolve) => spawn(appExecutable(competitor.app), args, { stdio: "ignore" }).on("exit", resolve));
  log("Saved. Probes that need a login now use this profile.");
}

const launchdLabel = "net.dunton.competitors.weekly";
const plistFile = path.join(os.homedir(), "Library/LaunchAgents", `${launchdLabel}.plist`);

async function schedule(action) {
  if (action === "uninstall") {
    await run("launchctl", ["bootout", `gui/${process.getuid()}`, plistFile]);
    if (existsSync(plistFile)) rmSync(plistFile);
    return log(`removed ${launchdLabel}`);
  }
  if (action !== "install") throw new Error("schedule install | uninstall");
  // process.execPath is Homebrew's versioned Cellar path, which breaks on the next upgrade.
  const node = existsSync("/opt/homebrew/bin/node") ? "/opt/homebrew/bin/node" : process.execPath;
  const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>${launchdLabel}</string>
  <key>ProgramArguments</key><array><string>${node}</string><string>${path.join(repositoryRoot, "scripts/competitors/cli.mjs")}</string><string>weekly</string></array>
  <key>WorkingDirectory</key><string>${repositoryRoot}</string>
  <key>EnvironmentVariables</key><dict><key>PATH</key><string>${path.dirname(node)}:${path.join(os.homedir(), ".local/bin")}:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin</string></dict>
  <key>StartCalendarInterval</key><dict><key>Weekday</key><integer>1</integer><key>Hour</key><integer>9</integer><key>Minute</key><integer>30</integer></dict>
  <key>StandardOutPath</key><string>${path.join(os.homedir(), "Library/Logs/dunton-competitors.log")}</string>
  <key>StandardErrorPath</key><string>${path.join(os.homedir(), "Library/Logs/dunton-competitors.log")}</string>
</dict></plist>
`;
  writeFileSync(plistFile, plist);
  await run("launchctl", ["bootout", `gui/${process.getuid()}`, plistFile]);
  const { code, stderr } = await run("launchctl", ["bootstrap", `gui/${process.getuid()}`, plistFile]);
  if (code !== 0) throw new Error(`launchctl bootstrap failed: ${stderr}`);
  log(`installed ${launchdLabel}: Mondays 09:30, log ~/Library/Logs/dunton-competitors.log`);
}

const help = `npm run competitors -- <command>
  check [ids…] [--no-extract]   read update sources, diff against the snapshot, extract features with Claude
  probe [ids…] [--costly] [--no-menus]   launch the apps and run real-usage probes + menu-bar read
  weekly                        check + probe --costly + parity + report + TRACKER line (the launchd job)
  parity                        rebuild competitors/PARITY.md and parity.html
  validate                      check the data files and probes agree
  login <id>                    open an app on its test-account profile to sign in once
  approve <proposal> [--as <feature>] [--dunton <status>]   accept a proposed feature
  reject <proposal>             drop a proposed feature
  list                          competitors, installed versions, last check
  import-seed                   rebuild features.json from .work/competitors/{seed,catalog}
  schedule install|uninstall    the weekly launchd job`;

try {
  if (command === "check") writeReport("check", await check({ ids: positional, extract: !flags.has("--no-extract") }));
  else if (command === "probe") writeReport("probe", await probe({ ids: positional, costly: flags.has("--costly"), menus: !flags.has("--no-menus") }));
  else if (command === "weekly") {
    const results = mergeSections(await check({ ids: [], extract: true }), await probe({ ids: [], costly: true, menus: true }));
    const matrix = parity();
    const file = writeReport("weekly", results);
    const news = results.sections.reduce((sum, section) => sum + (section.newEntries?.length ?? 0) + (section.probeFlips?.length ?? 0) + (section.proposed?.length ?? 0), 0);
    const gaps = matrix.filter((row) => row.feature.dunton.status === "gap" && row.score > 0).length;
    updateTracker(`- **Competitor check ${today}:** ${news} change(s), ${gaps} open gaps. → [report](${path.relative(repositoryRoot, file)}), [parity](competitors/PARITY.md)`);
    await run("osascript", ["-e", `display notification "${news} change(s), ${gaps} open gaps" with title "Dunton competitor check"`]);
  } else if (command === "parity") parity();
  else if (command === "validate") await validate();
  else if (command === "login") await login(positional[0]);
  else if (command === "approve") approve(positional[0]);
  else if (command === "reject") reject(positional[0]);
  else if (command === "import-seed") importSeed();
  else if (command === "schedule") await schedule(positional[0]);
  else if (command === "list") {
    const snapshot = loadSnapshot();
    for (const competitor of loadCompetitors()) {
      const record = snapshot.competitors[competitor.id] ?? {};
      log(`${competitor.id.padEnd(18)} tier ${competitor.tier}  installed ${record.installed ?? "-"}  latest ${record.latest ?? "-"}  checked ${record.checkedAt ?? "never"}  probed ${record.probedAt ?? "never"}`);
    }
  } else log(help);
} catch (error) {
  process.stderr.write(`competitors ${command}: ${error.message}\n`);
  process.exitCode = 1;
}
