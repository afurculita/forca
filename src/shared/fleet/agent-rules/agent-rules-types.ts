// Forca fork: one set of allow / ask / deny rules for every agent (fleet/plans/agent-rules-sandbox.md).
// Rules use Claude Code's words (`Bash(pnpm test:*)`, `Edit(src/**)`), so they read the same everywhere.
import {
  CLAUDE_PERMISSION_LISTS,
  type ClaudePermissionList
} from '../../claude/permission-rules/claude-permission-rules'

export const AGENT_RULE_LISTS = CLAUDE_PERMISSION_LISTS
export type AgentRuleList = ClaudePermissionList
export type AgentRuleLists = Record<AgentRuleList, string[]>

/** `all`: every project on this host. `project`: one project, by its repo id on this host. */
export const AGENT_RULE_SCOPES = ['all', 'project'] as const
export type AgentRuleScope = (typeof AGENT_RULE_SCOPES)[number]

/** What a tool call does, across agents' own tool names. */
export type AgentRuleKind = 'shell' | 'edit' | 'read' | 'fetch' | 'mcp' | 'other'

/** One agent's tool call, in the words the rules use. */
export type AgentRuleRequest = {
  /** Which agent asked (`claude`, `codex`, an ACP agent's id); for logs and the chat line only. */
  agent: string
  kind: AgentRuleKind
  /** The agent's own tool name; `other` and `mcp` rules match it. */
  toolName: string
  /** The shell command, for `shell`. */
  command?: string
  /** Files the call reads or changes, absolute or relative to `cwd`. */
  paths: string[]
  /** The address, for `fetch`. */
  url?: string
  /** Where the agent runs; relative paths and patterns start here. */
  cwd: string | null
}

/** The rules that apply to one call: every project's, and its own project's when it has one. */
export type AgentRuleSet = { all: AgentRuleLists; project: AgentRuleLists | null }

/** The rule that answered a call, and from which list and scope. */
export type AgentRuleMatch = { decision: AgentRuleList; rule: string; scope: AgentRuleScope }

export function emptyAgentRuleLists(): AgentRuleLists {
  return { allow: [], ask: [], deny: [] }
}

/** The rules a host keeps: every project's, and each project's by repo id. */
export type AgentRulesConfig = {
  all: AgentRuleLists
  /** `path` is the project's main folder on this host, so a worktree's calls find its rules. */
  projects: Record<string, AgentRuleLists & { path: string }>
}

export type AgentRuleChangeRefusal = 'invalid-rule' | 'duplicate' | 'not-found' | 'unsupported-repo'

export type AgentRuleChangeResult =
  | { ok: true; rules: AgentRuleLists }
  | { ok: false; reason: AgentRuleChangeRefusal; rules: AgentRuleLists | null }
