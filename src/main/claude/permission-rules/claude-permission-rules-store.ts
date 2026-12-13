// Claude permission rules on this host's disk: which file each scope names, and one rule added or
// removed at a time, each a fresh read-modify-write so a change made meanwhile is never lost.
import { lstatSync, mkdirSync, readFileSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { writeFileAtomicallyIfUnchanged } from '../../filesystem/atomic-file-publication'
import {
  readUserClaudeConfigDir,
  resolveClaudeDefaultHome
} from '../../claude-accounts/profiles/claude-profile-paths'
import { getClaudeProfileRouter } from '../../claude-accounts/profiles/routing/claude-profile-installed-router'
import { claudeManagedSettingsFile } from '../configuration/claude-managed-settings-file'
import type {
  ClaudePermissionChangeResult,
  ClaudePermissionRulesFile,
  ClaudePermissionScope
} from '../../../shared/claude/permission-rules/claude-permission-rules'
import {
  changeClaudePermissionRulesText,
  readClaudePermissionRulesText,
  type ClaudePermissionRuleChange
} from './claude-permission-rules-document'

// A write that loses a race reads again; a file that keeps changing is left to the next try.
const WRITE_ATTEMPTS = 3

/** The user's own Claude home, which Orca copies into each account's home before a launch. */
export function userClaudeHome(): string {
  return (
    getClaudeProfileRouter()?.systemDefaultHome() ??
    resolveClaudeDefaultHome(homedir(), readUserClaudeConfigDir(process.env))
  )
}

/** The settings file a scope names; `repoPath` is the project's main checkout. */
export function claudePermissionRulesPath(
  scope: ClaudePermissionScope,
  options: { userHome?: string; repoPath?: string } = {}
): string {
  if (scope === 'user') {
    return join(options.userHome ?? userClaudeHome(), 'settings.json')
  }
  if (!options.repoPath) {
    throw new Error('A project scope needs the project folder')
  }
  return join(
    options.repoPath,
    '.claude',
    scope === 'project' ? 'settings.json' : 'settings.local.json'
  )
}

type FileText = { kind: 'text'; text: string | null } | { kind: 'unreadable' }

function readFileText(path: string): FileText {
  try {
    return { kind: 'text', text: readFileSync(path, 'utf8') }
  } catch (error) {
    const code = error instanceof Error && 'code' in error ? error.code : undefined
    return code === 'ENOENT' || code === 'ENOTDIR'
      ? { kind: 'text', text: null }
      : { kind: 'unreadable' }
  }
}

function unreadableFile(path: string): ClaudePermissionRulesFile {
  return {
    ...readClaudePermissionRulesText(path, null),
    exists: true,
    status: 'unreadable'
  }
}

export function readClaudePermissionRulesFile(path: string): ClaudePermissionRulesFile {
  const read = readFileText(path)
  return read.kind === 'text'
    ? readClaudePermissionRulesText(path, read.text)
    : unreadableFile(path)
}

/** The machine-wide managed settings, or null when there are none. */
export function readClaudeManagedPermissionRules(
  path: string = claudeManagedSettingsFile()
): ClaudePermissionRulesFile | null {
  const file = readClaudePermissionRulesFile(path)
  return file.exists ? file : null
}

// A settings file kept as a link (dotfiles) is written through, so the link survives.
function writeTarget(path: string): string {
  try {
    return lstatSync(path).isSymbolicLink() ? realpathSync(path) : path
  } catch {
    return path
  }
}

export function changeClaudePermissionRule(
  path: string,
  change: ClaudePermissionRuleChange
): ClaudePermissionChangeResult {
  const target = writeTarget(path)
  for (let attempt = 0; attempt < WRITE_ATTEMPTS; attempt++) {
    const read = readFileText(target)
    if (read.kind === 'unreadable') {
      return { ok: false, reason: 'unreadable', file: unreadableFile(path) }
    }
    const next = changeClaudePermissionRulesText(read.text, change)
    if (!next.ok) {
      return {
        ok: false,
        reason: next.reason,
        file: readClaudePermissionRulesText(path, read.text)
      }
    }
    mkdirSync(dirname(target), { recursive: true })
    if (writeFileAtomicallyIfUnchanged(target, read.text, next.text)) {
      return { ok: true, file: readClaudePermissionRulesText(path, next.text) }
    }
  }
  return { ok: false, reason: 'conflict', file: readClaudePermissionRulesFile(path) }
}
