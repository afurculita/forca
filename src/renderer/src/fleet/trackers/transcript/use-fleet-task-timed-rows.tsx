// Forca fork: the agent's `orca fleet-tasks` calls as timed rows in the transcript, so their cards
// show where they happened even while the turn is folded (fleet/plans/tasks-in-chat.md, phase 2).
import { useCallback, useMemo } from 'react'
import {
  isToolCallBlock,
  type NativeChatMessage
} from '../../../../../shared/native-chat/native-chat-types'
import { nativeChatToolCallScript } from '../../../../../shared/native-chat/tools/native-chat-tool-call-script'
import { pairNativeChatToolResults } from '../../../../../shared/native-chat/tools/native-chat-tool-pairing'
import {
  fleetTaskEventsFrom,
  type FleetTaskEvent
} from '../../../../../shared/fleet/trackers/fleet-task-tool-events'
import type { NativeChatTimedRow } from '@/components/native-chat/conversation/slots/native-chat-timed-rows'
import { FleetTaskEventCard } from './FleetTaskEventCards'

type Timed = { key: string; at: number; event: FleetTaskEvent }

/** Each finished task call in the chat, dated by the message that made it. */
export function fleetTaskTimedEvents(messages: readonly NativeChatMessage[]): Timed[] {
  const blocks = messages.flatMap((message) => message.blocks)
  if (
    !blocks.some(
      (block) => isToolCallBlock(block) && JSON.stringify(block.input).includes('fleet-tasks')
    )
  ) {
    return []
  }
  const { resultByCall } = pairNativeChatToolResults(blocks)
  return messages.flatMap((message) => {
    const at = message.timestamp
    if (at === null) {
      return []
    }
    return message.blocks.filter(isToolCallBlock).flatMap((call, index) => {
      const result = resultByCall.get(call)
      const settled = result ? !result.isError : call.state === 'completed'
      const script = settled ? nativeChatToolCallScript(call.name, call.input) : null
      const events = script ? fleetTaskEventsFrom(script, result?.output ?? null) : []
      return events.map((event, n) => ({
        key: `fleet-task:${call.callId ?? `${message.id}:${index}`}:${n}`,
        at,
        event
      }))
    })
  })
}

/** Stable while the task calls stay the same, so streaming text does not rebuild the cards. */
function useFleetTaskTimedRows(
  messages: readonly NativeChatMessage[]
): readonly NativeChatTimedRow[] {
  const signature = JSON.stringify(fleetTaskTimedEvents(messages))
  return useMemo(() => {
    const timed: Timed[] = JSON.parse(signature)
    return timed.map(({ key, at, event }) => ({
      key,
      at,
      node: <FleetTaskEventCard event={event} />
    }))
  }, [signature])
}

const merged = new WeakMap<
  readonly NativeChatTimedRow[],
  { rows: readonly NativeChatTimedRow[] | undefined; all: readonly NativeChatTimedRow[] }
>()

/** The session's timed rows plus the task cards; the same array while neither changes. */
function withFleetTaskRows(
  rows: readonly NativeChatTimedRow[] | undefined,
  taskRows: readonly NativeChatTimedRow[]
): readonly NativeChatTimedRow[] | undefined {
  if (!taskRows.length) {
    return rows
  }
  const known = merged.get(taskRows)
  if (known && known.rows === rows) {
    return known.all
  }
  const all = [...(rows ?? []), ...taskRows]
  merged.set(taskRows, { rows, all })
  return all
}

/** What the chat pane calls: give it the session's timed rows, get them back with the task cards. */
export function useFleetTaskRows(
  messages: readonly NativeChatMessage[]
): (rows: readonly NativeChatTimedRow[] | undefined) => readonly NativeChatTimedRow[] | undefined {
  const taskRows = useFleetTaskTimedRows(messages)
  return useCallback((rows) => withFleetTaskRows(rows, taskRows), [taskRows])
}
