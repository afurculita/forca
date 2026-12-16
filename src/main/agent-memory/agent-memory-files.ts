// Reads and changes of the memory's Markdown files. Every change to one file waits for the one
// before it, and lands whole (temp file, then rename), so two agents saving at once both stay.
import { randomUUID } from 'node:crypto'
import { appendFile, mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { errnoCodeOrUnknown } from '../../shared/errors/errno-code'

export type AgentMemoryFiles = {
  read: (path: string) => Promise<string | null>
  /** Applies `change` to the file's text (or `seed` when missing); writes only when it changed. */
  update: <T>(
    path: string,
    seed: string,
    change: (text: string) => { text: string; result: T }
  ) => Promise<T>
  append: (path: string, text: string) => Promise<void>
  /** Markdown files directly in `folder`, by name; none when it is missing. */
  markdownIn: (folder: string) => Promise<string[]>
}

// Told after every write, so the git sync can commit a few seconds later.
const writeListeners = new Set<(path: string) => void>()

export function onAgentMemoryWrite(listener: (path: string) => void): () => void {
  writeListeners.add(listener)
  return () => writeListeners.delete(listener)
}

const wrote = (path: string): void => {
  for (const listener of writeListeners) {
    listener(path)
  }
}

/** Forca fork: a change made outside these helpers (a removed note) still starts a sync. */
export const announceAgentMemoryWrite = (path: string): void => wrote(path)

export function createAgentMemoryFiles(): AgentMemoryFiles {
  const queues = new Map<string, Promise<unknown>>()
  const queued = <T>(path: string, work: () => Promise<T>): Promise<T> => {
    const run = (queues.get(path) ?? Promise.resolve()).then(work, work)
    const settled = run.catch(() => undefined)
    queues.set(path, settled)
    void settled.then(() => {
      if (queues.get(path) === settled) {
        queues.delete(path)
      }
    })
    return run
  }
  const read = async (path: string): Promise<string | null> => {
    try {
      return await readFile(path, 'utf8')
    } catch (error) {
      if (errnoCodeOrUnknown(error) === 'ENOENT') {
        return null
      }
      throw error
    }
  }
  return {
    read,
    update: (path, seed, change) =>
      queued(path, async () => {
        const before = await read(path)
        const { text, result } = change(before ?? seed)
        if (text !== before) {
          await writeWhole(path, text)
          wrote(path)
        }
        return result
      }),
    append: (path, text) =>
      queued(path, async () => {
        await mkdir(dirname(path), { recursive: true })
        await appendFile(path, text, 'utf8')
        wrote(path)
      }),
    markdownIn: async (folder) => {
      try {
        const names = await readdir(folder)
        return names.filter((name) => name.endsWith('.md')).sort()
      } catch (error) {
        if (errnoCodeOrUnknown(error) === 'ENOENT') {
          return []
        }
        throw error
      }
    }
  }
}

async function writeWhole(path: string, text: string): Promise<void> {
  await mkdir(dirname(path), { recursive: true })
  const temp = join(dirname(path), `.${randomUUID()}.tmp`)
  try {
    await writeFile(temp, text, 'utf8')
    await rename(temp, path)
  } catch (error) {
    await rm(temp, { force: true })
    throw error
  }
}
