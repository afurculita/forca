// Forca fork (FOR-545): small pieces the task page repeats: a chat card, lines changed, a section
// label and time ranges.
import type React from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { ChatFacts } from '../../../../../../../shared/fleet/trackers/chat-facts-types'
import { ActorBadge, formatSpan } from '../../ui/task-glyphs'
import { agentActor, chatLengthMs, isLiveChat } from './task-page-model'

export function SectionLabel({
  children,
  className
}: {
  children: React.ReactNode
  className?: string
}): React.JSX.Element {
  return (
    <div
      className={cn(
        'flex items-center gap-2 text-2xs font-semibold uppercase tracking-wider text-muted-foreground',
        className
      )}
    >
      {children}
    </div>
  )
}

export function LinesChanged({
  added,
  removed,
  className
}: {
  added: number
  removed: number
  className?: string
}): React.JSX.Element | null {
  if (!added && !removed) {
    return null
  }
  return (
    <span className={cn('inline-flex gap-1.5 font-mono text-2xs tabular-nums', className)}>
      <span className="text-[var(--git-decoration-added)]">+{added}</span>
      <span className="text-[var(--git-decoration-deleted)]">−{removed}</span>
    </span>
  )
}

function useChatStateWord(): (chat: ChatFacts) => string {
  const t = useTranslate()
  return (chat) => {
    if (!chat.found) {
      return t('fleet.taskPage.chatUnknown', 'not on this host')
    }
    if (chat.state === 'working') {
      return t('fleet.taskPage.chatWorking', 'working')
    }
    if (chat.state === 'waiting') {
      return t('fleet.taskPage.chatWaiting', 'waits on you')
    }
    return isLiveChat(chat)
      ? t('fleet.taskPage.chatOpen', 'open')
      : t('fleet.taskPage.chatClosed', 'closed')
  }
}

/** A chat linked to the task: agent, name, length, state and its last recap line. */
export function ChatCard({
  sessionId,
  chat,
  onOpen,
  className
}: {
  sessionId: string
  chat: ChatFacts | null
  onOpen: (sessionId: string) => void
  className?: string
}): React.JSX.Element {
  const t = useTranslate()
  const stateWord = useChatStateWord()
  const length = chat ? formatSpan(chatLengthMs(chat)) : ''
  const line = chat?.state === 'waiting' && chat.waitingFor ? chat.waitingFor : chat?.recapLine
  return (
    <button
      type="button"
      data-forca-task-chat={sessionId}
      onClick={() => onOpen(sessionId)}
      className={cn(
        'flex w-full min-w-0 flex-col gap-1 rounded-md border border-border bg-background px-2.5 py-2 text-left hover:bg-accent',
        className
      )}
    >
      <span className="flex w-full min-w-0 items-center gap-2">
        <ActorBadge actor={agentActor(chat?.agent ?? null)} />
        <span className="min-w-0 flex-1 truncate text-sm text-foreground">
          {chat?.title ?? t('fleet.taskPage.untitledChat', 'Chat')}
        </span>
        <span
          className={cn(
            'shrink-0 text-2xs text-muted-foreground tabular-nums',
            chat?.state === 'waiting' && 'text-status-warning-text'
          )}
        >
          {[length, chat ? stateWord(chat) : null].filter(Boolean).join(' · ')}
        </span>
      </span>
      {line ? <span className="line-clamp-2 text-xs text-muted-foreground">{line}</span> : null}
    </button>
  )
}

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()

const dayText = (at: Date) =>
  at.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(at.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' })
  })

const clock = (at: Date) => at.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })

/** "Dec 26 · 09:20 → 12:10", "Dec 24 09:20 → Dec 26 12:10", or "Dec 26 · since 09:20". */
export function rangeText(start: string | null, end: string | null): string {
  const from = start ? new Date(start) : null
  if (!from || Number.isNaN(from.getTime())) {
    return ''
  }
  const to = end ? new Date(end) : null
  if (!to || Number.isNaN(to.getTime())) {
    return `${dayText(from)} · ${clock(from)} →`
  }
  return sameDay(from, to)
    ? `${dayText(from)} · ${clock(from)} → ${clock(to)}`
    : `${dayText(from)} ${clock(from)} → ${dayText(to)} ${clock(to)}`
}

/** "Dec 26 09:02" for a fact. */
export function dateTimeText(iso: string | null): string {
  const at = iso ? new Date(iso) : null
  return at && !Number.isNaN(at.getTime()) ? `${dayText(at)} ${clock(at)}` : ''
}
