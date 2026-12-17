import { readdir, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { writeFileAtomic } from '../atomic-write'
import { fleetTrackersDir } from '../tracker-config-store'
import { normalizeLocalTask, type LocalTask } from './local-task-model'
import { jsonRecord } from '../../../../shared/fleet/trackers/json-record'
import {
  localTaskFileName,
  localTaskIdFromFileName,
  parseLocalTaskMarkdown,
  serializeLocalTaskMarkdown
} from './local-task-markdown'

/** What one write changes: tasks to save (new or changed) and task ids to remove. */
export type LocalTaskChange<T> = { save?: LocalTask | LocalTask[]; remove?: number[]; result: T }

export type LocalTaskStore = {
  list(): Promise<LocalTask[]>
  /** Runs read-modify-write steps one at a time for this store. */
  write<T>(change: (tasks: LocalTask[]) => LocalTaskChange<T>): Promise<T>
}

const savesOf = (save: LocalTask | LocalTask[] | undefined): LocalTask[] =>
  save === undefined ? [] : Array.isArray(save) ? save : [save]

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

/** A project's file in the app data folder, which exists once it has kept tasks there. */
export function appDataTaskFile(repoId: string): string {
  return join(fleetTrackersDir(), 'local', `${Buffer.from(repoId).toString('base64url')}.json`)
}

/** One JSON file per project under ~/.orca/fleet-trackers/local/. */
export function appDataTaskStore(repoId: string): LocalTaskStore {
  const file = appDataTaskFile(repoId)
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
        const { save, remove = [], result } = change(tasks)
        const saves = savesOf(save)
        if (saves.length || remove.length) {
          for (const task of saves) {
            const index = tasks.findIndex((candidate) => candidate.id === task.id)
            if (index !== -1) {
              tasks[index] = task
            } else {
              tasks.push(task)
            }
          }
          const gone = new Set(remove)
          const body: AppStoreFile = { version: 1, tasks: tasks.filter((t) => !gone.has(t.id)) }
          await writeFileAtomic(file, `${JSON.stringify(body, null, 2)}\n`)
        }
        return result
      })
  }
}

/** One Markdown file per task in `dir` (by default `<repo>/.orca/tasks/`), tracked by git. */
export function folderTaskStore(dir: string): LocalTaskStore {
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
        const { save, remove = [], result } = change(entries.map((entry) => entry.task))
        for (const task of savesOf(save)) {
          const fileName = localTaskFileName(task)
          await writeFileAtomic(join(dir, fileName), serializeLocalTaskMarkdown(task))
          // A new title renames the file; drop the old name.
          for (const entry of entries) {
            if (entry.task.id === task.id && entry.fileName !== fileName) {
              await rm(join(dir, entry.fileName), { force: true })
            }
          }
        }
        const gone = new Set(remove)
        for (const entry of entries) {
          if (gone.has(entry.task.id)) {
            await rm(join(dir, entry.fileName), { force: true })
          }
        }
        return result
      })
  }
}
