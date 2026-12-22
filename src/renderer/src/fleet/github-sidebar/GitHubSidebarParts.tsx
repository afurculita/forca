// Forca fork: the GitHub tab's sticky foldable section and its two-line row (fleet/plans/github-sidebar.md).
import { ChevronRight, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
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

/** A two-line row. `actions` (buttons) take the meta's place while the row is hovered or focused. */
export function GitHubRow({
  icon,
  title,
  meta,
  detail,
  actions,
  onClick,
  testId
}: {
  icon: React.ReactNode
  title: string
  meta?: React.ReactNode
  detail?: string
  actions?: React.ReactNode
  onClick: () => void
  testId?: string
}): React.JSX.Element {
  return (
    <div
      data-github-row={testId}
      className="group relative flex w-full min-w-0 items-start gap-2 rounded-md px-2 py-1 hover:bg-accent/60 has-[:focus-visible]:bg-accent/60"
    >
      {/* Why: the whole row opens it, and the action buttons cannot sit inside a button. */}
      <button
        type="button"
        aria-label={title}
        className="absolute inset-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        onClick={onClick}
      />
      <span className="pointer-events-none mt-0.5 flex size-3.5 shrink-0 items-center justify-center">
        {icon}
      </span>
      <span className="pointer-events-none min-w-0 flex-1">
        <span className="flex h-[18px] min-w-0 items-center gap-2 text-[13px]">
          <span className="min-w-0 flex-1 truncate">{title}</span>
          {meta ? (
            <span
              className={cn(
                'shrink-0 text-[12px] text-muted-foreground',
                actions && 'group-hover:hidden group-has-[:focus-visible]:hidden'
              )}
            >
              {meta}
            </span>
          ) : null}
          {actions ? (
            <span className="pointer-events-auto relative hidden shrink-0 items-center gap-0.5 group-hover:flex group-has-[:focus-visible]:flex">
              {actions}
            </span>
          ) : null}
        </span>
        {detail ? (
          <span className="block truncate text-[12px] text-muted-foreground/80">{detail}</span>
        ) : null}
      </span>
    </div>
  )
}

/** A small text button in a row's hover actions. */
export function GitHubRowAction({
  label,
  busy,
  disabled,
  onClick
}: {
  label: string
  busy?: boolean
  disabled?: boolean
  onClick: () => void
}): React.JSX.Element {
  return (
    <Button
      type="button"
      variant="ghost-on-accent"
      size="xs"
      className="h-[18px] gap-1 rounded px-1.5 text-[11px]"
      disabled={disabled}
      aria-busy={busy}
      onClick={onClick}
    >
      {busy ? <Loader2 className="size-3 animate-spin" /> : null}
      {label}
    </Button>
  )
}

export function GitHubQuietRow({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <div className="px-2 py-1 pl-7 text-[12px] text-muted-foreground">{children}</div>
}
