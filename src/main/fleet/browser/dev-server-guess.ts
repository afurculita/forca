import { access, readFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import type { FleetDevServerGuess } from '../../../shared/fleet/dev-server'
import { guessDevServer, LOCKFILES, PROJECT_FILES } from './dev-server-guess-model'

// Forca fork (LOCAL-261): reads a workspace's few project files for the "Start dev server" button.

const MAX_PACKAGE_JSON_BYTES = 512 * 1024

async function exists(file: string): Promise<boolean> {
  try {
    await access(file)
    return true
  } catch {
    return false
  }
}

async function readPackageJson(folder: string): Promise<string | null> {
  try {
    const text = await readFile(join(folder, 'package.json'), 'utf8')
    return text.length > MAX_PACKAGE_JSON_BYTES ? null : text
  } catch {
    return null
  }
}

export async function readDevServerGuess(folder: string): Promise<FleetDevServerGuess | null> {
  if (!isAbsolute(folder)) {
    return null
  }
  const names = [...LOCKFILES.map(([file]) => file), ...PROJECT_FILES]
  const [packageJson, present] = await Promise.all([
    readPackageJson(folder),
    Promise.all(names.map(async (name) => ((await exists(join(folder, name))) ? name : null)))
  ])
  return guessDevServer({
    packageJson,
    files: new Set(present.filter((name): name is string => name !== null))
  })
}
