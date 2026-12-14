// Parity view: for every feature × competitor, the strongest evidence we hold, and for Dunton
// the decision (has / planned / wont / gap). Writes competitors/PARITY.md (gaps, contradictions,
// coverage) and competitors/parity.html (the full matrix, filterable, self-contained).
import { writeFileSync } from "node:fs";
import path from "node:path";
import { dataDir } from "./catalog.mjs";

// Strongest evidence wins: a real use beats a menu item, which beats a vendor claim.
export function cellState(claim, probe) {
  if (probe?.result === "pass") return "verified";
  if (probe?.result === "fail") return claim && claim.claim !== "deprecated" ? "contradicted" : "missing";
  if (probe?.result === "present") return "in-ui";
  if (!claim) return "none";
  if (claim.claim === "deprecated") return "removed";
  if (claim.claim === "announced") return "announced";
  return "claimed";
}

export const hasStates = new Set(["verified", "in-ui", "claimed"]);
const tierWeight = { 1: 3, 2: 2, 3: 1 };

export function buildMatrix({ competitors, features, snapshot }) {
  const tracked = competitors.filter((competitor) => !competitor.self);
  const self = competitors.find((competitor) => competitor.self);
  return features.features.map((feature) => {
    const cells = Object.fromEntries(
      tracked.map((competitor) => [competitor.id, cellState(feature.competitors?.[competitor.id], snapshot.competitors[competitor.id]?.probes?.[feature.id])]),
    );
    const holders = tracked.filter((competitor) => hasStates.has(cells[competitor.id]));
    return {
      feature,
      cells,
      duntonProbe: self ? snapshot.competitors[self.id]?.probes?.[feature.id]?.result ?? null : null,
      holders: holders.map((competitor) => competitor.id),
      score: holders.reduce((sum, competitor) => sum + (tierWeight[competitor.tier] ?? 1), 0),
    };
  });
}

const symbol = { verified: "●", "in-ui": "◐", claimed: "○", announced: "·", contradicted: "✕", missing: "✕", removed: "–", none: "" };

export function renderParityMarkdown({ competitors, matrix, date }) {
  const tracked = competitors.filter((competitor) => !competitor.self);
  const count = (predicate) => matrix.filter(predicate).length;
  const lines = [
    "# Competitor parity",
    "",
    `Generated ${date} by \`npm run competitors -- parity\`. Do not edit by hand: the data is in [features.json](features.json) and [snapshot.json](snapshot.json). The full matrix is [parity.html](parity.html).`,
    "",
    "Evidence, strongest first: ● verified by a real-use probe · ◐ in the app's menu bar · ○ vendor claim · ✕ a probe tried it and it failed.",
    "",
    `${matrix.length} features. Dunton: ${["has", "planned", "wont", "gap"].map((status) => `${count((row) => row.feature.dunton.status === status)} ${status}`).join(", ")}. ` +
      `Probe evidence (● or ◐) on ${count((row) => Object.values(row.cells).some((cell) => cell === "verified" || cell === "in-ui"))} features.`,
    "",
    "## Gaps to decide",
    "",
    "Features Dunton has no plan for, ordered by who has them (tier 1 counts 3, tier 2 counts 2, tier 3 counts 1). Each needs a decision: plan it, or mark it `wont` with a reason.",
    "",
    "| Feature | Category | Who has it | Score |",
    "| --- | --- | --- | ---: |",
    ...matrix
      .filter((row) => row.feature.dunton.status === "gap" && row.score > 0)
      .sort((a, b) => b.score - a.score || a.feature.id.localeCompare(b.feature.id))
      .slice(0, 60)
      .map((row) => `| **${row.feature.name}** \`${row.feature.id}\` | ${row.feature.category} | ${row.holders.map((id) => `${symbol[row.cells[id]]} ${id}`).join(", ")} | ${row.score} |`),
    "",
    "## Claims a probe contradicts",
    "",
  ];
  const contradictions = matrix.flatMap((row) => Object.entries(row.cells).filter(([, cell]) => cell === "contradicted").map(([id]) => `- \`${row.feature.id}\` × ${id}`));
  lines.push(...(contradictions.length ? contradictions : ["None."]), "", "## Coverage by competitor", "", "| Competitor | Tier | ● verified | ◐ in UI | ○ claimed | ✕ failed |", "| --- | ---: | ---: | ---: | ---: | ---: |");
  for (const competitor of tracked) {
    const tally = (states) => matrix.filter((row) => states.includes(row.cells[competitor.id])).length;
    lines.push(`| ${competitor.name} | ${competitor.tier} | ${tally(["verified"])} | ${tally(["in-ui"])} | ${tally(["claimed"])} | ${tally(["contradicted", "missing"])} |`);
  }
  return `${lines.join("\n")}\n`;
}

