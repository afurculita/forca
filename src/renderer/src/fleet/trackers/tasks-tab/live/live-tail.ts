// Forca fork (FOR-549): a working chat's last few messages as one-line rows, for the live peek on
// the task page and Now (fleet/plans/tasks-redesign.md, "Live view of the work").
import { nativeChatToolRowVerb } from '@/components/native-chat/tools/lines/native-chat-tool-line-label'
import { nativeChatToolLineLabel } from '../../../../../../shared/native-chat/tools/native-chat-tool-line-label'
import { orcaCliDisplayToolInput } from '../../../../../../shared/cli/orca-cli-display-command'
import type {
  NativeChatMessage,
  NativeChatToolCallBlock
} from '../../../../../../shared/native-chat/native-chat-types'

export type TailLine = { id: string; kind: 'user' | 'assistant' | 'tool'; text: string }

export const TAIL_LINES = 6

const LINE_CHARS = 240

const oneLine = (text: string) => {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > LINE_CHARS ? `${flat.slice(0, LINE_CHARS - 1)}…` : flat
}

/** The words the chat's own tool row shows for this call. */
function toolText(call: NativeChatToolCallBlock): string {
  const label = nativeChatToolLineLabel(call)
  const target =
    label.command && !label.described
      ? orcaCliDisplayToolInput('Bash', label.target, true)
      : label.target
  if (!label.verb || label.described) {
    return target || call.name
  }
  const verb = nativeChatToolRowVerb(label.verb)
  return target ? `${verb} ${target}` : verb
}

/** The newest rows: what the person said, what the agent said, and the tools it ran. */
export function tailLines(messages: readonly NativeChatMessage[], limit = TAIL_LINES): TailLine[] {
  const lines: TailLine[] = []
  for (const message of messages) {
    const role = message.role
    if (role !== 'user' && role !== 'assistant' && role !== 'tool') {
      continue
    }
    message.blocks.forEach((block, index) => {
      const id = `${message.id}:${index}`
      if (block.type === 'text' && role !== 'tool') {
        const text = oneLine(block.text)
        if (text) {
          lines.push({ id, kind: role, text })
        }
      } else if (block.type === 'tool-call') {
        lines.push({ id, kind: 'tool', text: oneLine(toolText(block)) })
      }
    })
  }
  return lines.slice(-limit)
}
