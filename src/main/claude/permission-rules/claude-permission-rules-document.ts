// Pure reading and editing of one Claude settings file's permission rules. Only
// `permissions.allow|ask|deny` change; every other key keeps its value and its place.
import { splitByteOrderMark, withByteOrderMarkOf } from '../../../shared/text/byte-order-mark'
import {
  CLAUDE_PERMISSION_LISTS,
  normalizeClaudePermissionRule,
  validateClaudePermissionRule,
  type ClaudePermissionChangeRefusal,
  type ClaudePermissionList,
  type ClaudePermissionRulesFile
} from '../../../shared/claude/permission-rules/claude-permission-rules'

export type ClaudePermissionRuleChange = {
  list: ClaudePermissionList
  action: 'add' | 'remove'
  rule: string
}

type JsonObject = Record<string, unknown>

type ParsedSettings =
  | { kind: 'absent' }
  | { kind: 'invalid' }
  | { kind: 'object'; settings: JsonObject }

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseSettings(text: string | null): ParsedSettings {
  if (text === null) {
    return { kind: 'absent' }
  }
  const body = splitByteOrderMark(text).text
  // An empty file reads as no settings, as Claude reads it.
  if (!body.trim()) {
    return { kind: 'object', settings: {} }
  }
  try {
    const value: unknown = JSON.parse(body)
    return isJsonObject(value) ? { kind: 'object', settings: value } : { kind: 'invalid' }
  } catch {
    return { kind: 'invalid' }
  }
}

function emptyRules(): ClaudePermissionRulesFile['rules'] {
  return { allow: [], ask: [], deny: [] }
}

/** What a settings file's text says about its rules; `text` null means the file is absent. */
export function readClaudePermissionRulesText(
  path: string,
  text: string | null
): ClaudePermissionRulesFile {
  const parsed = parseSettings(text)
  const file: ClaudePermissionRulesFile = {
    path,
    exists: text !== null,
    status: 'ok',
    rules: emptyRules(),
    listProblems: {},
    hiddenEntries: {}
  }
  if (parsed.kind === 'invalid') {
    return { ...file, status: 'invalid-json' }
  }
  if (parsed.kind === 'absent' || parsed.settings.permissions === undefined) {
    return file
  }
  const permissions = parsed.settings.permissions
  if (!isJsonObject(permissions)) {
    return { ...file, status: 'invalid-permissions' }
  }
  for (const list of CLAUDE_PERMISSION_LISTS) {
    const entries = permissions[list]
    if (entries === undefined) {
      continue
    }
    if (!Array.isArray(entries)) {
      file.listProblems[list] = 'not-a-list'
      continue
    }
    const rules = entries.filter((entry): entry is string => typeof entry === 'string')
    file.rules[list] = rules
    if (rules.length !== entries.length) {
      file.hiddenEntries[list] = entries.length - rules.length
    }
  }
  return file
}

export type ClaudePermissionTextChange =
  | { ok: true; text: string }
  | { ok: false; reason: ClaudePermissionChangeRefusal }

/**
 * The file's new text after one add or remove, or why it is refused. Refuses anything that would
 * drop data it could not read: a file that does not parse, a `permissions` that is not an object,
 * or a list that is not an array. Entries that are not text are kept in place.
 */
export function changeClaudePermissionRulesText(
  text: string | null,
  change: ClaudePermissionRuleChange
): ClaudePermissionTextChange {
  const rule = normalizeClaudePermissionRule(change.rule)
  if (change.action === 'add' && validateClaudePermissionRule(rule) !== null) {
    return { ok: false, reason: 'invalid-rule' }
  }
  const parsed = parseSettings(text)
  if (parsed.kind === 'invalid') {
    return { ok: false, reason: 'invalid-json' }
  }
  const settings = parsed.kind === 'object' ? parsed.settings : {}
  const existing = settings.permissions
  if (existing !== undefined && !isJsonObject(existing)) {
    return { ok: false, reason: 'invalid-permissions' }
  }
  const permissions: JsonObject = existing ?? {}
  const entries = permissions[change.list]
  if (entries !== undefined && !Array.isArray(entries)) {
    return { ok: false, reason: 'not-a-list' }
  }
  const list: unknown[] = entries ?? []
  const present = list.some((entry) => entry === rule)
  if (change.action === 'add' && present) {
    return { ok: false, reason: 'duplicate' }
  }
  if (change.action === 'remove' && !present) {
    return { ok: false, reason: 'not-found' }
  }
  // Assigning to keys that exist keeps their place; new keys go last.
  permissions[change.list] =
    change.action === 'add' ? [...list, rule] : list.filter((entry) => entry !== rule)
  settings.permissions = permissions
  const next = `${JSON.stringify(settings, null, 2)}\n`
  return { ok: true, text: text === null ? next : withByteOrderMarkOf(text, next) }
}
