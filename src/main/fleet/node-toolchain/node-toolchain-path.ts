// Forca fork: Orca's own Node, with npm and npx, as the last stop on PATH for agents and the MCP
// servers they start. Only on a computer where no other npx is on PATH, so a user's own Node wins.
// No installer imports here: agent launch code reads this, and the download lives beside it.
import { existsSync } from 'node:fs'
import { join } from 'node:path'

let toolchainBin: string | null = null

/** Set once at startup: the folder of node, npm and npx that Forca fills when a computer needs it. */
export function setNodeToolchainBin(bin: string | null): void {
  toolchainBin = bin
}

const NODE_COMMANDS = new Set(['node', 'npx', 'npm'])

/** A bare `node`, `npx` or `npm` (any case, `.cmd` or `.exe` too), which Forca's Node can run. */
export function isNodeToolchainCommand(command: string): boolean {
  return (
    !/[\\/]/.test(command) && NODE_COMMANDS.has(command.toLowerCase().replace(/\.(cmd|exe)$/, ''))
  )
}

const delimiterOf = (platform: NodeJS.Platform): string => (platform === 'win32' ? ';' : ':')

/** Whether some folder on `path` other than Forca's own holds npx. */
export function hasOwnNpxOnPath(
  path: string,
  platform: NodeJS.Platform = process.platform
): boolean {
  const names = platform === 'win32' ? ['npx.cmd', 'npx.exe'] : ['npx']
  return path
    .split(delimiterOf(platform))
    .some(
      (folder) =>
        folder !== '' &&
        folder !== toolchainBin &&
        names.some((name) => existsSync(join(folder, name)))
    )
}

/**
 * Puts Forca's Node folder last on `env`'s PATH when no other npx is on it. It goes on even before
 * the folder is filled: Forca fills it before any MCP server that needs it starts, and a PATH entry
 * that doesn't exist yet is skipped by every lookup.
 */
export function addNodeToolchainFallback(
  env: Record<string, string>,
  platform: NodeJS.Platform = process.platform
): void {
  const bin = toolchainBin
  if (!bin) {
    return
  }
  const key =
    Object.keys(env).find((name) =>
      platform === 'win32' ? name.toUpperCase() === 'PATH' : name === 'PATH'
    ) ?? 'PATH'
  const current = env[key] ?? ''
  const delimiter = delimiterOf(platform)
  if (current.split(delimiter).includes(bin) || hasOwnNpxOnPath(current, platform)) {
    return
  }
  env[key] = current ? `${current}${delimiter}${bin}` : bin
}
