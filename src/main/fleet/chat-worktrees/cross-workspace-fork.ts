// Forca fork: a chat may continue in another workspace on the same machine, through the chat fork
// (fleet/plans/chat-worktrees.md, moving a started chat).
import { readdir, rename, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  agentSessionExecutionLocationsEqual,
  type AgentSessionExecutionLocation
} from '../../../shared/agent-session/lifecycle/agent-session-record'
import {
  encodeClaudeProjectPath,
  isClaudeProjectOwnBucketName
} from '../../ai-vault/scanners/claude/claude-project-dir-encoding'

/** Agents whose conversation copy can be pointed at another folder. */
const MOVABLE_AGENTS: ReadonlySet<string> = new Set(['claude', 'codex'])

/** A fork stays in its source's workspace, or moves to another workspace of the same host and
 *  distro for an agent that can copy its conversation there. */
export function forkLocationAllowed(
  source: AgentSessionExecutionLocation,
  target: AgentSessionExecutionLocation,
  agent: string
): boolean {
  if (agentSessionExecutionLocationsEqual(source, target)) {
    return true
  }
  return (
    MOVABLE_AGENTS.has(agent) &&
    source.executionHostId === target.executionHostId &&
    (source.wslDistro ?? null) === (target.wslDistro ?? null) &&
    source.workspaceKind === target.workspaceKind
  )
}

const BUCKET_MAX = 200

/** The Claude projects folder a chat running in `directory` keeps its conversations in. Long
 *  paths get a hashed name from Claude, so only an existing folder can be used for them. */
export async function claudeProjectFolderFor(
  projectsDir: string,
  directory: string
): Promise<string | null> {
  const encoded = encodeClaudeProjectPath(directory)
  if (encoded.length <= BUCKET_MAX) {
    return join(projectsDir, encoded)
  }
  const names = await readdir(projectsDir).catch(() => [])
  const own = names.find((name) => isClaudeProjectOwnBucketName(name, encoded))
  return own ? join(projectsDir, own) : null
}

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Points every whole `from` path in a transcript at `to`; `/x/app` never touches `/x/app-2`. */
export function rewriteTranscriptPaths(text: string, from: string, to: string): string {
  const source = from.replace(/\/+$/, '')
  const target = to.replace(/\/+$/, '')
  if (!source || source === target) {
    return text
  }
  return text.replace(new RegExp(`${escapeRegExp(source)}(?![A-Za-z0-9._-])`, 'g'), target)
}

/** Rewrites a copied transcript file in place (through a temp file, so a crash leaves the copy whole). */
export async function rewriteTranscriptFile(
  filePath: string,
  from: string,
  to: string
): Promise<void> {
  const before = await readFile(filePath, 'utf8')
  const after = rewriteTranscriptPaths(before, from, to)
  if (after === before) {
    return
  }
  const temporary = `${filePath}.forca-move-${process.pid}`
  await writeFile(temporary, after, 'utf8')
  await rename(temporary, filePath)
}
