// Forca fork: small shared marks for the Tasks tab views (fleet/plans/tasks-redesign.md).
import type { TaskStatus } from '../../../../../../shared/fleet/trackers/tracker-types'
import type { TaskActor } from '../../../../../../shared/fleet/trackers/task-history'
import type { WorkKind } from '../../../../../../shared/fleet/trackers/work-kinds'
import { cn } from '@/lib/class-names'

type StatusId = 'backlog' | 'todo' | 'doing' | 'review' | 'done' | 'wontdo'

export function statusId(status: Pick<TaskStatus, 'id' | 'category'> | null | undefined): StatusId {
  const id = status?.id
  if (id === 'backlog' || id === 'todo' || id === 'doing' || id === 'review' || id === 'wontdo') {
    return id
  }
  if (status?.category === 'done') {
    return 'done'
  }
  if (status?.category === 'doing') {
    return 'doing'
  }
  return 'todo'
}

const FILL: Record<StatusId, string> = {
  backlog: '',
  todo: '',
  doing: 'conic-gradient(currentColor 0 50%, transparent 0)',
  review: 'conic-gradient(currentColor 0 75%, transparent 0)',
  done: 'currentColor',
  wontdo: ''
}

/** Shape carries the state; colour only for done (success). */
export function StatusIcon({
  status,
  className
}: {
  status: Pick<TaskStatus, 'id' | 'category' | 'label'> | null | undefined
  className?: string
}) {
  const id = statusId(status)
  return (
    <span
      role="img"
      aria-label={status?.label ?? id}
      title={status?.label ?? id}
      className={cn(
        'inline-block size-3 shrink-0 rounded-full border-[1.5px]',
        id === 'done' ? 'border-status-success text-status-success' : 'text-foreground/80',
        id === 'backlog' && 'border-dotted border-muted-foreground',
        (id === 'todo' || id === 'wontdo') && 'border-muted-foreground',
        (id === 'doing' || id === 'review') && 'border-foreground/80',
        id === 'wontdo' && 'opacity-60',
        className
      )}
      style={{ background: FILL[id] || undefined }}
    />
  )
}

const KIND_MARK: Record<WorkKind, string> = {
  decision: '◆',
  verify: '✓',
  'follow-up': '↳',
  phase: '#'
}

/** ◆ decision (amber while open), ✓ check, ↳ follow-up, phase number when known. */
export function KindIcon({
  kind,
  phase,
  open = true,
  className
}: {
  kind: WorkKind | null
  phase?: number | null
  open?: boolean
  className?: string
}) {
  if (!kind) {
    return <span className={cn('inline-block w-4 shrink-0', className)} />
  }
  const mark = kind === 'phase' && phase ? String(phase) : KIND_MARK[kind]
  return (
    <span
      aria-hidden
      className={cn(
        'inline-grid w-4 shrink-0 place-items-center text-2xs text-muted-foreground tabular-nums',
        kind === 'decision' && open && 'text-status-warning',
        kind === 'verify' && 'text-status-success',
        className
      )}
    >
      {mark}
    </span>
  )
}

const AGENT_INITIAL: Record<string, string> = {
  claude: 'C',
  codex: 'X',
  gemini: 'G',
  opencode: 'O'
}

export function actorName(actor: TaskActor | null | undefined): string {
  if (!actor || actor.type === 'person') {
    return 'You'
  }
  if (actor.type === 'system') {
    return 'Forca'
  }
  const agent = actor.agent.charAt(0).toUpperCase() + actor.agent.slice(1)
  return actor.botName ? `${actor.botName} (${agent})` : agent
}

/** Who did it: you, an agent (first letter), or Forca itself. */
export function ActorBadge({
  actor,
  className
}: {
  actor: TaskActor | null | undefined
  className?: string
}) {
  const label = actorName(actor)
  const mark =
    !actor || actor.type === 'person'
      ? '•'
      : actor.type === 'system'
        ? 'F'
        : (AGENT_INITIAL[actor.agent] ?? actor.agent.charAt(0).toUpperCase())
  return (
    <span
      title={label}
      aria-label={label}
      className={cn(
        'inline-grid size-4 shrink-0 place-items-center rounded-[4px] border border-border bg-secondary text-[9px] font-semibold text-secondary-foreground',
        (!actor || actor.type === 'person') && 'rounded-full',
        className
      )}
    >
      {mark}
    </span>
  )
}

export type PhaseState = 'todo' | 'doing' | 'review' | 'done'

/** One block per phase, in order. */
export function PhaseBar({ phases, className }: { phases: PhaseState[]; className?: string }) {
  const done = phases.filter((phase) => phase === 'done').length
  return (
    <span
      className={cn('inline-flex shrink-0 gap-[3px]', className)}
      role="img"
      aria-label={`${done} of ${phases.length} phases done`}
    >
      {phases.map((phase, index) => (
        <span
          key={index}
          className={cn(
            'block h-[5px] w-3.5 rounded-[2px] bg-muted',
            phase === 'done' && 'bg-status-success',
            phase === 'doing' && 'bg-foreground/80',
            phase === 'review' && 'bg-foreground/40'
          )}
        />
      ))}
    </span>
  )
}

export function phaseState(
  status: Pick<TaskStatus, 'id' | 'category'> | null | undefined
): PhaseState {
  const id = statusId(status)
  if (id === 'done' || id === 'wontdo') {
    return 'done'
  }
  if (id === 'doing' || id === 'review') {
    return id
  }
  return 'todo'
}

const DAY = 86_400_000

/** "12:58" today, "yesterday", "Dec 24", or "Dec 24, 2025" in another year. */
export function formatWhen(iso: string | null | undefined, now = new Date()): string {
  if (!iso) {
    return ''
  }
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) {
    return ''
  }
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  if (at.getTime() >= startOfToday) {
    return at.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  }
  if (at.getTime() >= startOfToday - DAY) {
    return 'yesterday'
  }
  return at.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(at.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' })
  })
}

/** "23 min", "2 h 10 min". */
export function formatSpan(ms: number | null | undefined): string {
  if (ms == null || ms < 0) {
    return ''
  }
  const minutes = Math.round(ms / 60_000)
  if (minutes < 60) {
    return `${Math.max(1, minutes)} min`
  }
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest ? `${hours} h ${rest} min` : `${hours} h`
}
