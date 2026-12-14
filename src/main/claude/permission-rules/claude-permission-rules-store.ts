// Claude permission rules on this host's disk: which file each scope names, and one rule added or
// removed at a time, each a fresh read-modify-write so a change made meanwhile is never lost.
import { randomUUID } from 'node:crypto'
import { lstat, mkdir, readFile, realpath, rm, stat, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { linkWithoutReplacing } from '../../filesystem/link-without-replacing'
import { renameFileWithWindowsRetryAsync } from '../../../shared/file-write/windows-retry-file-operations'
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

async function readFileText(path: string): Promise<FileText> {
  try {
    return { kind: 'text', text: await readFile(path, 'utf8') }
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

export async function readClaudePermissionRulesFile(
  path: string
): Promise<ClaudePermissionRulesFile> {
  const read = await readFileText(path)
  return read.kind === 'text'
    ? readClaudePermissionRulesText(path, read.text)
    : unreadableFile(path)
}

/** The machine-wide managed settings, or null when there are none. */
export async function readClaudeManagedPermissionRules(
  path: string = claudeManagedSettingsFile()
): Promise<ClaudePermissionRulesFile | null> {
  const file = await readClaudePermissionRulesFile(path)
  return file.exists ? file : null
}

// A settings file kept as a link (dotfiles) is written through, so the link survives.
async function writeTarget(path: string): Promise<string> {
  try {
    return (await lstat(path)).isSymbolicLink() ? await realpath(path) : path
  } catch {
    return path
  }
}

/** Puts `next` at `target` only while it still holds `expected` (null: no file yet). A sibling
 *  temp file is renamed or linked in, so a reader never sees half a file. */
async function replaceIfUnchanged(
  target: string,
  expected: string | null,
  next: string
): Promise<boolean> {
  const mode = await stat(target).then(
    (info) => info.mode & 0o777,
    () => 0o644
  )
  const temp = `${target}.${process.pid}.${randomUUID()}.tmp`
  try {
    await writeFile(temp, next, { encoding: 'utf8', mode, flag: 'wx' })
    if (expected === null) {
      // A file created meanwhile makes the link fail, never get replaced.
      return await linkWithoutReplacing(temp, target)
    }
    return await renameFileWithWindowsRetryAsync(
      temp,
      target,
      async () => (await readFile(target, 'utf8').catch(() => null)) === expected
    )
  } finally {
    await rm(temp, { force: true }).catch(() => undefined)
  }
}

// Changes made in this process take turns, so two clicks never read the same text.
let changes: Promise<unknown> = Promise.resolve()

export function changeClaudePermissionRule(
  path: string,
  change: ClaudePermissionRuleChange
): Promise<ClaudePermissionChangeResult> {
  const run = changes.then(() => changeOnce(path, change))
  changes = run.catch(() => undefined)
  return run
}

async function changeOnce(
  path: string,
  change: ClaudePermissionRuleChange
): Promise<ClaudePermissionChangeResult> {
  const target = await writeTarget(path)
  for (let attempt = 0; attempt < WRITE_ATTEMPTS; attempt++) {
    const read = await readFileText(target)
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
    await mkdir(dirname(target), { recursive: true })
    if (await replaceIfUnchanged(target, read.text, next.text)) {
      return { ok: true, file: readClaudePermissionRulesText(path, next.text) }
    }
  }
  return { ok: false, reason: 'conflict', file: await readClaudePermissionRulesFile(path) }
}
