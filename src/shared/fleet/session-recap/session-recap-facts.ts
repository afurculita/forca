// Forca fork: the recap's facts, counted from the chat's messages with no model.
import type {
  NativeChatMessage,
  NativeChatSubagentEntry,
  NativeChatSubagentState
} from '../../native-chat/native-chat-types'
import { isCommandToolName } from '../../native-chat/tools/native-chat-tool-activity'
import { nativeChatTurnDiffs } from '../../native-chat/tools/native-chat-turn-diffs'
import { shellCommandText, shellWrittenPaths } from './session-recap-shell-writes'
import {
  SESSION_RECAP_MAIN_AGENT,
  type SessionRecapAgent,
  type SessionRecapAgentState,
  type SessionRecapFacts,
  type SessionRecapFile
} from './session-recap-types'

const WHOLE_CHAT = 'all'
const LAST_MAX = 160

export type SessionRecapFactsInput = {
  messages: readonly NativeChatMessage[]
  subagents: Iterable<NativeChatSubagentEntry>
  now: string | null
  working: boolean
  partial: boolean
  at: number
  /** One key per file however an edit spells its path; the raw path without it. */
  fileKey?: (path: string) => string
}

const STATE: Record<NativeChatSubagentState, SessionRecapAgentState> = {
  working: 'working',
  idle: 'idle',
  completed: 'done',
  failed: 'failed',
  stopped: 'stopped',
  unverifiable: 'done'
}

function clip(text: string, max: number): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat
}

function recapAgent(
  entry: NativeChatSubagentEntry,
  parents: ReadonlyMap<string, string>
): SessionRecapAgent {
  const parent = parents.get(entry.id)
  return {
    id: entry.id,
    name: entry.agentType?.trim() || entry.label,
    job: entry.label,
    state: STATE[entry.state],
    ...(entry.lastMessage?.trim() ? { last: clip(entry.lastMessage, LAST_MAX) } : {}),
    ...(parent ? { parent } : {})
  }
}

/** Which agent wrote each message: its subagent id, or `main` for the chat's own agent. */
function messageAgents(messages: readonly NativeChatMessage[]): Map<string, string> {
  return new Map(messages.map((m) => [m.id, m.agentId ?? SESSION_RECAP_MAIN_AGENT]))
}

/** Which subagent started each subagent, from the parent its rows name. */
function agentParents(messages: readonly NativeChatMessage[]): Map<string, string> {
  const parents = new Map<string, string>()
  for (const message of messages) {
    if (message.agentId && message.parentAgentId && !parents.has(message.agentId)) {
      parents.set(message.agentId, message.parentAgentId)
    }
  }
  return parents
}

/** One path spelled relative and one absolute name the same file when the absolute one ends with it. */
function samePath(left: string, right: string): boolean {
  return left === right || left.endsWith(`/${right}`) || right.endsWith(`/${left}`)
}

/** Files written by shell commands that no Edit or Write call already listed. Line counts are
 *  unknown, so they stay 0 and the row shows no `+/-`. */
function addShellWrittenFiles(
  files: SessionRecapFile[],
  messages: readonly NativeChatMessage[],
  fileKey: (path: string) => string
): void {
  for (const message of messages) {
    const agent = message.agentId ?? SESSION_RECAP_MAIN_AGENT
    for (const block of message.blocks) {
      if (block.type !== 'tool-call' || !isCommandToolName(block.name)) {
        continue
      }
      const command = shellCommandText(block.input)
      for (const path of command ? shellWrittenPaths(command) : []) {
        const key = fileKey(path)
        const known = files.find((file) => samePath(fileKey(file.path), key))
        if (!known) {
          files.push({ path, added: 0, removed: 0, deleted: false, agents: [agent] })
          continue
        }
        if (path.startsWith('/') && !known.path.startsWith('/')) {
          known.path = path
        }
        if (!known.agents.includes(agent)) {
          known.agents.push(agent)
        }
      }
    }
  }
}

/** Files, line totals, subagents and the "now" line for the whole chat. */
export function buildSessionRecapFacts(input: SessionRecapFactsInput): SessionRecapFacts {
  const keys = input.messages.map(() => WHOLE_CHAT)
  const diff = nativeChatTurnDiffs(input.messages, keys, undefined, undefined, input.fileKey).get(
    WHOLE_CHAT
  )
  const authorOf = messageAgents(input.messages)
  const parents = agentParents(input.messages)
  const files: SessionRecapFile[] = (diff?.files ?? []).map((file) => {
    const agents: string[] = []
    for (const edit of file.edits) {
      const agent = authorOf.get(edit.target.messageId) ?? SESSION_RECAP_MAIN_AGENT
      if (!agents.includes(agent)) {
        agents.push(agent)
      }
    }
    return {
      path: file.path,
      added: file.added,
      removed: file.removed,
      deleted: file.deleted,
      agents
    }
  })
  addShellWrittenFiles(files, input.messages, input.fileKey ?? ((path) => path))
  return {
    files,
    added: diff?.added ?? 0,
    removed: diff?.removed ?? 0,
    agents: Array.from(input.subagents, (entry) => recapAgent(entry, parents)),
    now: input.now?.trim() ? clip(input.now, LAST_MAX) : null,
    working: input.working,
    partial: input.partial,
    at: input.at
  }
}

/** Same facts apart from the time they were counted. Saves skip a write when nothing changed. */
export function sameSessionRecapFacts(left: SessionRecapFacts, right: SessionRecapFacts): boolean {
  return JSON.stringify({ ...left, at: 0 }) === JSON.stringify({ ...right, at: 0 })
}

export function sessionRecapWorkingAgents(facts: SessionRecapFacts): number {
  return facts.agents.filter((agent) => agent.state === 'working').length
}
