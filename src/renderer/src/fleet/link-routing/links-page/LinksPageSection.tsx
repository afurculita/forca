import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/class-names'

/**
 * Forca fork (fleet/plans/link-routing-next.md, step 4): one section of the Links page. Its head
 * sticks to the top while you scroll through it, and folds the section away.
 */
export function LinksPageSection({
  id,
  title,
  count,
  color = null,
  startOpen = true,
  children
}: {
  id: string
  title: string
  count?: number
  /** A space's own colour, as a dot before its name. */
  color?: string | null
  startOpen?: boolean
  children: React.ReactNode
}): React.JSX.Element {
  // Follows `startOpen` (a space opens once it has rules) until you fold or open it yourself.
  const [picked, setOpen] = useState<boolean | null>(null)
  const open = picked ?? startOpen
  const bodyId = `links-section-${id}`
  return (
    <section data-testid="fleet-links-section" data-section={id} className="pb-2">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen(!open)}
        className="sticky top-0 z-10 flex w-full items-center gap-2 bg-background py-2 text-left text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ChevronRight className={cn('size-3.5 transition-transform', open && 'rotate-90')} />
        {color ? (
          <span
            aria-hidden
            className="size-2 shrink-0 rounded-full"
            style={{ backgroundColor: color }}
          />
        ) : null}
        <span className="truncate">{title}</span>
        {count !== undefined ? (
          <span className="font-mono text-[11px] font-normal tabular-nums">{count}</span>
        ) : null}
      </button>
      {open ? (
        <div id={bodyId} className="pl-5.5">
          {children}
        </div>
      ) : null}
    </section>
  )
}
