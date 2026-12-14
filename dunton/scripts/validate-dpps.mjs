import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export function buildValidationConfig({
  appRoot,
  cacheRoot,
  platform,
  requirementsHash,
}) {
  const pathApi = platform === "win32" ? path.win32 : path.posix;
  const venvRoot = pathApi.join(cacheRoot, `dunton-dpps-${requirementsHash}`);

  return {
    requirements: pathApi.join(
      appRoot,
      "docs",
      "specs",
      "dpps-v0.1",
      "requirements.txt",
    ),
    validator: pathApi.join(
      appRoot,
      "docs",
      "specs",
      "dpps-v0.1",
      "tools",
      "validate_dpps.py",
    ),
    examples: ["minimal", "software-product"].map((name) =>
      pathApi.join(appRoot, "docs", "specs", "dpps-v0.1", "examples", name),
    ),
    venvRoot,
    venvPython: pathApi.join(
      venvRoot,
      platform === "win32" ? "Scripts" : "bin",
      platform === "win32" ? "python.exe" : "python",
    ),
  };
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    ...options,
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function main() {
  const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const requirements = path.join(
    appRoot,
    "docs",
    "specs",
    "dpps-v0.1",
    "requirements.txt",
  );
  const requirementsHash = createHash("sha256")
    .update(readFileSync(requirements))
    .digest("hex")
    .slice(0, 12);
  const cacheRoot = path.join(tmpdir(), "dunton-validator");
  const config = buildValidationConfig({
    appRoot,
    cacheRoot,
    platform: process.platform,
    requirementsHash,
  });

  mkdirSync(cacheRoot, { recursive: true });

  if (!existsSync(config.venvPython)) {
    run("python3", ["-m", "venv", config.venvRoot]);
    run(config.venvPython, [
      "-m",
      "pip",
      "install",
      "--disable-pip-version-check",
      "-r",
      config.requirements,
    ]);
  }

  for (const example of config.examples) {
    run(config.venvPython, [config.validator, example], { cwd: appRoot });
  }
}

const isMain = process.argv[1]
  ? path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
  : false;

if (isMain) {
  main();
}
