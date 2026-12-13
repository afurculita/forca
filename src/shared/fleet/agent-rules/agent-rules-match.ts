// Which rule answers a tool call. Deny beats ask, and ask beats allow, wherever each rule lives.
// A shell command is allowed only when every part of it is; a deny on any part denies it all.
import {
  normalizeClaudePermissionRule,
  validateClaudePermissionRule
} from '../../claude/permission-rules/claude-permission-rules'
import { absoluteRulePath, absoluteRulePattern, rulePathMatches } from './agent-rules-paths'
import { agentRuleShellParts, runnerReadings, stripEnvAssignments } from './agent-rules-shell'
import type {
  AgentRuleKind,
  AgentRuleList,
  AgentRuleMatch,
  AgentRuleRequest,
  AgentRuleScope,
  AgentRuleSet
} from './agent-rules-types'

type ParsedRule = { tool: string; kind: AgentRuleKind; content: string | null }
type Candidate = { parsed: ParsedRule; match: AgentRuleMatch }

const KIND_BY_TOOL: Record<string, AgentRuleKind> = {
  Bash: 'shell',
  PowerShell: 'shell',
  Edit: 'edit',
  Write: 'edit',
  MultiEdit: 'edit',
  NotebookEdit: 'edit',
  Read: 'read',
  Grep: 'read',
  Glob: 'read',
  LS: 'read',
  WebFetch: 'fetch'
}

export function agentRuleKindForTool(tool: string): AgentRuleKind {
  return KIND_BY_TOOL[tool] ?? (tool.startsWith('mcp__') ? 'mcp' : 'other')
}

/** `Tool` or `Tool(content)`; null for text that isn't a rule. */
export function parseAgentRule(rule: string): ParsedRule | null {
  const value = normalizeClaudePermissionRule(rule)
  if (validateClaudePermissionRule(value) !== null) {
    return null
  }
  const open = value.indexOf('(')
  const tool = open === -1 ? value : value.slice(0, open)
  const content = open === -1 ? null : value.slice(open + 1, -1).trim()
  return { tool, kind: agentRuleKindForTool(tool), content: content === '*' ? null : content }
}

const fold = (text: string): string => text.replace(/[ \t]+/g, ' ').trim()
const escape = (text: string): string => text.replace(/[.+?^${}()|[\]\\]/g, '\\$&')

/** `pnpm test:*` (or `pnpm test *`) is a prefix that ends at a word; other `*` match any text. */
export function shellPatternMatches(content: string, command: string): boolean {
  const pattern = fold(content)
  const text = fold(command)
  const prefix = /(?::\*| \*)$/.test(pattern) ? pattern.slice(0, -2).trimEnd() : null
  if (prefix !== null && !prefix.includes('*')) {
    return text === prefix || text.startsWith(`${prefix} `)
  }
  if (!pattern.includes('*')) {
    return text === pattern
  }
  const source = (prefix ?? pattern).split('*').map(escape).join('.*')
  return new RegExp(`^${source}${prefix !== null ? '(?: .*)?' : ''}$`, 's').test(text)
}

function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase()
  } catch {
    return null
  }
}

function domainMatches(content: string, url: string | undefined): boolean {
  const host = url ? hostOf(url) : null
  const domain = content.startsWith('domain:') ? content.slice(7).trim().toLowerCase() : null
  if (!host || !domain) {
    return false
  }
  return domain.startsWith('*.') ? host.endsWith(domain.slice(1)) : host === domain
}

function toolNameMatches(rule: ParsedRule, toolName: string): boolean {
  if (rule.content !== null) {
    return false
  }
  if (rule.kind !== 'mcp') {
    return rule.tool === toolName
  }
  // `mcp__server` and `mcp__server__*` name every tool of one server.
  const server = rule.tool.replace(/__\*$/, '')
  return (
    toolName === rule.tool ||
    (server.split('__').length === 2 && toolName.startsWith(`${server}__`))
  )
}

/** Whether one path rule names every path (allow) or any path (deny, ask) of the call. */
function pathsMatch(
  rule: ParsedRule,
  request: AgentRuleRequest,
  home: string | null,
  every: boolean
): boolean {
  if (rule.content === null) {
    return true
  }
  const pattern = absoluteRulePattern(rule.content, request.cwd, home)
  const paths = request.paths.map((path) => absoluteRulePath(path, request.cwd, home))
  if (!pattern || paths.length === 0) {
    return false
  }
  const hit = (path: string | null): boolean => path !== null && rulePathMatches(pattern, path)
  return every ? paths.every(hit) : paths.some(hit)
}

function candidates(set: AgentRuleSet, list: AgentRuleList): Candidate[] {
  const out: Candidate[] = []
  const scopes: [AgentRuleScope, AgentRuleSet['all'] | null][] = [
    ['project', set.project],
    ['all', set.all]
  ]
  for (const [scope, lists] of scopes) {
    for (const rule of lists?.[list] ?? []) {
      const parsed = parseAgentRule(rule)
      if (parsed) {
        out.push({ parsed, match: { decision: list, rule: rule.trim(), scope } })
      }
    }
  }
  return out
}

function shellMatch(
  set: AgentRuleSet,
  command: string,
  sameKind: (candidate: Candidate) => boolean
): AgentRuleMatch | null {
  const { parts, opaque } = agentRuleShellParts(command)
  for (const list of ['deny', 'ask'] as const) {
    const rules = candidates(set, list).filter(sameKind)
    // An empty command still meets a rule for every command (`Bash`).
    for (const part of parts.length > 0 ? parts : ['']) {
      const readings = new Set([part, stripEnvAssignments(part), ...runnerReadings(part)])
      const found = rules.find(
        ({ parsed }) =>
          parsed.content === null ||
          [...readings].some((reading) => shellPatternMatches(parsed.content ?? '', reading))
      )
      if (found) {
        return found.match
      }
    }
  }
  if (opaque || parts.length === 0) {
    return null
  }
  const allows = candidates(set, 'allow').filter(sameKind)
  let first: AgentRuleMatch | null = null
  for (const part of parts) {
    const found = allows.find(
      ({ parsed }) => parsed.content === null || shellPatternMatches(parsed.content, part)
    )
    if (!found) {
      return null
    }
    first ??= found.match
  }
  return first
}

/** The rule that answers this call, or null when none does and the agent's own mode decides. */
export function matchAgentRules(
  set: AgentRuleSet,
  request: AgentRuleRequest,
  home: string | null = null
): AgentRuleMatch | null {
  const sameKind = ({ parsed }: Candidate): boolean =>
    parsed.kind === request.kind &&
    (parsed.kind === 'shell' ||
      parsed.kind === 'edit' ||
      parsed.kind === 'read' ||
      parsed.kind === 'fetch' ||
      toolNameMatches(parsed, request.toolName))
  if (request.kind === 'shell') {
    return request.command === undefined ? null : shellMatch(set, request.command, sameKind)
  }
  const matches = (candidate: Candidate, every: boolean): boolean => {
    if (!sameKind(candidate)) {
      return false
    }
    const { parsed } = candidate
    if (parsed.kind === 'edit' || parsed.kind === 'read') {
      return pathsMatch(parsed, request, home, every)
    }
    if (parsed.kind === 'fetch') {
      return parsed.content === null || domainMatches(parsed.content, request.url)
    }
    return true
  }
  for (const list of ['deny', 'ask'] as const) {
    const found = candidates(set, list).find((candidate) => matches(candidate, false))
    if (found) {
      return found.match
    }
  }
  return candidates(set, 'allow').find((candidate) => matches(candidate, true))?.match ?? null
}
