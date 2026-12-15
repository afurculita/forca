import { app } from 'electron'
import { readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  parseContainerList,
  type ForcaContainer
} from '../../../../shared/fleet/browser-containers'

const FILE_NAME = 'forca-browser-containers.json'

let cached: Promise<ForcaContainer[]> | null = null
let writes: Promise<void> = Promise.resolve()

function filePath(): string {
  return join(app.getPath('userData'), FILE_NAME)
}

async function load(): Promise<ForcaContainer[]> {
  try {
    return parseContainerList(JSON.parse(await readFile(filePath(), 'utf8')))
  } catch {
    return []
  }
}

/** Every Orca profile's containers; each one's storage profile tells which Orca profile owns it. */
export function readContainers(): Promise<ForcaContainer[]> {
  cached ??= load()
  return cached
}

/** Applies a change to the latest list and saves it; changes run one at a time, in order. */
export function updateContainers(
  change: (containers: ForcaContainer[]) => ForcaContainer[]
): Promise<void> {
  const run = async (): Promise<void> => {
    const next = change(await readContainers())
    cached = Promise.resolve(next)
    const path = filePath()
    await writeFile(`${path}.tmp`, JSON.stringify({ containers: next }, null, 2))
    await rename(`${path}.tmp`, path)
  }
  writes = writes.then(run, run)
  return writes
}
