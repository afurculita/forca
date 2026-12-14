// Forca fork: reads the end of a background command's output on the chat's host, for its card.
// Claude Code writes each background command's output to
// <tmp>/claude-<uid>/<project>/<session>/tasks/<task id>.output; the task id is all the card has.
import { open, readdir, stat } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {
  COMMAND_OUTPUT_TAIL_BYTES,
  COMMAND_OUTPUT_TAIL_MAX_BYTES,
  COMMAND_OUTPUT_TASK_ID,
  cleanCommandOutput,
  type CommandOutputTail
} from '../../../shared/fleet/command-output/command-output-text'

// A miss is looked for again only after this long: a search reads every session folder.
const MISS_RETRY_MS = 10_000
const found = new Map<string, string>()
const missed = new Map<string, number>()

/** The folders Claude Code keeps its per-user temp files in, on this host. */
export function claudeTempRoots(env: NodeJS.ProcessEnv = process.env): string[] {
  const uid = typeof process.getuid === 'function' ? process.getuid() : null
  const bases = [env.CLAUDE_CODE_TMPDIR, process.platform === 'win32' ? null : '/tmp', os.tmpdir()]
  const roots = new Set<string>()
  for (const base of bases) {
    if (base) {
      roots.add(path.join(base, uid === null ? 'claude' : `claude-${uid}`))
    }
  }
  return [...roots]
}

async function folders(dir: string): Promise<string[]> {
  try {
    const entries = await readdir(dir, { withFileTypes: true })
    return entries.filter((entry) => entry.isDirectory()).map((entry) => path.join(dir, entry.name))
  } catch {
    return []
  }
}

async function isFile(file: string): Promise<boolean> {
  try {
    return (await stat(file)).isFile()
  } catch {
    return false
  }
}

/** Where a task's output file is, or null when no session folder has it. */
export async function findCommandOutputFile(
  taskId: string,
  roots: readonly string[] = claudeTempRoots()
): Promise<string | null> {
  if (!COMMAND_OUTPUT_TASK_ID.test(taskId)) {
    return null
  }
  const known = found.get(taskId)
  if (known && (await isFile(known))) {
    return known
  }
  const lastMiss = missed.get(taskId)
  if (lastMiss !== undefined && Date.now() - lastMiss < MISS_RETRY_MS) {
    return null
  }
  const name = `${taskId}.output`
  for (const root of roots) {
    for (const project of await folders(root)) {
      const sessions = await folders(project)
      const hits = await Promise.all(
        sessions.map(async (session) => {
          const file = path.join(session, 'tasks', name)
          return (await isFile(file)) ? file : null
        })
      )
      const hit = hits.find((file) => file !== null)
      if (hit) {
        found.set(taskId, hit)
        missed.delete(taskId)
        return hit
      }
    }
  }
  missed.set(taskId, Date.now())
  return null
}

/** The last `bytes` of a task's output as clean lines, or null when its file is not on this host. */
export async function readCommandOutputTail(
  request: { taskId: string; bytes?: number },
  roots?: readonly string[]
): Promise<CommandOutputTail | null> {
  const file = await findCommandOutputFile(request.taskId, roots)
  if (!file) {
    return null
  }
  const want = Math.min(
    COMMAND_OUTPUT_TAIL_MAX_BYTES,
    Math.max(1, request.bytes ?? COMMAND_OUTPUT_TAIL_BYTES)
  )
  const handle = await open(file, 'r')
  try {
    const { size } = await handle.stat()
    const start = Math.max(0, size - want)
    const buffer = Buffer.alloc(size - start)
    await handle.read(buffer, 0, buffer.length, start)
    const cut = start > 0
    return { text: cleanCommandOutput(buffer.toString('utf8'), cut), size, cut }
  } finally {
    await handle.close()
  }
}
