import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const REQUIRED_FRONTMATTER = [
  "title", "type", "app", "feature", "delivery_status", "date", "surface",
  "depends_on", "owns_adr", "requires_adr", "tags"
];
const REQUIRED_FILES = ["architecture.md", "decisions.md", "open-questions.md"];
const REQUIRED_SECTIONS = ["## Outcome", "## Acceptance criteria", "## Contract links"];
const DELIVERY_STATUS = new Set(["planned", "queued", "proposed", "gated", "completed", "superseded"]);
const DEFAULT_CONSTITUTIONAL = new Set(["ADR-0002", "ADR-0004", "ADR-0009"]);

function parseFrontmatter(text) {
  if (!text.startsWith("---\n")) return null;
  const end = text.indexOf("\n---", 4);
  if (end === -1) return null;
  const fields = {};
  for (const line of text.slice(4, end).split("\n")) {
    const match = /^([a-z_]+):\s*(.*)$/.exec(line);
    if (match) fields[match[1]] = match[2].trim();
  }
  return fields;
}

const parseList = (value) =>
  (value ?? "").replace(/^\[|\]$/g, "").split(",").map((item) => item.trim()).filter(Boolean);

export async function checkFeatureContracts({ docsRoot, constitutional = DEFAULT_CONSTITUTIONAL }) {
  const featuresRoot = path.join(docsRoot, "features");
  const decisionsRoot = path.join(docsRoot, "decisions");
  const problems = [];
  const fail = (scope, message) => problems.push(`${scope}: ${message}`);

  const adrIds = new Set(
    (await readdir(decisionsRoot))
      .filter((file) => file.startsWith("ADR-") && file.endsWith(".md"))
      .map((file) => file.replace(/^(ADR-\d+(?:-note)?).*$/, "$1"))
  );

  const slugs = [];
  for (const entry of await readdir(featuresRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    try {
      await stat(path.join(featuresRoot, entry.name, "README.md"));
      slugs.push(entry.name);
    } catch {
      fail(`features/${entry.name}`, "missing README.md — charter it or remove it");
    }
  }

  const slugSet = new Set(slugs);
  const graph = new Map();
  const ownersByAdr = new Map();

  for (const slug of slugs) {
    const scope = `features/${slug}`;
    const readme = await readFile(path.join(featuresRoot, slug, "README.md"), "utf8");
    const frontmatter = parseFrontmatter(readme);
    if (!frontmatter) {
      fail(scope, "README.md has no YAML frontmatter");
      continue;
    }
    for (const key of REQUIRED_FRONTMATTER) {
      if (!(key in frontmatter)) fail(scope, `frontmatter missing '${key}'`);
    }
    if (frontmatter.feature && frontmatter.feature !== slug) {
      fail(scope, `frontmatter feature '${frontmatter.feature}' does not match folder name`);
    }
    if (frontmatter.delivery_status && !DELIVERY_STATUS.has(frontmatter.delivery_status)) {
      fail(scope, `delivery_status '${frontmatter.delivery_status}' is not one of ${[...DELIVERY_STATUS].join(", ")}`);
    }
    if (!new Set(["completed", "superseded"]).has(frontmatter.delivery_status)) {
      for (const section of REQUIRED_SECTIONS) {
        if (!readme.includes(`\n${section}`)) fail(scope, `README.md missing section '${section}'`);
      }
    }

    for (const file of REQUIRED_FILES) {
      try {
        await stat(path.join(featuresRoot, slug, file));
      } catch {
        fail(scope, `missing ${file}`);
      }
    }

    const dependencies = parseList(frontmatter.depends_on);
    graph.set(slug, dependencies);
    for (const dependency of dependencies) {
      if (!slugSet.has(dependency)) fail(scope, `depends_on '${dependency}' is not a chartered feature`);
      if (dependency === slug) fail(scope, "depends_on lists itself");
    }

    for (const adr of parseList(frontmatter.requires_adr)) {
      if (!adrIds.has(adr)) fail(scope, `requires_adr '${adr}' is not a record in decisions/`);
    }
    for (const adr of parseList(frontmatter.owns_adr)) {
      if (!adrIds.has(adr)) fail(scope, `owns_adr '${adr}' is not a record in decisions/`);
      if (!ownersByAdr.has(adr)) ownersByAdr.set(adr, []);
      ownersByAdr.get(adr).push(slug);
    }
  }

  const state = new Map();
  function walk(node, trail) {
    if (state.get(node) === "done") return;
    if (state.get(node) === "open") {
      fail("features", `dependency cycle: ${[...trail, node].join(" -> ")}`);
      return;
    }
    state.set(node, "open");
    for (const dependency of graph.get(node) ?? []) {
      if (slugSet.has(dependency)) walk(dependency, [...trail, node]);
    }
    state.set(node, "done");
  }
  for (const slug of graph.keys()) walk(slug, []);

  for (const adr of [...adrIds].sort()) {
    if (constitutional.has(adr)) continue;
    const owners = ownersByAdr.get(adr) ?? [];
    if (owners.length === 0) fail("coverage", `${adr} has no owning charter (owns_adr)`);
    if (owners.length > 1) fail("coverage", `${adr} has multiple owning charters: ${owners.sort().join(", ")}`);
  }

  const index = await readFile(path.join(featuresRoot, "README.md"), "utf8");
  for (const slug of slugs) {
    if (!index.includes(`${slug}/README.md`)) {
      fail("features/README.md", `charter '${slug}' is not referenced by the index`);
    }
  }

  return { problems: problems.sort(), charterCount: slugs.length, decisionCount: adrIds.size };
}
