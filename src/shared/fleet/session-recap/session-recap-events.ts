// Forca fork: a short event log of a chat for the recap model. Never the whole transcript:
// user prompts, one line per tool call with its file or command, subagent jobs and results,
// and the newest reply, each cut short.
import type { NativeChatBlock, NativeChatMessage } from '../../native-chat/native-chat-types'

const PROMPT_MAX = 400
const REPLY_MAX = 600
const TOOL_MAX = 140
const RESULT_MAX = 240
/** The log keeps its newest lines when longer, so a long gap since the last summary stays cheap. */
const LOG_MAX = 9_000

export type SessionRecapEvents = {
  /** The new events as plain lines, oldest first; empty when nothing happened since `from`. */
  text: string
  /** The id of the newest message read; the next update starts after it. */
  cursor: string | null
}

function clip(text: string, max: number): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat
}

function field(input: unknown, ...names: string[]): string | undefined {
  if (!input || typeof input !== 'object') {
    return undefined
  }
  const record = input as Record<string, unknown>
  for (const name of names) {
    const value = record[name]
    if (typeof value === 'string' && value.trim()) {
      return value
    }
  }
  return undefined
}

/** One tool call as "Name: what it touched", from the inputs agents commonly pass. */
export function sessionRecapToolLine(name: string, input: unknown): string {
  const target =
    field(input, 'file_path', 'path', 'notebook_path', 'filePath') ??
    field(input, 'command', 'cmd') ??
    field(input, 'pattern', 'query', 'url') ??
    field(input, 'description', 'prompt')
  return clip(target ? `${name}: ${target}` : name, TOOL_MAX)
}

function text(blocks: readonly NativeChatBlock[]): string {
  return blocks
    .flatMap((block) => (block.type === 'text' ? [block.text] : []))
    .join(' ')
    .trim()
}

function who(message: NativeChatMessage): string {
  return message.agentId ? `[subagent ${message.agentId.slice(0, 8)}] ` : ''
}

function messageLines(message: NativeChatMessage, isNewestReply: boolean): string[] {
  const lines: string[] = []
  if (message.role === 'user') {
    const said = text(message.blocks)
    if (said && !message.agentId) {
      lines.push(`USER: ${clip(said, PROMPT_MAX)}`)
    }
    return lines
  }
  for (const block of message.blocks) {
    if (block.type === 'tool-call') {
      lines.push(`${who(message)}TOOL ${sessionRecapToolLine(block.name, block.input)}`)
    } else if (block.type === 'subagent-group') {
      for (const agent of block.agents) {
        const result = agent.lastMessage?.trim()
        const outcome = result && agent.state !== 'working' ? `: ${clip(result, RESULT_MAX)}` : ''
        const role = agent.agentType ?? 'agent'
        lines.push(`SUBAGENT ${role} "${clip(agent.label, TOOL_MAX)}" is ${agent.state}${outcome}`)
      }
    }
  }
  if (message.role === 'assistant') {
    const said = text(message.blocks)
    if (said) {
      lines.push(`${who(message)}AGENT SAID: ${clip(said, isNewestReply ? REPLY_MAX : RESULT_MAX)}`)
    }
  }
  return lines
}

function newestMainReply(messages: readonly NativeChatMessage[]): number {
  for (let index = messages.length - 1; index >= 0; index--) {
    if (messages[index].role === 'assistant' && !messages[index].agentId) {
      return index
    }
  }
  return -1
}

/** The events after the message `after` (all of them when it is null or no longer loaded). */
export function buildSessionRecapEvents(
  messages: readonly NativeChatMessage[],
  after: string | null = null
): SessionRecapEvents {
  const start = after === null ? 0 : messages.findIndex((m) => m.id === after) + 1
  const newestReply = newestMainReply(messages)
  const lines: string[] = []
  for (let index = start; index < messages.length; index++) {
    lines.push(...messageLines(messages[index], index === newestReply))
  }
  let log = lines.join('\n')
  if (log.length > LOG_MAX) {
    log = `[…older events cut]\n${log.slice(log.length - LOG_MAX)}`
  }
  return { text: log, cursor: messages.at(-1)?.id ?? after }
}
