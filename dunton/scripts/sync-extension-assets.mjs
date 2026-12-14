import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";

const repositoryRoot = path.resolve(import.meta.dirname, "..");
const source = path.join(repositoryRoot, "packages", "protocol", "src", "runtime-protocol.js");
const destinationDirectory = path.join(repositoryRoot, "apps", "extension", "vendor");
const destination = path.join(destinationDirectory, "runtime-protocol.js");

await mkdir(destinationDirectory, { recursive: true });
await copyFile(source, destination);
process.stdout.write("Synced shared Runtime protocol into the loadable extension.\n");