export function renderParityHtml({ competitors, matrix, date }) {
  const tracked = competitors.filter((competitor) => !competitor.self).map(({ id, name, tier }) => ({ id, name, tier }));
  const rows = matrix.map((row) => ({ id: row.feature.id, name: row.feature.name, category: row.feature.category, summary: row.feature.summary, dunton: row.feature.dunton, duntonProbe: row.duntonProbe, cells: row.cells, score: row.score }));
  const data = JSON.stringify({ date, competitors: tracked, rows }).replace(/</g, "\\u003c");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Competitor Parity</title>
<style>
:root { --bg: #fbfaf7; --fg: #1d1c1a; --muted: #6b6760; --line: #e3dfd6; --head: #f2efe8; --has: #1f7a4d; --planned: #2b5fa8; --wont: #8a5a1c; --gap: #b3261e; }
@media (prefers-color-scheme: dark) { :root { --bg: #161513; --fg: #ece9e2; --muted: #a29d93; --line: #34312c; --head: #201e1b; --has: #5cc28c; --planned: #7fa8e6; --wont: #d9a35c; --gap: #f08a80; } }
body { margin: 0; background: var(--bg); color: var(--fg); font: 13px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
header { padding: 16px; display: flex; gap: 12px; flex-wrap: wrap; align-items: center; }
h1 { font-size: 18px; margin: 0 12px 0 0; }
select, input { font: inherit; padding: 4px 6px; background: var(--bg); color: var(--fg); border: 1px solid var(--line); border-radius: 4px; }
.legend { color: var(--muted); }
.wrap { overflow: auto; max-height: calc(100vh - 70px); }
table { border-collapse: collapse; }
th, td { border-bottom: 1px solid var(--line); padding: 4px 6px; white-space: nowrap; }
thead th { position: sticky; top: 0; background: var(--head); z-index: 1; }
th.c { writing-mode: vertical-rl; transform: rotate(180deg); font-weight: 500; }
td.f { position: sticky; left: 0; background: var(--bg); max-width: 320px; overflow: hidden; text-overflow: ellipsis; }
td.s { text-align: center; }
.has { color: var(--has); } .planned { color: var(--planned); } .wont { color: var(--wont); } .gap { color: var(--gap); font-weight: 600; }
.muted { color: var(--muted); }
</style></head><body>
<header><h1>Competitor parity</h1>
<select id="category"><option value="">All categories</option></select>
<select id="status"><option value="">Any Dunton status</option><option>has</option><option>planned</option><option>wont</option><option>gap</option></select>
<input id="search" type="search" placeholder="Search features">
<span class="legend">● verified · ◐ in menu bar · ○ claimed · · announced · ✕ probe failed · – removed &nbsp; <span id="count"></span> · ${date}</span></header>
<div class="wrap"><table><thead id="head"></thead><tbody id="body"></tbody></table></div>
<script>
const data = ${data};
const symbol = { verified: "●", "in-ui": "◐", claimed: "○", announced: "·", contradicted: "✕", missing: "✕", removed: "–", none: "" };
const escape = (text) => String(text ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const category = document.getElementById("category");
[...new Set(data.rows.map((row) => row.category))].sort().forEach((name) => category.add(new Option(name, name)));
document.getElementById("head").innerHTML = "<tr><th>Feature</th><th>Dunton</th><th>Score</th>" + data.competitors.map((c) => '<th class="c" title="tier ' + c.tier + '">' + escape(c.name) + "</th>").join("") + "</tr>";
function render() {
  const status = document.getElementById("status").value, query = document.getElementById("search").value.toLowerCase();
  const rows = data.rows.filter((row) => (!category.value || row.category === category.value) && (!status || row.dunton.status === status) && (!query || (row.name + " " + row.id + " " + row.summary).toLowerCase().includes(query)));
  rows.sort((a, b) => b.score - a.score);
  document.getElementById("count").textContent = rows.length + " features";
  document.getElementById("body").innerHTML = rows.map((row) =>
    '<tr><td class="f" title="' + escape(row.summary) + '">' + escape(row.name) + ' <span class="muted">' + escape(row.category) + "</span></td>" +
    '<td class="' + row.dunton.status + '" title="' + escape((row.dunton.ref ?? "") + " " + (row.dunton.note ?? "")) + '">' + row.dunton.status + (row.duntonProbe ? " (" + row.duntonProbe + ")" : "") + "</td>" +
    '<td class="s">' + row.score + "</td>" +
    data.competitors.map((c) => '<td class="s" title="' + escape(c.name + ": " + row.cells[c.id]) + '">' + symbol[row.cells[c.id]] + "</td>").join("") + "</tr>").join("");
}
["category", "status", "search"].forEach((id) => document.getElementById(id).addEventListener("input", render));
render();
</script></body></html>
`;
}

export function writeParity({ competitors, features, snapshot, date }) {
  const matrix = buildMatrix({ competitors, features, snapshot });
  writeFileSync(path.join(dataDir, "PARITY.md"), renderParityMarkdown({ competitors, matrix, date }));
  writeFileSync(path.join(dataDir, "parity.html"), renderParityHtml({ competitors, matrix, date }));
  return matrix;
}
