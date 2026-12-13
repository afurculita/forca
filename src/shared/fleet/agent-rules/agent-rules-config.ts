// The rules a host keeps, read from disk leniently and changed one rule at a time. Pure.
import {
  normalizeClaudePermissionRule,
  validateClaudePermissionRule
} from '../../claude/permission-rules/claude-permission-rules'
import {
  AGENT_RULE_LISTS,
  emptyAgentRuleLists,
  type AgentRuleChangeRefusal,
  type AgentRuleList,
  type AgentRuleLists,
  type AgentRuleSet,
  type AgentRulesConfig
} from './agent-rules-types'

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : null
}

/** Text rules only, trimmed, valid and each once; anything else in the file is dropped. */
function normalizeLists(raw: unknown): AgentRuleLists {
  const source = record(raw)
  const lists = emptyAgentRuleLists()
  for (const list of AGENT_RULE_LISTS) {
    const entries = source?.[list]
    if (!Array.isArray(entries)) {
      continue
    }
    for (const entry of entries) {
      const rule = typeof entry === 'string' ? normalizeClaudePermissionRule(entry) : ''
      if (rule && validateClaudePermissionRule(rule) === null && !lists[list].includes(rule)) {
        lists[list].push(rule)
      }
    }
  }
  return lists
}

export function normalizeAgentRulesConfig(raw: unknown): AgentRulesConfig {
  const source = record(raw)
  const projects: AgentRulesConfig['projects'] = {}
  for (const [repoId, value] of Object.entries(record(source?.projects) ?? {})) {
    const path = record(value)?.path
    if (typeof path === 'string' && path) {
      projects[repoId] = { path, ...normalizeLists(value) }
    }
  }
  return { all: normalizeLists(source?.all), projects }
}

export type AgentRuleChange = {
  /** Null for every project's rules; else one project, by repo id, at its main folder. */
  project: { repo: string; path: string } | null
  list: AgentRuleList
  action: 'add' | 'remove'
  rule: string
}

export type AgentRulesConfigChange =
  | { ok: true; config: AgentRulesConfig; rules: AgentRuleLists }
  | { ok: false; reason: AgentRuleChangeRefusal }

function listsOf(lists: AgentRuleLists): AgentRuleLists {
  return { allow: [...lists.allow], ask: [...lists.ask], deny: [...lists.deny] }
}

/** The config after one add or remove, or why it is refused. A rule lives in one list at a time:
 *  adding it to another list moves it, so a rule never both allows and denies. */
export function changeAgentRulesConfig(
  config: AgentRulesConfig,
  change: AgentRuleChange
): AgentRulesConfigChange {
  const rule = normalizeClaudePermissionRule(change.rule)
  if (change.action === 'add' && validateClaudePermissionRule(rule) !== null) {
    return { ok: false, reason: 'invalid-rule' }
  }
  const current = change.project
    ? (config.projects[change.project.repo] ?? emptyAgentRuleLists())
    : config.all
  const lists = listsOf(current)
  const present = lists[change.list].includes(rule)
  if (change.action === 'add' && present) {
    return { ok: false, reason: 'duplicate' }
  }
  if (change.action === 'remove' && !present) {
    return { ok: false, reason: 'not-found' }
  }
  for (const list of AGENT_RULE_LISTS) {
    lists[list] = lists[list].filter((entry) => entry !== rule)
  }
  if (change.action === 'add') {
    lists[change.list].push(rule)
  }
  if (!change.project) {
    return { ok: true, config: { ...config, all: lists }, rules: lists }
  }
  const projects = { ...config.projects }
  const empty = AGENT_RULE_LISTS.every((list) => lists[list].length === 0)
  if (empty) {
    delete projects[change.project.repo]
  } else {
    projects[change.project.repo] = { path: change.project.path, ...lists }
  }
  return { ok: true, config: { ...config, projects }, rules: lists }
}

/** The rules a call meets: every project's, plus those of each project it runs in (merged). */
export function agentRuleSetFor(
  config: AgentRulesConfig,
  repoIds: readonly string[]
): AgentRuleSet {
  const own = repoIds.map((id) => config.projects[id]).filter((lists) => lists !== undefined)
  if (own.length === 0) {
    return { all: config.all, project: null }
  }
  const project = emptyAgentRuleLists()
  for (const lists of own) {
    for (const list of AGENT_RULE_LISTS) {
      project[list].push(...lists[list].filter((rule) => !project[list].includes(rule)))
    }
  }
  return { all: config.all, project }
}

/** True when no rule exists anywhere, so callers can skip reading a call at all. */
export function agentRulesConfigEmpty(config: AgentRulesConfig): boolean {
  return (
    AGENT_RULE_LISTS.every((list) => config.all[list].length === 0) &&
    Object.keys(config.projects).length === 0
  )
}

/** The rules Claude's settings hold that a list here lacks; Claude's own files stay as they are. */
export function agentRulesToImport(
  existing: AgentRuleLists,
  claude: readonly Partial<Record<AgentRuleList, readonly string[]>>[]
): { list: AgentRuleList; rule: string }[] {
  const out: { list: AgentRuleList; rule: string }[] = []
  const seen = new Set(AGENT_RULE_LISTS.flatMap((list) => existing[list]))
  // Deny first, so a rule two files disagree on is imported where it is strictest.
  for (const list of ['deny', 'ask', 'allow'] as const) {
    for (const file of claude) {
      for (const raw of file[list] ?? []) {
        const rule = normalizeClaudePermissionRule(raw)
        if (rule && validateClaudePermissionRule(rule) === null && !seen.has(rule)) {
          seen.add(rule)
          out.push({ list, rule })
        }
      }
    }
  }
  return out
}
