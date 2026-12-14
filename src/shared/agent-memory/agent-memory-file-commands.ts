// Forca fork: `orca memory mcp`'s `memory` tool, shaped like Anthropic's memory tool (view, create,
// str_replace, insert, delete, rename under /memories), so prompts written for it work on Orca's
// memory. The two files are You's and this project's MEMORY.md. An edit is never written as a
// file: the lines it adds, changes and drops become memory.add, memory.replace and memory.forget,
// so every line still passes Orca's checks and rules still wait in the inbox.
import { parseBotMemoryFacts } from '../bot-memory-lines'

export const MEMORY_FILES_ROOT = '/memories'

export type MemoryFileScope = 'you' | 'project'

export type MemoryFileCommand =
  | { command: 'view'; path: string; view_range?: readonly number[] }
  | { command: 'create'; path: string; file_text: string }
  | { command: 'str_replace'; path: string; old_str: string; new_str: string }
  | { command: 'insert'; path: string; insert_line: number; insert_text: string }
  | { command: 'delete'; path: string }
  | { command: 'rename'; old_path: string; new_path: string }

export type MemoryFileChanges = {
  replaced: { from: string; to: string }[]
  forgotten: string[]
  added: string[]
}

const FILES: Record<string, MemoryFileScope> = {
  [`${MEMORY_FILES_ROOT}/you.md`]: 'you',
  [`${MEMORY_FILES_ROOT}/project.md`]: 'project'
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const str = (args: Record<string, unknown>, key: string): string | null =>
  typeof args[key] === 'string' ? args[key] : null

/** The tool's arguments as one command, or why they aren't one. */
export function parseMemoryFileCommand(args: unknown): MemoryFileCommand | string {
  if (!isRecord(args)) {
    return 'Missing arguments.'
  }
  const path = str(args, 'path')
  const missing = (key: string): string => `Missing ${key}.`
  switch (args.command) {
    case 'view': {
      const range = Array.isArray(args.view_range)
        ? args.view_range.filter((value) => typeof value === 'number')
        : undefined
      return path === null ? missing('path') : { command: 'view', path, view_range: range }
    }
    case 'create': {
      const fileText = str(args, 'file_text')
      return path === null || fileText === null
        ? missing('path or file_text')
        : { command: 'create', path, file_text: fileText }
    }
    case 'str_replace': {
      const oldStr = str(args, 'old_str')
      return path === null || oldStr === null
        ? missing('path or old_str')
        : { command: 'str_replace', path, old_str: oldStr, new_str: str(args, 'new_str') ?? '' }
    }
    case 'insert': {
      const text = str(args, 'insert_text')
      const line = typeof args.insert_line === 'number' ? args.insert_line : null
      return path === null || text === null || line === null
        ? missing('path, insert_line or insert_text')
        : { command: 'insert', path, insert_line: line, insert_text: text }
    }
    case 'delete':
      return path === null ? missing('path') : { command: 'delete', path }
    case 'rename':
      return {
        command: 'rename',
        old_path: str(args, 'old_path') ?? '',
        new_path: str(args, 'new_path') ?? ''
      }
    default:
      return 'command must be view, create, str_replace, insert, delete or rename.'
  }
}

/** Which scope a path names: a scope, the folder itself (null), or not ours (undefined). */
export function memoryFileScope(path: string): MemoryFileScope | null | undefined {
  const clean = path.replace(/\/+$/, '')
  if (clean === MEMORY_FILES_ROOT) {
    return null
  }
  return FILES[clean]
}

export function memoryFilesListing(files: readonly { name: string; label: string }[]): string {
  return [
    `Directory: ${MEMORY_FILES_ROOT}`,
    ...files.map(({ name, label }) => `- ${MEMORY_FILES_ROOT}/${name} (${label})`)
  ].join('\n')
}

/** The file with 1-based line numbers, as Anthropic's memory tool shows it. */
export function memoryFileNumbered(text: string, range?: readonly number[]): string {
  const lines = text.split('\n')
  const start = Math.max(1, range?.[0] ?? 1)
  const end = range?.[1] === undefined || range[1] === -1 ? lines.length : range[1]
  return lines
    .slice(start - 1, end)
    .map((line, index) => `${String(start + index).padStart(6)}\t${line}`)
    .join('\n')
}

/** The file after an edit command, or why it can't apply. */
export function applyMemoryFileEdit(before: string, command: MemoryFileCommand): string | Error {
  switch (command.command) {
    case 'create':
      return command.file_text
    case 'str_replace': {
      const count = before.split(command.old_str).length - 1
      if (command.old_str === '' || count === 0) {
        return new Error(`No text matches old_str in ${command.path}.`)
      }
      if (count > 1) {
        return new Error(
          `old_str matches ${count} places in ${command.path}; give more of the line.`
        )
      }
      return before.replace(command.old_str, () => command.new_str)
    }
    case 'insert': {
      const lines = before.split('\n')
      if (command.insert_line < 0 || command.insert_line > lines.length) {
        return new Error(`insert_line must be between 0 and ${lines.length}.`)
      }
      lines.splice(command.insert_line, 0, ...command.insert_text.replace(/\n$/, '').split('\n'))
      return lines.join('\n')
    }
    case 'view':
      return before
    case 'delete':
      return new Error(
        "The memory files can't be deleted. Forget lines instead: str_replace a line with an empty new_str."
      )
    case 'rename':
      return new Error("The memory files can't be renamed; there are only you.md and project.md.")
  }
}

const texts = (file: string): string[] => parseBotMemoryFacts(file).map((fact) => fact.text)

/** Fact by fact, what an edit changed. A dropped fact and a new one in its place are a replace. */
export function memoryFileChanges(before: string, after: string): MemoryFileChanges {
  const left = new Map<string, number>()
  for (const text of texts(after)) {
    left.set(text, (left.get(text) ?? 0) + 1)
  }
  const dropped: string[] = []
  for (const text of texts(before)) {
    const count = left.get(text) ?? 0
    if (count > 0) {
      left.set(text, count - 1)
    } else {
      dropped.push(text)
    }
  }
  const kept = new Map<string, number>()
  for (const text of texts(before)) {
    kept.set(text, (kept.get(text) ?? 0) + 1)
  }
  const added = texts(after).filter((text) => {
    const count = kept.get(text) ?? 0
    kept.set(text, count - 1)
    return count <= 0
  })
  const pairs = Math.min(dropped.length, added.length)
  return {
    replaced: dropped.slice(0, pairs).map((from, index) => ({ from, to: added[index] })),
    forgotten: dropped.slice(pairs),
    added: added.slice(pairs)
  }
}
