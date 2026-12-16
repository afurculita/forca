// Forca fork: params for `fleetTabChat.ask` (quick answers in the floating tab chat).
import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'
import {
  TAB_CHAT_BODY_CHARS,
  TAB_CHAT_HISTORY_TURNS,
  TAB_CHAT_KINDS,
  TAB_CHAT_LABEL_CHARS,
  TAB_CHAT_QUESTION_CHARS,
  TAB_CHAT_SELECTION_CHARS,
  TAB_CHAT_TURN_CHARS
} from '../../fleet/tab-chat/tab-chat-prompt'
import { isTuiAgent } from '../../agent-launch/catalog/tui-agent-config'
import {
  ENGLISH_LINE_LABEL_CHARS,
  ENGLISH_LINE_RECENT_CHARS,
  ENGLISH_LINE_REQUEST_CHARS
} from '../../fleet/tab-chat/english-line-prompt'

export const FleetTabChatAskParams = lazyZodSchema(() =>
  z.object({
    tabId: z.string().min(1).max(500),
    question: z.string().min(1).max(TAB_CHAT_QUESTION_CHARS),
    agent: z.string().max(60).refine(isTuiAgent, { message: 'Unknown agent' }).optional(),
    model: z.string().min(1).max(200).optional(),
    effort: z.string().min(1).max(40).optional(),
    history: z
      .array(
        z.object({
          role: z.enum(['user', 'assistant']),
          text: z.string().max(TAB_CHAT_TURN_CHARS)
        })
      )
      .max(TAB_CHAT_HISTORY_TURNS),
    context: z
      .object({
        kind: z.enum(TAB_CHAT_KINDS),
        title: z.string().max(TAB_CHAT_LABEL_CHARS),
        location: z.string().max(TAB_CHAT_LABEL_CHARS),
        body: z.string().max(TAB_CHAT_BODY_CHARS),
        selection: z.string().max(TAB_CHAT_SELECTION_CHARS).optional(),
        facts: z.record(z.string().max(60), z.string().max(TAB_CHAT_LABEL_CHARS)).optional()
      })
      .optional()
  })
)

export const FleetTabChatCommandParams = lazyZodSchema(() =>
  z.object({
    laneId: z.string().min(1).max(500),
    request: z.string().min(1).max(ENGLISH_LINE_REQUEST_CHARS),
    cwd: z.string().max(ENGLISH_LINE_LABEL_CHARS),
    platform: z.string().max(ENGLISH_LINE_LABEL_CHARS),
    recent: z.string().max(ENGLISH_LINE_RECENT_CHARS),
    commandOnly: z.boolean().optional()
  })
)

export const FleetTabChatGuardTerminalParams = lazyZodSchema(() =>
  z.object({
    terminal: z.string().min(1).max(200),
    worktreeId: z.string().min(1).max(500),
    tabId: z.string().min(1).max(500)
  })
)
