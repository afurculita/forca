// Forca fork: pieces shared by the recap strip (in the chat) and the peek (in the sidebar).
import type React from 'react'
import { Check, CircleAlert, Target, TriangleAlert } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { DiffLineCounts } from '@/components/right-sidebar/source-control/listing/diff-line-counts'
import { useTranslate } from '@/i18n/use-translate'
import {
  sessionRecapAge,
  type SessionRecapState
} from '../../../../shared/fleet/session-recap/session-recap-text'
import type { SessionRecapFacts } from '../../../../shared/fleet/session-recap/session-recap-types'
import { sessionRecapWorkingAgents } from '../../../../shared/fleet/session-recap/session-recap-facts'

const STATE_DOT: Record<SessionRecapState, string> = {
  working: 'bg-blue-500 animate-pulse',
  'needs-you': 'bg-amber-500',
  stopped: 'bg-emerald-500'
}

export function SessionRecapStateDot({ state }: { state: SessionRecapState }): React.JSX.Element {
  return <span aria-hidden className={cn('size-2 shrink-0 rounded-full', STATE_DOT[state])} />
}

// Fixed hues, not the theme's chart colors: some themes make those five shades of one color.
const AGENT_DOT = ['bg-sky-500', 'bg-emerald-500', 'bg-amber-500', 'bg-violet-500', 'bg-rose-500']

/** A small round dot in an agent's color (1–5): 1 is the main agent. */
export function SessionRecapAgentDot({
  color,
  className
}: {
  color: number
  className?: string
}): React.JSX.Element {
  return (
    <span
      aria-hidden
      className={cn('size-2 shrink-0 rounded-full', AGENT_DOT[(color - 1) % 5], className)}
    />
  )
}

export function SessionRecapPill({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-border bg-background px-2 py-px text-[11px] text-muted-foreground">
      {children}
    </span>
  )
}

export function SessionRecapLineCounts({
  added,
  removed
}: {
  added: number
  removed: number
}): React.JSX.Element {
  return <DiffLineCounts added={added} removed={removed} />
}

export function SessionRecapFilesPill({ facts }: { facts: SessionRecapFacts }): React.JSX.Element {
  const t = useTranslate()
  return (
    <SessionRecapPill>
      {t('fleet.sessionRecap.files', '{{count}} files', { count: facts.files.length })}
      {facts.files.length > 0 ? (
        <SessionRecapLineCounts added={facts.added} removed={facts.removed} />
      ) : null}
    </SessionRecapPill>
  )
}

export function SessionRecapAgentsPill({
  facts
}: {
  facts: SessionRecapFacts
}): React.JSX.Element | null {
  const t = useTranslate()
  if (facts.agents.length === 0) {
    return null
  }
  const working = sessionRecapWorkingAgents(facts)
  return (
    <SessionRecapPill>
      {working > 0
        ? t('fleet.sessionRecap.agentsWorking', '{{count}} subagents · {{working}} running', {
            count: facts.agents.length,
            working
          })
        : t('fleet.sessionRecap.agents', '{{count}} subagents', { count: facts.agents.length })}
    </SessionRecapPill>
  )
}

export function SessionRecapDoneList({
  items,
  limit
}: {
  items: readonly string[]
  limit?: number
}): React.JSX.Element {
  const shown = limit === undefined ? items : items.slice(0, limit)
  return (
    <ul className="m-0 flex list-none flex-col gap-1 p-0">
      {shown.map((item) => (
        <li key={item} className="flex gap-1.5 text-[12.5px] leading-snug">
          <Check className="mt-0.5 size-3.5 shrink-0 text-status-success" />
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ul>
  )
}

/** What the user wants done, so the rest of the recap reads against it. */
export function SessionRecapGoal({ text }: { text: string }): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="flex gap-1.5 text-[12.5px] leading-snug text-muted-foreground">
      <Target className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <span className="min-w-0">
        <b className="font-medium text-foreground">{t('fleet.sessionRecap.goal', 'Goal:')}</b>{' '}
        {text}
      </span>
    </div>
  )
}

/** Roadblocks and problems the work hit; each says whether it is solved or still open. */
export function SessionRecapProblemList({
  items
}: {
  items: readonly string[]
}): React.JSX.Element {
  return (
    <ul className="m-0 flex list-none flex-col gap-1 p-0">
      {items.map((item) => (
        <li key={item} className="flex gap-1.5 text-[12.5px] leading-snug">
          <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-status-warning" aria-hidden />
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ul>
  )
}

export function SessionRecapNeedsYou({ text }: { text: string }): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="flex gap-1.5 rounded-md border border-status-warning-border bg-status-warning-background px-2.5 py-1.5 text-[12.5px]">
      <CircleAlert className="mt-0.5 size-3.5 shrink-0 text-status-warning" />
      <span className="min-w-0">
        <b>{t('fleet.sessionRecap.needsYou', 'Needs you:')}</b> {text}
      </span>
    </div>
  )
}

export function SessionRecapHeading({
  children
}: {
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="mb-1 mt-2.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
      {children}
    </div>
  )
}

export function useSessionRecapAge(): (at: number) => string {
  const t = useTranslate()
  return (at) => {
    const age = sessionRecapAge(at, Date.now())
    switch (age.unit) {
      case 'now':
        return t('fleet.sessionRecap.ageNow', 'just now')
      case 'min':
        return t('fleet.sessionRecap.ageMinutes', '{{n}} min ago', { n: age.n })
      case 'h':
        return t('fleet.sessionRecap.ageHours', '{{n}} h ago', { n: age.n })
      case 'd':
        return t('fleet.sessionRecap.ageDays', '{{n}} d ago', { n: age.n })
    }
  }
}
