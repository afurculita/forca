// Forca fork: the room chat folded into the floating tab chat (fleet/plans/tab-chat.md, step 3).
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import {
  capHead,
  type TabChatContext,
  type TabChatTurn
} from '../../../../shared/fleet/tab-chat/tab-chat-prompt'
import { isRoomSplit, type ChatRoomPanes } from '../chat-rooms/chat-room-model'

/** The layout with the room's chat pane left out: its tabs' pane takes the whole split. */
export function dropRoomChatPane(
  layout: TabGroupLayoutNode,
  panes: ChatRoomPanes
): TabGroupLayoutNode {
  if (layout.type === 'leaf') {
    return layout
  }
  if (isRoomSplit(layout, panes)) {
    return layout.second
  }
  const first = dropRoomChatPane(layout.first, panes)
  const second = dropRoomChatPane(layout.second, panes)
  return first === layout.first && second === layout.second ? layout : { ...layout, first, second }
}

/** How much of the tab goes into the agent's first message: the agent can read the rest itself. */
export const LET_IT_ACT_BODY_CHARS = 8_000
const LET_IT_ACT_TURN_CHARS = 2_000

const TAB_WORDS: Record<TabChatContext['kind'], string> = {
  page: 'web page',
  terminal: 'terminal',
  file: 'file',
  diff: 'set of code changes'
}

const TAB_HOW: Record<TabChatContext['kind'], string> = {
  page: 'It is now your page: read and drive it with `orca browser` (snapshot, click, fill, eval).',
  terminal:
    'It is now your terminal: read it with `orca terminal read` and run commands in it with `orca terminal send`.',
  file: 'You may read and edit this file.',
  diff: 'You may read the changed files and fix them.'
}

/**
 * The first message of the agent chat that "Let it act" starts: the tab, then the quick talk
 * so far, then what to do next. The last question is the task when there is one.
 */
export function letItActPrompt(
  context: TabChatContext | null,
  turns: readonly TabChatTurn[]
): string {
  const lastQuestion = turns.toReversed().find((turn) => turn.role === 'user')?.text
  const tab = context
    ? [
        `I am looking at a ${TAB_WORDS[context.kind]}: ${context.title}`,
        `Where: ${context.location}`,
        TAB_HOW[context.kind],
        ...(context.selection
          ? ['', 'I selected:', '<<<', capHead(context.selection, 2_000), '>>>']
          : []),
        ...(context.body
          ? [
              '',
              'What it shows (cut short):',
              '<<<',
              capHead(context.body, LET_IT_ACT_BODY_CHARS),
              '>>>'
            ]
          : [])
      ]
    : []
  const talk =
    turns.length > 0
      ? [
          '',
          'We talked about it first (quick answers, nothing was done):',
          ...turns.map(
            (turn) =>
              `${turn.role === 'user' ? 'Me' : 'Answer'}: ${capHead(turn.text, LET_IT_ACT_TURN_CHARS)}`
          )
        ]
      : []
  return [
    ...tab,
    ...talk,
    '',
    lastQuestion
      ? `Now act on it: ${lastQuestion}`
      : 'Ask me what to do with it, in one short question.'
  ]
    .join('\n')
    .trim()
}
