// Forca fork: small pieces the Now view's sections share (fleet/plans/tasks-redesign.md, "Now").
import { useEffect, useRef, useState } from 'react'
import type React from 'react'
import { GitCommitHorizontal } from 'lucide-react'
import { cn } from '@/lib/class-names'
import type { FleetGoal } from '../../../../../../../shared/fleet/trackers/goal-types'
import type { CheckOutcome } from '../../../../../../../shared/fleet/trackers/task-history'
import type { FleetTaskSummary } from '../../../../../../../shared/fleet/trackers/tracker-types'

export type NowActions = {
  openTask: (task: FleetTaskSummary) => void
  openPlan: (goalId: string) => void
  openChat: (sessionId: string) => void
  /** Picks a decision's option (0-based); false when saving failed. */
  answer: (task: FleetTaskSummary, option: number) => Promise<boolean>
  /** A check's steps, read from the full task when the list has none. */
  loadSteps: (task: FleetTaskSummary) => Promise<string[]>
  checkResult: (task: FleetTaskSummary, outcome: CheckOutcome, note: string) => Promise<boolean>
  approve: (goal: FleetGoal) => Promise<void>
  sendBack: (goal: FleetGoal, note: string) => Promise<boolean>
  start: (task: FleetTaskSummary) => void
}

export const ROW =
  'flex min-w-0 items-center gap-2.5 rounded-md px-2 py-1.5 text-[13px] hover:bg-accent'
export const KEY = 'w-14 shrink-0 font-mono text-2xs text-muted-foreground'
export const META = 'truncate text-xs text-muted-foreground'

export function SectionHead({
  title,
  count,
  right
}: {
  title: string
  count?: React.ReactNode
  right?: React.ReactNode
}): React.JSX.Element {
  return (
    <h3 className="mt-5 mb-1.5 flex items-center gap-2 text-2xs font-semibold tracking-wider text-muted-foreground uppercase first:mt-0">
      {title}
      {count !== undefined ? (
        <span className="font-medium text-muted-foreground/70">{count}</span>
      ) : null}
      {right ? (
        <span className="ms-auto flex items-center gap-1 font-normal tracking-normal normal-case">
          {right}
        </span>
      ) : null}
    </h3>
  )
}

export function useBusy(): [boolean, (run: () => Promise<unknown>) => void] {
  const [busy, setBusy] = useState(false)
  const live = useRef(true)
  useEffect(
    () => () => {
      live.current = false
    },
    []
  )
  return [
    busy,
    (run) => {
      setBusy(true)
      void run().finally(() => live.current && setBusy(false))
    }
  ]
}

export function NeedMeta({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="mt-px flex min-w-0 flex-wrap items-center gap-x-1 text-xs text-muted-foreground">
      {children}
    </div>
  )
}

export function Dot(): React.JSX.Element {
  return <span aria-hidden>·</span>
}

export function Commits({ count }: { count: number }): React.JSX.Element | null {
  return count ? (
    <span className="inline-flex items-center gap-0.5 tabular-nums">
      <GitCommitHorizontal aria-hidden className="size-3.5" />
      {count}
    </span>
  ) : null
}

export function Pill({
  children,
  warn = false
}: {
  children: React.ReactNode
  warn?: boolean
}): React.JSX.Element {
  return (
    <span
      className={cn(
        'inline-flex h-[19px] items-center rounded-full border border-border px-2 text-2xs whitespace-nowrap text-muted-foreground',
        warn && 'border-status-warning-border bg-status-warning-background text-status-warning-text'
      )}
    >
      {children}
    </span>
  )
}
