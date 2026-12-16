import { readdir, stat } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import {
  cleanSourcePath,
  isSourceRootDir,
  sourceFileCandidates
} from '../../../shared/fleet/element-source'

// Forca fork (LOCAL-267): finds the real file inside a worktree that a page's source path
// (`/src/App.tsx`, `src/Widget.svelte`, `/@fs/…`, `webpack://…`) points at.

const MAX_APP_ROOTS = 200

async function childDirs(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => [])
  return entries
    .filter((entry) => entry.isDirectory() && isSourceRootDir(entry.name))
    .map((entry) => entry.name)
}

/** Folders one and two levels down (`web`, `apps/web`), where a dev server's root may be. */
async function appRoots(worktreePath: string): Promise<string[]> {
  const roots: string[] = []
  for (const first of await childDirs(worktreePath)) {
    roots.push(first)
    for (const second of await childDirs(join(worktreePath, first))) {
      roots.push(`${first}/${second}`)
    }
    if (roots.length >= MAX_APP_ROOTS) {
      break
    }
  }
  return roots.slice(0, MAX_APP_ROOTS)
}

async function isFile(candidate: string): Promise<boolean> {
  return (await stat(candidate).catch(() => null))?.isFile() === true
}

export async function resolveElementSourceFile(
  worktreePath: string,
  file: string
): Promise<string | null> {
  const clean = cleanSourcePath(file)
  if (!clean || !isAbsolute(worktreePath)) {
    return null
  }
  // The usual case (a path from the worktree root) needs no folder listing.
  const [first] = sourceFileCandidates(clean, worktreePath, [])
  if (!first || (await isFile(first))) {
    return first ?? null
  }
  const others = sourceFileCandidates(clean, worktreePath, await appRoots(worktreePath)).slice(1)
  for (const candidate of others) {
    if (await isFile(candidate)) {
      return candidate
    }
  }
  return null
}
