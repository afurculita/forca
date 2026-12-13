import { mkdir, readdir, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { writeFileAtomically } from '../../../filesystem/atomic-file-publication'
import { fleetTrackersDir } from '../tracker-config-store'
import { normalizeLocalTask, type LocalTask } from './local-task-model'
import { jsonRecord } from '../../../../shared/fleet/trackers/json-record'
import {
  localTaskFileName,
  localTaskIdFromFileName,
  parseLocalTaskMarkdown,
  serializeLocalTaskMarkdown
} from './local-task-markdown'

export type LocalTaskStore = {
  list(): Promise<LocalTask[]>
  /** Runs read-modify-write steps one at a time for this store. */
  write<T>(change: (tasks: LocalTask[]) => { save?: LocalTask; result: T }): Promise<T>
}

const queues = new Map<string, Promise<unknown>>()

function serialized<T>(key: string, run: () => Promise<T>): Promise<T> {
  const previous = queues.get(key) ?? Promise.resolve()
  const next = previous.then(run, run)
  queues.set(
    key,
    next.catch(() => undefined)
  )
  return next
}

function isMissing(error: unknown): boolean {
  const code = error instanceof Error && 'code' in error ? error.code : null
  return code === 'ENOENT' || code === 'ENOTDIR'
}

type AppStoreFile = { version: 1; tasks: LocalTask[] }

/** One JSON file per project under ~/.orca/fleet-trackers/local/. */
export function appDataTaskStore(repoId: string): LocalTaskStore {
  const dir = join(fleetTrackersDir(), 'local')
  const file = join(dir, `${Buffer.from(repoId).toString('base64url')}.json`)
  const read = async (): Promise<LocalTask[]> => {
    try {
      const tasks = jsonRecord(JSON.parse(await readFile(file, 'utf8')))?.tasks
      return Array.isArray(tasks)
        ? tasks.map(normalizeLocalTask).filter((task): task is LocalTask => task !== null)
        : []
    } catch (error) {
      if (isMissing(error)) {
        return []
      }
      throw error
    }
  }
  return {
    list: read,
    write: (change) =>
      serialized(file, async () => {
        const tasks = await read()
        const { save, result } = change(tasks)
        if (save) {
          const index = tasks.findIndex((task) => task.id === save.id)
          if (index !== -1) {
            tasks[index] = save
          } else {
            tasks.push(save)
          }
          await mkdir(dir, { recursive: true })
          const body: AppStoreFile = { version: 1, tasks }
          writeFileAtomically(file, `${JSON.stringify(body, null, 2)}\n`)
        }
        return result
      })
  }
}

/** One Markdown file per task in `<repo>/.orca/tasks/`, tracked by git. */
export function repoTaskStore(repoPath: string): LocalTaskStore {
  const dir = join(repoPath, '.orca', 'tasks')
  const readAll = async (): Promise<{ task: LocalTask; fileName: string }[]> => {
    let names: string[]
    try {
      names = await readdir(dir)
    } catch (error) {
      if (isMissing(error)) {
        return []
      }
      throw error
    }
    const entries: { task: LocalTask; fileName: string }[] = []
    for (const name of names.sort()) {
      const id = localTaskIdFromFileName(name)
      if (id === null) {
        continue
      }
      const text = await readFile(join(dir, name), 'utf8').catch(() => null)
      if (text !== null) {
        entries.push({ task: parseLocalTaskMarkdown(text, id), fileName: name })
      }
    }
    return entries
  }
  return {
    list: async () => (await readAll()).map((entry) => entry.task),
    write: (change) =>
      serialized(dir, async () => {
        const entries = await readAll()
        const { save, result } = change(entries.map((entry) => entry.task))
        if (save) {
          await mkdir(dir, { recursive: true })
          const fileName = localTaskFileName(save)
          writeFileAtomically(join(dir, fileName), serializeLocalTaskMarkdown(save))
          // A new title renames the file; drop the old name.
          for (const entry of entries) {
            if (entry.task.id === save.id && entry.fileName !== fileName) {
              await rm(join(dir, entry.fileName), { force: true })
            }
          }
        }
        return result
      })
  }
}
