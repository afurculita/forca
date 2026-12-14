import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { checkFeatureContracts } from "../feature-contract.mjs";

const charter = ({ feature, status = "proposed", owns = [], requires = [] }) => `---
title: ${feature}
type: charter
app: dunton
feature: ${feature}
delivery_status: ${status}
date: 2026-08-20
surface: platform
depends_on: []
owns_adr: [${owns.join(", ")}]
requires_adr: [${requires.join(", ")}]
tags: [charter]
---

# ${feature}

## Outcome

Outcome.

## Acceptance criteria

- Verified.

## Contract links

- Contract.
`;

async function fixture() {
  const docsRoot = await mkdtemp(path.join(os.tmpdir(), "dunton-feature-contract-"));
  await mkdir(path.join(docsRoot, "decisions"));
  await mkdir(path.join(docsRoot, "features"));
  await writeFile(path.join(docsRoot, "decisions", "ADR-0001-test.md"), "# ADR\n");
  await writeFile(path.join(docsRoot, "features", "README.md"), "# Features\n");
  return docsRoot;
}

async function addFeature(docsRoot, name, contents) {
  const directory = path.join(docsRoot, "features", name);
  await mkdir(directory);
  await writeFile(path.join(directory, "README.md"), contents);
  const index = path.join(docsRoot, "features", "README.md");
  await writeFile(index, `# Features\n\n[${name}](${name}/README.md)\n`, { flag: "a" });
}

test("requires exactly one accountable owner for each accepted non-constitutional ADR", async () => {
  const docsRoot = await fixture();
  await addFeature(docsRoot, "one", charter({ feature: "one", owns: ["ADR-0001"] }));
  await addFeature(docsRoot, "two", charter({ feature: "two", owns: ["ADR-0001"] }));

  const result = await checkFeatureContracts({ docsRoot, constitutional: new Set() });

  assert.ok(result.problems.includes("coverage: ADR-0001 has multiple owning charters: one, two"));
});

test("treats requires_adr as a constraint rather than ownership", async () => {
  const docsRoot = await fixture();
  await addFeature(docsRoot, "owner", charter({ feature: "owner", owns: ["ADR-0001"] }));
  await addFeature(docsRoot, "consumer", charter({ feature: "consumer", requires: ["ADR-0001"] }));

  const result = await checkFeatureContracts({ docsRoot, constitutional: new Set() });

  assert.deepEqual(result.problems, []);
});

test("validates the canonical README without requiring empty sibling artifacts", async () => {
  const docsRoot = await fixture();
  await addFeature(docsRoot, "complete", charter({ feature: "complete", owns: ["ADR-0001"] }));

  const result = await checkFeatureContracts({ docsRoot, constitutional: new Set() });

  assert.deepEqual(result.problems, []);
});
