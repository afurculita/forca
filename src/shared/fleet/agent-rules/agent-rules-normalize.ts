// Each agent's own tool call, read into the request the rules check. Pure: no I/O.
import { agentRuleKindForTool } from './agent-rules-match'
import type { AgentRuleKind, AgentRuleRequest } from './agent-rules-types'

type JsonRecord = Record<string, unknown>

function record(value: unknown): JsonRecord | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : null
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined
}

/** A command given as text, or as argv words joined by spaces. */
function commandText(value: unknown): string | undefined {
  if (Array.isArray(value)) {
    const words = value.filter((word): word is string => typeof word === 'string')
    return words.length > 0 ? words.join(' ') : undefined
  }
  return text(value)
}

const PATH_KEYS = ['file_path', 'notebook_path', 'path', 'filePath', 'abs_path', 'absolute_path']

function inputPaths(input: JsonRecord | null): string[] {
  if (!input) {
    return []
  }
  const paths = PATH_KEYS.map((key) => text(input[key])).filter(
    (path): path is string => path !== undefined
  )
  for (const key of ['paths', 'file_paths']) {
    const list = input[key]
    if (Array.isArray(list)) {
      paths.push(...list.filter((path): path is string => typeof path === 'string'))
    }
  }
  return paths
}

/** A Claude Code tool call (chat or terminal): `Bash`, `Edit`, `Read`, `WebFetch`, `mcp__…`. */
export function claudeAgentRuleRequest(
  toolName: string,
  input: unknown,
  cwd: string | null,
  agent = 'claude'
): AgentRuleRequest {
  const fields = record(input)
  const kind = agentRuleKindForTool(toolName)
  const paths = inputPaths(fields)
  return {
    agent,
    kind,
    toolName,
    ...(kind === 'shell' ? { command: text(fields?.command) ?? '' } : {}),
    // Grep and Glob search where the agent runs when no path is named.
    paths: kind === 'read' && paths.length === 0 && cwd ? [cwd] : paths,
    ...(kind === 'fetch' && text(fields?.url) ? { url: text(fields?.url) } : {}),
    cwd
  }
}

/** Codex's `item/commandExecution/requestApproval`: the command, and where it runs. */
export function codexCommandAgentRuleRequest(
  params: unknown,
  cwd: string | null
): AgentRuleRequest {
  const fields = record(params)
  return {
    agent: 'codex',
    kind: 'shell',
    toolName: 'commandExecution',
    command: commandText(fields?.command) ?? '',
    paths: [],
    cwd: text(fields?.cwd) ?? cwd
  }
}

/** Codex's `item/fileChange/requestApproval`: every file the patch touches. The request names
 *  none in newer Codex, so `announced` carries the paths of the item it belongs to. */
export function codexFileChangeAgentRuleRequest(
  params: unknown,
  cwd: string | null,
  announced: readonly string[] = []
): AgentRuleRequest {
  const fields = record(params)
  const changes = Array.isArray(fields?.changes) ? fields.changes : []
  const named = changes.flatMap((change) => {
    const entry = record(change)
    return [text(entry?.path), text(record(entry?.kind)?.move_path)].filter(
      (path): path is string => path !== undefined
    )
  })
  return {
    agent: 'codex',
    kind: 'edit',
    toolName: 'fileChange',
    paths: [...new Set([...named, ...announced])],
    cwd: text(fields?.cwd) ?? text(fields?.grantRoot) ?? cwd
  }
}

const ACP_KINDS: Record<string, AgentRuleKind> = {
  execute: 'shell',
  edit: 'edit',
  delete: 'edit',
  move: 'edit',
  read: 'read',
  search: 'read',
  fetch: 'fetch'
}

/** An ACP `session/request_permission` tool call: its kind, title, raw input and locations. */
export function acpAgentRuleRequest(
  agent: string,
  toolCall: unknown,
  cwd: string | null
): AgentRuleRequest {
  const call = record(toolCall)
  const raw = record(call?.rawInput)
  const title = text(call?.title) ?? 'tool'
  const kind = ACP_KINDS[text(call?.kind) ?? ''] ?? (title.startsWith('mcp__') ? 'mcp' : 'other')
  const locations = Array.isArray(call?.locations) ? call.locations : []
  const paths = [
    ...locations
      .map((location) => text(record(location)?.path))
      .filter((path): path is string => path !== undefined),
    ...inputPaths(raw)
  ]
  const command = commandText(raw?.command) ?? commandText(raw?.cmd)
  return {
    agent,
    kind,
    toolName: title,
    // A run with no readable command still meets a rule for every command (`Bash`).
    ...(kind === 'shell' ? { command: command ?? '' } : {}),
    paths: [...new Set(paths)],
    ...(kind === 'fetch' && text(raw?.url) ? { url: text(raw?.url) } : {}),
    cwd: text(raw?.cwd) ?? cwd
  }
}
