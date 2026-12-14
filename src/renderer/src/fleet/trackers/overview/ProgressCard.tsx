// Forca fork: a goal's or project's card: name, progress bar and "done of total".
import { cn } from '@/lib/class-names'
import type { Progress } from '../../../../../shared/fleet/trackers/overview-types'

export function progressPercent(progress: Progress | undefined): number {
  return progress?.total ? Math.round((progress.done / progress.total) * 100) : 0
}

export function ProgressBar({
  progress,
  barClass
}: {
  progress: Progress | undefined
  barClass: string
}): React.JSX.Element {
  return (
    <span
      className="block h-1.5 w-full overflow-hidden rounded-full bg-muted"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progressPercent(progress)}
    >
      <span
        className={cn('block h-full rounded-full', barClass)}
        style={{ width: `${progressPercent(progress)}%` }}
      />
    </span>
  )
}

export function ProgressCard({
  name,
  dotClass,
  progress,
  extra,
  onClick
}: {
  name: string
  dotClass: string
  progress: Progress | undefined
  extra?: string
  onClick: () => void
}): React.JSX.Element {
  return (
    <button
      type="button"
      className="flex w-56 shrink-0 flex-col gap-1.5 rounded-md border border-border/60 p-2.5 text-left hover:bg-accent/50"
      onClick={onClick}
    >
      <span className="flex items-center gap-1.5 text-sm text-foreground">
        <span className={cn('size-2 shrink-0 rounded-full', dotClass)} />
        <span className="truncate">{name}</span>
      </span>
      <ProgressBar progress={progress} barClass={dotClass} />
      <span className="text-xs text-muted-foreground">
        {progress?.done ?? 0} of {progress?.total ?? 0} done{extra ? ` · ${extra}` : ''}
      </span>
    </button>
  )
}
