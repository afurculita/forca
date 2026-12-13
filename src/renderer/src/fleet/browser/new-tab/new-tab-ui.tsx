import { cn } from '@/lib/class-names'

/** Matches upstream's New Tab section label: small caps title, then a dimmer detail. */
export function FleetNewTabSection({
  label,
  detail,
  trailing,
  children
}: {
  label: string
  detail?: string
  trailing?: React.ReactNode
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <section className="flex min-w-0 flex-col gap-1.5">
      <h2 className="flex min-w-0 items-center gap-1.5 px-2 text-2xs text-muted-foreground">
        <span className="shrink-0 font-semibold tracking-[0.05em] uppercase">{label}</span>
        {detail ? (
          <>
            <span aria-hidden>·</span>
            <span className="truncate">{detail}</span>
          </>
        ) : null}
        {trailing ? (
          <span className="ml-auto hidden shrink-0 items-center gap-1 @md:inline-flex">
            {trailing}
          </span>
        ) : null}
      </h2>
      {children}
    </section>
  )
}

export const FOCUS_RING = 'outline-none focus-visible:ring-2 focus-visible:ring-ring'

export function FleetIconAction({
  label,
  onClick,
  children,
  className
}: {
  label: string
  onClick: () => void
  children: React.ReactNode
  className?: string
}): React.JSX.Element {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={(event) => {
        event.stopPropagation()
        onClick()
      }}
      className={cn(
        'grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground',
        FOCUS_RING,
        className
      )}
    >
      {children}
    </button>
  )
}

/**
 * Upstream's row is one button; actions sit beside it (not inside), shown on hover or when any
 * part of the row has keyboard focus.
 */
export function FleetRowWithActions({
  row,
  actions
}: {
  row: React.ReactNode
  actions: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="group/frow relative">
      {row}
      <div className="absolute inset-y-0 right-9 flex items-center gap-0.5 opacity-0 group-focus-within/frow:opacity-100 group-hover/frow:opacity-100 [@media(hover:none)]:opacity-100">
        {actions}
      </div>
    </div>
  )
}

const BADGE_COLORS = [
  '#7c5cff',
  '#0ea5e9',
  '#16a34a',
  '#ea580c',
  '#db2777',
  '#64748b',
  '#ca8a04',
  '#0891b2'
]

/** A colored first letter, for sites with no saved icon. */
export function FleetLetterBadge({
  name,
  large = false,
  children
}: {
  name: string
  large?: boolean
  children?: React.ReactNode
}): React.JSX.Element {
  const sum = [...name].reduce((total, char) => total + char.charCodeAt(0), 0)
  return (
    <span
      aria-hidden
      style={{ background: BADGE_COLORS[sum % BADGE_COLORS.length] }}
      className={cn(
        'relative grid shrink-0 place-items-center font-bold text-white',
        large ? 'size-8 rounded-lg text-[15px]' : 'size-5 rounded-[5px] text-[11px]'
      )}
    >
      {(name.trim()[0] ?? '?').toUpperCase()}
      {children}
    </span>
  )
}
