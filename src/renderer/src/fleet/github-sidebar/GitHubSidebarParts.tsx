// Forca fork: the GitHub tab's sticky foldable section and its two-line row (fleet/plans/github-sidebar.md).
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/class-names'

export function GitHubSection({
  id,
  title,
  count,
  all,
  folded,
  onFold,
  children
}: {
  id: string
  title: string
  count?: string
  all?: { label: string; onClick: () => void }
  folded: boolean
  onFold: (folded: boolean) => void
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <section data-github-section={id}>
      <div className="sticky top-0 z-10 flex items-center gap-1.5 bg-sidebar px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        <button
          type="button"
          className="flex min-w-0 flex-1 items-center gap-1 text-left hover:text-foreground"
          aria-expanded={!folded}
          onClick={() => onFold(!folded)}
        >
          <ChevronRight
            size={12}
            className={cn('shrink-0 transition-transform', !folded && 'rotate-90')}
          />
          <span className="truncate">{title}</span>
          {count ? (
            <span className="font-medium normal-case tracking-normal text-muted-foreground/70">
              {count}
            </span>
          ) : null}
        </button>
        {all ? (
          <button
            type="button"
            className="shrink-0 font-medium normal-case tracking-normal hover:text-foreground"
            onClick={all.onClick}
          >
            {all.label}
          </button>
        ) : null}
      </div>
      {folded ? null : <div className="px-1 pb-1.5">{children}</div>}
    </section>
  )
}

export function GitHubRow({
  icon,
  title,
  meta,
  detail,
  onClick,
  testId
}: {
  icon: React.ReactNode
  title: string
  meta?: React.ReactNode
  detail?: string
  onClick: () => void
  testId?: string
}): React.JSX.Element {
  return (
    <button
      type="button"
      data-github-row={testId}
      className="flex w-full min-w-0 items-start gap-2 rounded-md px-2 py-1 text-left hover:bg-accent/60"
      onClick={onClick}
    >
      <span className="mt-0.5 flex size-3.5 shrink-0 items-center justify-center">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-2 text-[13px]">
          <span className="min-w-0 flex-1 truncate">{title}</span>
          {meta ? <span className="shrink-0 text-[12px] text-muted-foreground">{meta}</span> : null}
        </span>
        {detail ? (
          <span className="block truncate text-[12px] text-muted-foreground/80">{detail}</span>
        ) : null}
      </span>
    </button>
  )
}

export function GitHubQuietRow({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <div className="px-2 py-1 pl-7 text-[12px] text-muted-foreground">{children}</div>
}
