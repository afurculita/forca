// The rule "Always allow" offers for an approval card, built from what the card shows. The person
// can edit it before saving. Null when the card says too little to guess one.
import { agentRuleShellParts, stripEnvAssignments } from './agent-rules-shell'

export type AgentRuleSuggestionSource = { toolName?: string; title: string; detail?: string }

const SHELL_TOOLS = new Set(['Bash', 'PowerShell'])
const EDIT_TOOLS = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit'])
/** Codex names no tool on a command approval; its title says what it is. */
const CODEX_COMMAND_TITLE = 'Run a command?'
const SUBCOMMAND = /^[A-Za-z0-9][\w.:-]*$/
const TOOL_NAME = /^[A-Za-z0-9_]+$/

function fields(detail: string | undefined): Record<string, unknown> | null {
  if (!detail?.trim().startsWith('{')) {
    return null
  }
  try {
    const value: unknown = JSON.parse(detail)
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value))
      : null
  } catch {
    return null
  }
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

/** `Bash(pnpm test:*)` from `pnpm test --watch`: the program and its subcommand, when it has one. */
export function suggestShellRule(command: string): string | null {
  const first = agentRuleShellParts(command).parts[0]
  const words = first ? stripEnvAssignments(first).split(' ') : []
  const [program, subcommand] = words
  if (!program || /[()]/.test(program)) {
    return null
  }
  return subcommand && SUBCOMMAND.test(subcommand)
    ? `Bash(${program} ${subcommand}:*)`
    : `Bash(${program}:*)`
}

export function suggestAgentRule(source: AgentRuleSuggestionSource): string | null {
  const { toolName } = source
  const input = fields(source.detail)
  if (toolName?.startsWith('mcp__')) {
    return toolName
  }
  if (
    (toolName && SHELL_TOOLS.has(toolName)) ||
    (!toolName && source.title === CODEX_COMMAND_TITLE)
  ) {
    const command = text(input?.command) ?? (input ? null : text(source.detail))
    return command ? suggestShellRule(command) : null
  }
  if (toolName && EDIT_TOOLS.has(toolName)) {
    const path = text(input?.file_path) ?? text(input?.notebook_path)
    // `//` starts an absolute path in a rule.
    return path?.startsWith('/') ? `Edit(/${path})` : path ? `Edit(${path})` : 'Edit'
  }
  if (toolName === 'WebFetch') {
    try {
      const url = text(input?.url) ?? text(source.detail)
      return url ? `WebFetch(domain:${new URL(url).hostname})` : 'WebFetch'
    } catch {
      return 'WebFetch'
    }
  }
  return toolName && TOOL_NAME.test(toolName) ? toolName : null
}
