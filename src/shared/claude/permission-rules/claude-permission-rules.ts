// Claude Code's permission rules (`permissions.allow|ask|deny` in its settings files), shared by
// the host that reads and writes them and the settings page that shows them.

export const CLAUDE_PERMISSION_LISTS = ['allow', 'ask', 'deny'] as const
export type ClaudePermissionList = (typeof CLAUDE_PERMISSION_LISTS)[number]

/** `user`: the user's own settings.json. `project`: the repo's shared .claude/settings.json.
 *  `project-local`: the repo's .claude/settings.local.json, for this user only. */
export const CLAUDE_PERMISSION_SCOPES = ['user', 'project', 'project-local'] as const
export type ClaudePermissionScope = (typeof CLAUDE_PERMISSION_SCOPES)[number]

export type ClaudePermissionRuleProblem = 'empty' | 'malformed'

/** Why a list or file can be shown but not changed without losing what is in it. */
export type ClaudePermissionListProblem = 'not-a-list'

export type ClaudePermissionFileStatus =
  /** Parsed, or absent (an absent file has no rules and is created on the first add). */
  | 'ok'
  /** Not JSON, or not a JSON object: shown as an error, and never written. */
  | 'invalid-json'
  /** `permissions` is there but is not an object: nothing shown, never written. */
  | 'invalid-permissions'
  /** The file exists but could not be read. */
  | 'unreadable'

export type ClaudePermissionRulesFile = {
  path: string
  exists: boolean
  status: ClaudePermissionFileStatus
  /** The text rules of each list; entries that are not text stay in the file but are not shown. */
  rules: Record<ClaudePermissionList, string[]>
  /** Lists that hold something other than an array; they are shown empty and never written. */
  listProblems: Partial<Record<ClaudePermissionList, ClaudePermissionListProblem>>
  /** Lists that hold entries other than text; they are kept as they are on every write. */
  hiddenEntries: Partial<Record<ClaudePermissionList, number>>
}

export type ClaudePermissionRulesRead = {
  /** Null for a project whose files this host cannot reach (an SSH project). */
  file: ClaudePermissionRulesFile | null
  /** The machine-wide managed settings, read-only; null when that file does not exist. */
  managed: ClaudePermissionRulesFile | null
}

export type ClaudePermissionChangeRefusal =
  | 'invalid-rule'
  | 'duplicate'
  | 'not-found'
  | 'invalid-json'
  | 'invalid-permissions'
  | 'not-a-list'
  | 'unreadable'
  | 'conflict'
  | 'unsupported-repo'

export type ClaudePermissionChangeResult =
  | { ok: true; file: ClaudePermissionRulesFile }
  | { ok: false; reason: ClaudePermissionChangeRefusal; file: ClaudePermissionRulesFile | null }

/** Trims the rule; the form Claude stores and compares. */
export function normalizeClaudePermissionRule(rule: string): string {
  return rule.trim()
}

const TOOL_NAME = /^[^\s()]+$/

/**
 * Light check of `ToolName` or `ToolName(content)`. The content is not parsed: Bash patterns may
 * hold quoted parentheses, so only the outer pair is required, with the closing one last.
 */
export function validateClaudePermissionRule(rule: string): ClaudePermissionRuleProblem | null {
  const value = normalizeClaudePermissionRule(rule)
  if (!value) {
    return 'empty'
  }
  const open = value.indexOf('(')
  if (open === -1) {
    return TOOL_NAME.test(value) ? null : 'malformed'
  }
  const name = value.slice(0, open)
  const content = value.slice(open + 1, -1)
  if (!TOOL_NAME.test(name) || !value.endsWith(')') || !content.trim()) {
    return 'malformed'
  }
  return null
}
