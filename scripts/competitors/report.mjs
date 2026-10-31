// The dated report a person reads after a run: per competitor, what is new since the last check.
const link = (title, url) => (url ? `[${title.replace(/[[\]]/g, "")}](${url})` : title);

export function renderReport({ date, kind, sections, warnings }) {
  const totals = (key) => sections.reduce((sum, section) => sum + (section[key]?.length ?? 0), 0);
  const lines = [
    `# Competitor ${kind}: ${date}`,
    "",
    `New release-note items: ${totals("newEntries")}. Feature matches: ${totals("applied")}. Proposed new features: ${totals("proposed")}. ` +
      `Menu changes: ${sections.reduce((sum, section) => sum + (section.menuDiff ? section.menuDiff.added.length + section.menuDiff.removed.length : 0), 0)}. Probe changes: ${totals("probeFlips")}.`,
    "",
  ];
  if (warnings.length) lines.push("## Warnings", "", ...warnings.map((warning) => `- ${warning}`), "");
  if (totals("proposed") > 0) lines.push("Review proposals with `npm run competitors -- approve <id> [--as <feature-id>]` or `reject <id>`.", "");
  for (const section of sections) {
    const body = [];
    const { changes } = section;
    if (changes?.installed) body.push(`- Installed version changed: ${changes.installed.from} → ${changes.installed.to}`);
    if (changes?.latest) body.push(`- New published version: ${changes.latest.from} → ${changes.latest.to}`);
    if (section.updateAvailable) body.push(`- Update available: installed ${section.updateAvailable.installed}, published ${section.updateAvailable.latest}`);
    if (section.newEntries?.length) {
      body.push("- New release notes:");
      const listed = section.newEntries.filter((entry) => !entry.source.startsWith("page:")).slice(0, 15);
      for (const entry of listed) body.push(`  - ${link(entry.title || entry.id, entry.link)}${entry.version ? ` (${entry.version})` : ""}${entry.date ? ` ${entry.date.slice(0, 10)}` : ""}`);
      const pageLines = section.newEntries.filter((entry) => entry.source.startsWith("page:"));
      if (pageLines.length) body.push(`  - ${pageLines.length} new lines on ${link(pageLines[0].link, pageLines[0].link)}`);
    }
    if (section.applied?.length) body.push("- Features in these notes:", ...section.applied.map((match) => `  - \`${match.featureId}\` ${match.change}: "${match.evidence}"`));
    if (section.proposed?.length) body.push("- Proposed new features:", ...section.proposed.map((proposal) => `  - \`${proposal.id}\` **${proposal.name}** (${proposal.category}): ${proposal.summary} "${proposal.evidence}"`));
    if (section.unknown?.length) body.push(`- Claude named ids that are not in the catalog (ignored): ${section.unknown.join(", ")}`);
    if (section.menuDiff && !section.menuDiff.baseline && (section.menuDiff.added.length || section.menuDiff.removed.length)) {
      body.push("- Menu bar changes:", ...section.menuDiff.added.map((item) => `  - added: ${item}`), ...section.menuDiff.removed.map((item) => `  - removed: ${item}`));
    }
    if (section.probeFlips?.length) body.push("- Probe changes:", ...section.probeFlips.map((flip) => `  - \`${flip.featureId}\`: ${flip.from ?? "none"} → ${flip.to}${flip.detail ? ` (${flip.detail})` : ""}`));
    if (section.probeSummary) body.push(`- Probes: ${section.probeSummary}`);
    for (const note of section.notes ?? []) body.push(`- ${note}`);
    for (const error of section.changes?.errors ?? []) body.push(`- Source failed: ${error}`);
    if (section.changes?.baselineSources?.length) body.push(`- First check of ${section.changes.baselineSources.length} source(s): recorded as baseline, nothing reported.`);
    if (body.length) lines.push(`## ${section.name}${section.installed ? ` (${section.installed})` : ""}`, "", ...body, "");
  }
  return `${lines.join("\n")}\n`;
}
