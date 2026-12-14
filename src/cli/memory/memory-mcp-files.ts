// Forca fork: the `memory` tool of `orca memory mcp`, Anthropic's memory-tool commands over You's
// and this project's MEMORY.md. The edit is worked out on the text, then sent line by line through
// memory.replace, memory.forget and memory.add, so it passes the same checks as any other save.
import {
  applyMemoryFileEdit,
  MEMORY_FILES_ROOT,
  memoryFileChanges,
  memoryFileNumbered,
  memoryFileScope,
  memoryFilesListing,
  parseMemoryFileCommand,
  type MemoryFileScope
} from '../../shared/agent-memory/agent-memory-file-commands'
import type { HandlerContext } from '../dispatch/dispatch'

type Shown = { scope: string; label: string; lines: string[]; omitted: number }
type Saved = { status: 'saved' | 'inbox' }

export const MEMORY_FILES_TOOL = {
  name: 'memory',
  description: [
    `The shared memory as two files under ${MEMORY_FILES_ROOT}: you.md (the person's preferences and rules) and project.md (this repo's decisions, lessons and facts).`,
    "Commands as in Anthropic's memory tool: view, create, str_replace, insert. One fact per line, never a secret.",
    'Each changed line is saved through Orca: rules, preferences and decisions wait in the inbox for the person, and a removed line stays in the archive.'
  ].join(' '),
  inputSchema: {
    type: 'object',
    properties: {
      command: {
        type: 'string',
        enum: ['view', 'create', 'str_replace', 'insert', 'delete', 'rename']
      },
      path: { type: 'string' },
      view_range: { type: 'array', items: { type: 'integer' } },
      file_text: { type: 'string' },
      old_str: { type: 'string' },
      new_str: { type: 'string' },
      insert_line: { type: 'integer' },
      insert_text: { type: 'string' },
      old_path: { type: 'string' },
      new_path: { type: 'string' }
    },
    required: ['command']
  }
}

async function shownFile(ctx: HandlerContext, scope: MemoryFileScope): Promise<Shown | null> {
  const { result } = await ctx.client.call<{ scopes: Shown[] }>('memory.show', {
    scope,
    cwd: ctx.cwd,
    via: 'mcp'
  })
  return result.scopes[0] ?? null
}

const fileText = (shown: Shown): string => shown.lines.join('\n')

async function failedText(work: Promise<unknown>): Promise<string | null> {
  try {
    await work
    return null
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
}

/** Sends each changed line through Orca and says what became of it. */
async function saveChanges(
  ctx: HandlerContext,
  scope: MemoryFileScope,
  before: string,
  after: string
): Promise<string[]> {
  const changes = memoryFileChanges(before, after)
  const where = { scope, cwd: ctx.cwd, via: 'mcp' }
  const report: string[] = []
  for (const { from, to } of changes.replaced) {
    const error = await failedText(
      ctx.client.call('memory.replace', { ...where, words: from, with: to })
    )
    report.push(error ? `Not replaced "${from}": ${error}` : `Replaced "${from}" with "${to}".`)
  }
  for (const words of changes.forgotten) {
    const error = await failedText(ctx.client.call('memory.forget', { ...where, words }))
    report.push(error ? `Not forgotten "${words}": ${error}` : `Forgot "${words}".`)
  }
  for (const fact of changes.added) {
    try {
      const { result } = await ctx.client.call<Saved>('memory.add', { ...where, fact })
      report.push(
        result.status === 'inbox'
          ? `"${fact}" waits in the inbox for the person.`
          : `Saved "${fact}".`
      )
    } catch (error) {
      report.push(`Not saved "${fact}": ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  return report.length > 0 ? report : ['Nothing changed.']
}

/** The tool's answer as text, and whether it is an error. */
export async function memoryFilesAnswer(
  ctx: HandlerContext,
  args: Record<string, unknown>
): Promise<{ text: string; isError: boolean }> {
  const command = parseMemoryFileCommand(args)
  if (typeof command === 'string') {
    return { text: command, isError: true }
  }
  if (command.command === 'rename') {
    const refused = applyMemoryFileEdit('', command)
    return { text: refused instanceof Error ? refused.message : '', isError: true }
  }
  const scope = memoryFileScope(command.path)
  if (scope === undefined) {
    return {
      text: `${command.path} doesn't exist. The files are ${MEMORY_FILES_ROOT}/you.md and ${MEMORY_FILES_ROOT}/project.md.`,
      isError: true
    }
  }
  if (scope === null) {
    if (command.command !== 'view') {
      return { text: `${MEMORY_FILES_ROOT} is a folder; name a file in it.`, isError: true }
    }
    const project = await shownFile(ctx, 'project').catch(() => null)
    const files = [{ name: 'you.md', label: 'You' }]
    if (project) {
      files.push({ name: 'project.md', label: project.label })
    }
    return { text: memoryFilesListing(files), isError: false }
  }
  const shown = await shownFile(ctx, scope)
  if (!shown) {
    return { text: `${command.path} has no project here: run in a repo Orca knows.`, isError: true }
  }
  const before = fileText(shown)
  if (command.command === 'view') {
    const more = shown.omitted > 0 ? `\n(${shown.omitted} more lines not shown)` : ''
    return { text: `${memoryFileNumbered(before, command.view_range)}${more}`, isError: false }
  }
  const after = applyMemoryFileEdit(before, command)
  if (after instanceof Error) {
    return { text: after.message, isError: true }
  }
  const report = await saveChanges(ctx, scope, before, after)
  return { text: report.join('\n'), isError: report.some((line) => line.startsWith('Not ')) }
}
