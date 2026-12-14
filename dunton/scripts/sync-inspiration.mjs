// Clones every repo listed in inspiration/repos.txt into inspiration/<name>,
// or fast-forwards it when it is already there, then prints what changed.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const inspirationDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "inspiration");

const repoUrls = readFileSync(path.join(inspirationDir, "repos.txt"), "utf8")
  .split("\n")
  .map((line) => line.trim())
  .filter((line) => line !== "" && !line.startsWith("#"));

function git(args) {
  return execFileSync("git", args, { encoding: "utf8" }).trim();
}

for (const url of repoUrls) {
  const name = path.basename(url, ".git");
  const repoDir = path.join(inspirationDir, name);

  if (!existsSync(repoDir)) {
    // Partial clone: full history, file contents fetched only when read.
    git(["clone", "--quiet", "--filter=blob:none", url, repoDir]);
    console.log(`${name}: cloned at ${git(["-C", repoDir, "log", "-1", "--format=%h %cs %s"])}`);
    continue;
  }

  const before = git(["-C", repoDir, "rev-parse", "HEAD"]);
  git(["-C", repoDir, "pull", "--quiet", "--ff-only"]);
  const newCommits = git(["-C", repoDir, "log", "--oneline", `${before}..HEAD`]);
  const count = newCommits === "" ? 0 : newCommits.split("\n").length;
  console.log(`${name}: ${count} new commit(s)${count > 0 ? `\n${newCommits}` : ""}`);
}
