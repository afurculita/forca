// Turns new release-note entries into feature facts with Claude: which catalog features an entry
// adds, improves or removes, and which features are new to the catalog (proposals, reviewed
// by a person before they join features.json). The catalog sits in a cached system prompt so
// a weekly run over many competitors pays for it once.
import { execFileSync } from "node:child_process";
import Anthropic from "@anthropic-ai/sdk";
import { categories } from "./catalog.mjs";

const model = "claude-opus-5-5";
const keychainService = "dunton-competitors-anthropic";
const itemTextLimit = 6000;
const requestTextLimit = 80000;

// The launchd job has no shell environment, so the key may also live in the login keychain:
// security add-generic-password -s dunton-competitors-anthropic -a "$USER" -w <key>
export function anthropicKey() {
  if (process.env.ANTHROPIC_API_KEY) return process.env.ANTHROPIC_API_KEY;
  try {
    return execFileSync("security", ["find-generic-password", "-s", keychainService, "-w"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

// Page sources produce one entry per new text line; Claude gets them as one item per page.
export function itemsForExtraction(newEntries) {
  const items = [];
  const pages = new Map();
  for (const entry of newEntries) {
    if (entry.source.startsWith("page:")) {
      const page = pages.get(entry.source) ?? { itemId: entry.source, title: `New lines on ${entry.link}`, link: entry.link, version: null, date: null, lines: [] };
      page.lines.push(entry.text);
      pages.set(entry.source, page);
    } else {
      items.push({ itemId: entry.id, title: entry.title, link: entry.link, version: entry.version, date: entry.date, text: entry.text.slice(0, itemTextLimit) });
    }
  }
  for (const page of pages.values()) {
    const { lines, ...item } = page;
    items.push({ ...item, text: lines.join("\n").slice(0, itemTextLimit) });
  }
  return items;
}

const outputSchema = {
  type: "object",
  additionalProperties: false,
  required: ["items"],
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["itemId", "matches", "proposals"],
        properties: {
          itemId: { type: "string" },
          matches: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["featureId", "change", "evidence"],
              properties: {
                featureId: { type: "string" },
                change: { type: "string", enum: ["added", "improved", "removed"] },
                evidence: { type: "string" },
              },
            },
          },
          proposals: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["name", "category", "summary", "evidence"],
              properties: {
                name: { type: "string" },
                category: { type: "string", enum: categories },
                summary: { type: "string" },
                evidence: { type: "string" },
              },
            },
          },
        },
      },
    },
  },
};

function systemPrompt(features) {
  const catalog = features.features.map((feature) => `${feature.id} | ${feature.category} | ${feature.name} | ${feature.summary}`).join("\n");
  return `You read competitor release notes for Dunton, a project-native browser, and record which user-facing features each note is about.

For every item you receive, return:
- matches: catalog features the item adds, improves or removes for this competitor. Use only ids from the catalog below. "added" means the note says the feature now exists; "improved" means an existing feature changed in a way a user would notice; "removed" means it was taken away or discontinued.
- proposals: user-facing capabilities the note describes that no catalog feature covers. Give a plain name, the best category, and one plain sentence of what the user can do.
- evidence: the exact short phrase from the note that supports the match or proposal.

Leave both lists empty for bug fixes, security patches, performance work, translations, and anything about a different product (some sources cover several products; only the named competitor counts). Do not guess from version numbers alone.

Catalog (id | category | name | summary):
${catalog}`;
}

export async function extractFeatures({ competitor, items, features }) {
  const key = anthropicKey();
  if (!key) throw new Error("No Anthropic credentials: set ANTHROPIC_API_KEY or add the key to the login keychain as service dunton-competitors-anthropic.");
  const client = new Anthropic({ apiKey: key });
  let budget = requestTextLimit;
  const included = [];
  for (const item of items) {
    if (item.text.length > budget) break;
    budget -= item.text.length;
    included.push(item);
  }
  const response = await client.beta.messages.create({
    model,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: { type: "json_schema", schema: outputSchema } },
    system: [{ type: "text", text: systemPrompt(features), cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: `Competitor: ${competitor.name} (${competitor.id})\n\nItems:\n${JSON.stringify(included, null, 2)}` }],
  });
  if (response.stop_reason === "refusal") throw new Error(`Claude declined (${response.stop_details?.category ?? "no category"})`);
  if (response.stop_reason === "max_tokens") throw new Error("Claude ran out of output tokens; split the items");
  const text = response.content.find((block) => block.type === "text")?.text;
  if (!text) throw new Error("Claude returned no text block");
  return { result: JSON.parse(text), skippedItems: items.length - included.length, usage: response.usage };
}

// Pure: applies Claude's answer to the catalog and the proposal queue. Returns what changed so
// the report can show it. Matches to ids that are not in the catalog are reported, never applied.
export function applyExtraction({ features, proposals, competitorId, items, result, date }) {
  const byId = new Map(features.features.map((feature) => [feature.id, feature]));
  const itemsById = new Map(items.map((item) => [item.itemId, item]));
  const applied = [];
  const unknown = [];
  const proposed = [];
  for (const answer of result.items) {
    const item = itemsById.get(answer.itemId);
    if (!item) continue;
    for (const match of answer.matches) {
      const feature = byId.get(match.featureId);
      if (!feature) {
        unknown.push(match.featureId);
        continue;
      }
      feature.competitors ??= {};
      const claim = feature.competitors[competitorId] ?? { claim: "ga", sources: [] };
      if (match.change === "removed") claim.claim = "deprecated";
      else if (claim.claim === "deprecated" || claim.claim === "announced") claim.claim = "ga";
      if (item.link && !claim.sources.includes(item.link)) claim.sources.push(item.link);
      claim.since ??= item.version ?? item.date?.slice(0, 7) ?? date.slice(0, 7);
      claim.lastNoted = date;
      feature.competitors[competitorId] = claim;
      applied.push({ featureId: feature.id, change: match.change, evidence: match.evidence, link: item.link });
    }
    for (const proposal of answer.proposals) {
      const entry = { id: `${date}-${competitorId}-${proposals.proposals.length + 1}`, competitor: competitorId, ...proposal, link: item.link, version: item.version };
      proposals.proposals.push(entry);
      proposed.push(entry);
    }
  }
  return { applied, unknown, proposed };
}
