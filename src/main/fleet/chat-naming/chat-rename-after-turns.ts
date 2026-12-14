// Forca fork: a chat named from its first message gets one more name once the talk has grown.
import type { AgentSessionRecord } from '../../../shared/agent-session/lifecycle/agent-session-record'
import type { AgentSessionStatusSummary } from '../../../shared/agent-session/agent-session-wire'
import type { AgentSessionConversationOutline } from '../../../shared/agent-session/view/messages/agent-session-conversation-outline'
import type { StructuredAgentSessionStatusObserverOptions } from '../../native-chat/agent-session-wire/observations/structured-agent-session-status-observation'
import type { StructuredChatNamingDeps } from '../../native-chat/conversation-naming/structured-chat-naming-types'
import type { StructuredAgentSessionConversationNaming } from '../../native-chat/agent-session-wire/host/structured-agent-session-host-types'
import { keepsAutomaticGeneration } from '../../native-chat/conversation-naming/structured-chat-automatic-generation'
import { getStructuredAgentSessionHost } from '../../native-chat/agent-session-wire/host/structured-agent-session-registry'
import type { ChatNamingConfig } from '../../../shared/fleet/chat-naming/chat-naming-style'
import { getChatNamingConfig } from './chat-naming-config-store'
import { chatNamingFor, styledNamingDeps } from './chat-naming-styled-deps'
import { readLatestAgentReplies } from './chat-retitle-replies'

/** The user message that starts the rename: the 3rd one. */
export const RENAME_AT_USER_MESSAGE = 3
const REPLY_CHARS = 300
/** Room for the conversation in a re-title; upstream cuts the naming input at 4000 characters,
 *  and the title style needs space after it. */
const RETITLE_CHARS = 3000
/** Room for the user's messages when full agent replies come along; the replies get the rest. */
const RETITLE_USER_CHARS = 1000
/** Longest single agent reply in a re-title. */
const RETITLE_REPLY_CHARS = 1200

type RenameDeps = StructuredChatNamingDeps & {
  readOutline?: (sessionId: string) => Promise<AgentSessionConversationOutline | null>
  getConfig?: () => ChatNamingConfig
}
type StatusObserver = (
  summary: AgentSessionStatusSummary,
  options: StructuredAgentSessionStatusObserverOptions
) => void
type NamingHandler = StatusObserver &
  Pick<StructuredAgentSessionConversationNaming, 'regenerate' | 'setUserName'>
type OutlineEntry = AgentSessionConversationOutline['entries'][number]

const readHostOutline = async (sessionId: string) =>
  (await getStructuredAgentSessionHost()?.conversationOutline(sessionId)) ?? null

const contextKey = (record: AgentSessionRecord) =>
  `${record.sessionId}\0${record.providerContextBoundary?.operationId ?? ''}`

/** The text handed to the naming agent in place of the first message. */
export function conversationSoFar(outline: AgentSessionConversationOutline): string {
  return describeTurns(outline.entries)
}

