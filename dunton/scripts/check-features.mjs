// Contract check for apps/dunton/docs/features/.
import path from "node:path";
import { checkFeatureContracts } from "./feature-contract.mjs";

const repositoryRoot = path.resolve(import.meta.dirname, "..");
const docsRoot = path.join(repositoryRoot, "docs");
const result = await checkFeatureContracts({ docsRoot });

if (result.problems.length > 0) {
  process.stdout.write(`Feature contract check FAILED — ${result.problems.length} problem(s):\n`);
  for (const problem of result.problems) process.stdout.write(`  - ${problem}\n`);
  process.exit(1);
}
process.stdout.write(`Feature contract check passed — ${result.charterCount} charters, ${result.decisionCount} decisions.\n`);
