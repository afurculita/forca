// Forca fork (FOR-547): parts the Decisions log and the Activity feed share: day headings, the
// handoff quote, who did it, and opening the chat an entry came from.
import type React from 'react'
import { translate } from '@/i18n/i18n'
import { cn } from '@/lib/class-names'
import type { ActivityActor } from '../../../../../../shared/fleet/trackers/activity-types'
import type { TaskActor } from '../../../../../../shared/fleet/trackers/task-history'

const DAY = 86_400_000

/** The local day of an ISO time or YYYY-MM-DD date, as YYYY-MM-DD; null when unreadable. */
export function localDay(at: string | null | undefined): string | null {
  if (!at) {
    return null
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(at)) {
    return at
  }
  const ms = Date.parse(at)
  if (!Number.isFinite(ms)) {
    return null
  }
  const date = new Date(ms)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/** "Today · Dec 26", "Yesterday · Dec 25", "Dec 24", "Dec 24, 2025". */
export function dayLabel(day: string, now = new Date()): string {
  const [year, month, date] = day.split('-').map(Number)
  const at = new Date(year ?? 0, (month ?? 1) - 1, date ?? 1)
  const shown = at.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(at.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' })
  })
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  if (at.getTime() === today) {
    return `${translate('fleet.tasksTab.feed.today', 'Today')} · ${shown}`
  }
  if (at.getTime() === today - DAY) {
    return `${translate('fleet.tasksTab.feed.yesterday', 'Yesterday')} · ${shown}`
  }
  return shown
}

export function DayHeading({ day, now }: { day: string; now?: Date }): React.JSX.Element {
  return (
    <h3 className="px-2.5 pt-3 pb-0.5 text-2xs font-medium uppercase tracking-wider text-muted-foreground">
      {dayLabel(day, now)}
    </h3>
  )
}

/** "12:58" in the reader's clock. */
export function timeOf(at: string): string {
  const ms = Date.parse(at)
  return Number.isFinite(ms)
    ? new Date(ms).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
    : ''
}

/** The Activity feed's loose actor as the task history's. */
export function taskActorOf(actor: ActivityActor | null): TaskActor | null {
  if (!actor) {
    return null
  }
  if (actor.kind === 'person') {
    return { type: 'person' }
  }
  if (actor.kind === 'system') {
    return { type: 'system' }
  }
  return {
    type: 'agent',
    agent: actor.agent ?? actor.kind,
    ...(actor.chatId ? { sessionId: actor.chatId } : {})
  }
}

type HandoffPart = { label: string | null; text: string }

const PART = /\b(Shipped|Left|Watch(?: out)?|Next)\s*:\s*/gi

/** A handoff note cut at its "Shipped:", "Left:" and "Watch:" words, when it has them. */
export function handoffParts(note: string): HandoffPart[] {
  const marks = [...note.matchAll(PART)]
  if (marks.length === 0) {
    return [{ label: null, text: note.trim() }]
  }
  const parts: HandoffPart[] = []
  const lead = note.slice(0, marks[0]?.index ?? 0).trim()
  if (lead) {
    parts.push({ label: null, text: lead })
  }
  marks.forEach((mark, index) => {
    const start = (mark.index ?? 0) + mark[0].length
    const end = marks[index + 1]?.index ?? note.length
    const text = note.slice(start, end).trim()
    if (text) {
      const word = mark[1] ?? ''
      parts.push({ label: word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(), text })
    }
  })
  return parts
}

export function HandoffQuote({
  note,
  className
}: {
  note: string
  className?: string
}): React.JSX.Element {
  return (
    <p
      className={cn(
        'mt-1.5 rounded-md border border-border bg-muted/40 px-2.5 py-1.5 text-xs text-foreground/85',
        className
      )}
    >
      {handoffParts(note).map((part, index) => (
        <span key={index}>
          {index > 0 ? ' ' : null}
          {part.label ? <span className="font-semibold text-foreground">{part.label} </span> : null}
          {part.text}
        </span>
      ))}
    </p>
  )
}

/** Shows the chat with this session id, wherever it lives. */
export function openChat(sessionId: string): void {
  // Why: loaded on use, so the tab does not carry the router and its openers.
  void import('../../../forca-url/navigate-forca-url').then(({ navigateForcaTarget }) =>
    navigateForcaTarget({ kind: 'chat', sessionId, itemId: null })
  )
}