const RETITLE_HEADER = [
  'Name this chat from the whole conversation below, not only the first message.',
  'If a user message is only a command or a link (like "/ticket https://…"), name the chat after the work the agent describes, not after the command.'
]

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max)}…` : text)

function describeTurns(entries: readonly OutlineEntry[]): string {
  const turns = entries.map((entry) => {
    const reply = entry.reply?.trim()
    return [
      `User: ${entry.preview.trim()}`,
      ...(reply ? [`Agent: ${clip(reply, REPLY_CHARS)}`] : [])
    ].join('\n')
  })
  return [...RETITLE_HEADER, ...turns].join('\n\n')
}

/** The user's messages (first, then the latest that fit) and the agent's latest replies in full,
 *  newest kept first; the newest reply always comes along, cut to fit. */
function describeWithReplies(
  entries: readonly OutlineEntry[],
  replies: readonly string[],
  limit: number
): string {
  const [first, ...rest] = entries
  const userLines = first ? [`User: ${first.preview.trim()}`] : []
  let used = userLines.join('\n').length
  const latest: string[] = []
  for (let index = rest.length - 1; index >= 0; index -= 1) {
    const line = `User: ${rest[index].preview.trim()}`
    if (used + line.length + 1 > RETITLE_USER_CHARS) {
      break
    }
    latest.unshift(line)
    used += line.length + 1
  }
  const head = [
    ...RETITLE_HEADER,
    [...userLines, ...latest].join('\n'),
    "The agent's latest replies, oldest first:"
  ].join('\n\n')
  let room = limit - head.length
  const kept: string[] = []
  for (let index = replies.length - 1; index >= 0; index -= 1) {
    const line = `Agent: ${clip(replies[index], RETITLE_REPLY_CHARS)}`
    if (line.length + 2 > room) {
      if (kept.length === 0 && room > 100) {
        kept.unshift(clip(line, room - 3))
      }
      break
    }
    kept.unshift(line)
    room -= line.length + 2
  }
  return [head, ...kept].join('\n\n')
}

/** A re-title's input: the first message, then the latest turns that fit. Empty when the agent
 *  has not answered yet, so the first message alone is used. A chat with one typed message
 *  (a `/ticket <link>` run, say) still counts: the agent's reply holds what the work is about.
 *  With `replies` (the agent's latest replies in full) those replace the outline's short ones. */
export function conversationForRetitle(
  outline: AgentSessionConversationOutline,
  limit = RETITLE_CHARS,
  replies: readonly string[] = []
): string {
  const [first, ...rest] = outline.entries
  if (!first) {
    return ''
  }
  if (replies.length > 0) {
    return describeWithReplies(outline.entries, replies, limit)
  }
  if (rest.length === 0 && !first.reply?.trim()) {
    return ''
  }
  const latest: OutlineEntry[] = []
  for (let index = rest.length - 1; index >= 0; index -= 1) {
    const next = [rest[index], ...latest]
    if (describeTurns([first, ...next]).length > limit) {
      break
    }
    latest.splice(0, latest.length, ...next)
  }
  return describeTurns([first, ...latest])
}

/** A name the user asks for again (the Re-title with AI menu item) reads the whole conversation. */
export function withConversationRetitle(
  deps: StructuredChatNamingDeps,
  readOutline: (
    sessionId: string
  ) => Promise<AgentSessionConversationOutline | null> = readHostOutline,
  readReplies: (sessionId: string) => Promise<string[] | null> = readLatestAgentReplies
): StructuredChatNamingDeps {
  return {
    ...deps,
    readJournalFirstPrompt: async (sessionId) => {
      const [outline, replies] = await Promise.all([
        readOutline(sessionId).catch(() => null),
        readReplies(sessionId).catch((error: unknown) => {
          deps.logger.warn('Chat re-title could not read full replies', {
            scope: 'conversation-name',
            sessionId,
            error
          })
          return null
        })
      ])
      const conversation = outline
        ? conversationForRetitle(outline, RETITLE_CHARS, replies ?? [])
        : ''
      return conversation || deps.readJournalFirstPrompt(sessionId)
    }
  }
}

/** Wraps upstream's naming handler: every name gets the project's title style, its status
 *  observer also runs the later rename, and a re-title also replaces a name the user typed. */
export function withChatRenameAfterTurns<Handler extends NamingHandler>(
  createHandler: (deps: StructuredChatNamingDeps) => Handler,
  deps: StructuredChatNamingDeps
): Handler {
  const styled = styledNamingDeps(withConversationRetitle(deps))
  const handler = createHandler(styled)
  const renameAfterTurns = createChatRenameAfterTurns(styled)
  const observe: StatusObserver = (summary, options) => {
    renameAfterTurns(summary, options)
    handler(summary, options)
  }
  return Object.assign(observe, handler, { regenerate: retitleEvenUserNamed(handler, deps) })
}

/** Upstream skips a chat the user named; asking for a new title hands the name back to Orca first. */
function retitleEvenUserNamed(
  handler: NamingHandler,
  deps: StructuredChatNamingDeps
): NamingHandler['regenerate'] {
  return (sessionId) => {
    const record = deps.getStore()?.getRecord(sessionId)
    if (!record || record.conversationNameSource !== 'user' || !record.conversationName) {
      return handler.regenerate(sessionId)
    }
    // Releasing starts naming itself while automatic naming is on.
    void handler
      .setUserName(sessionId, record.conversationName, 'release')
      .then((result) => {
        if (result?.applied && deps.getSettings().nativeChatAutoName === false) {
          handler.regenerate(sessionId)
        }
      })
      .catch((error: unknown) =>
        deps.logger.warn('Chat re-title failed', { scope: 'conversation-name', sessionId, error })
      )
    return true
  }
}

export function createChatRenameAfterTurns(deps: RenameDeps): StatusObserver {
  const readOutline = deps.readOutline ?? readHostOutline
  // Chats checked for good in this context, chats mid-check, and chats already seen working this turn.
  const settled = new Set<string>()
  const checking = new Set<string>()
  const working = new Set<string>()

  const warn = (sessionId: string, error: unknown) =>
    deps.logger.warn('Chat rename after a few messages failed', {
      scope: 'conversation-name',
      sessionId,
      error
    })
  // Same check as upstream's naming: nobody renamed the chat or cleared its context meanwhile.
  const stillCurrent = (record: AgentSessionRecord) => {
    const current = deps.getStore()?.getRecord(record.sessionId)
    return (
      !!current &&
      current.conversationNameSource !== 'user' &&
      current.conversationName === record.conversationName &&
      contextKey(current) === contextKey(record)
    )
  }
  const setName = async (record: AgentSessionRecord, name: string) => {
    const named = await deps
      .getStore()
      ?.compareAndSetConversationName(
        record.sessionId,
        name,
        record.conversationName ?? null,
        record.providerContextBoundary?.operationId ?? null
      )
    if (named) {
      deps.onNamed(named.location.workspaceId, named.sessionId)
    }
  }
  const eligible = (record: AgentSessionRecord) => {
    const settings = deps.getSettings()
    return (
      settings.nativeChatAutoName !== false &&
      chatNamingFor(record, deps.getConfig ?? getChatNamingConfig).renameAfterTurns &&
      record.conversationName !== undefined &&
      record.conversationNameSource !== 'user' &&
      deps.isBotHome?.(record.location.workspaceId) !== true &&
      deps.isWorkerChat?.(record) !== true &&
      !(!record.providerContextBoundary && deps.workerTaskTitle(record)) &&
      // Same opt-in as the first generated name: a chosen naming agent, model or Antigravity.
      keepsAutomaticGeneration(settings, record)
    )
  }

  async function check(record: AgentSessionRecord, key: string): Promise<void> {
    const outline = await readOutline(record.sessionId)
    if (!outline) {
      return
    }
    const messages = outline.entries.length + outline.omittedEntries
    if (messages < RENAME_AT_USER_MESSAGE) {
      return
    }
    settled.add(key)
    // A long chat first seen after a restart keeps its name; only a chat reaching the mark renames.
    if (messages > RENAME_AT_USER_MESSAGE + 1 || outline.omittedEntries > 0) {
      return
    }
    const current = deps.getStore()?.getRecord(record.sessionId)
    if (!current || contextKey(current) !== key || !eligible(current)) {
      return
    }
    const result = await deps.generate(current, conversationSoFar(outline), () =>
      stillCurrent(current)
    )
    if (result && 'name' in result && result.name && stillCurrent(current)) {
      await setName(current, result.name)
    }
  }

  return (summary, options) => {
    if (options.replay) {
      return
    }
    const { sessionId } = summary
    if (summary.status !== 'working') {
      working.delete(sessionId)
      return
    }
    // Status repeats while a turn runs; look once per turn.
    if (working.has(sessionId)) {
      return
    }
    working.add(sessionId)
    try {
      const record = deps.getStore()?.getRecord(sessionId)
      if (!record) {
        return
      }
      const key = contextKey(record)
      if (settled.has(key) || checking.has(key) || !eligible(record)) {
        return
      }
      checking.add(key)
      void check(record, key)
        .catch((error: unknown) => warn(sessionId, error))
        .finally(() => checking.delete(key))
    } catch (error) {
      warn(sessionId, error)
    }
  }
}
