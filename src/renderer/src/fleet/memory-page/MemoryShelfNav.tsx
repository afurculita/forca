// Forca fork: the Memory page's left column: You, then each project's memory.
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import type { MemoryShelf } from './memory-page-shelves'

function ShelfButton({
  shelf,
  label,
  active,
  onSelect
}: {
  shelf: MemoryShelf
  label: string
  active: boolean
  onSelect: (key: string) => void
}): React.JSX.Element {
  return (
    <button
      type="button"
      onClick={() => onSelect(shelf.key)}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[13px]',
        active ? 'bg-accent font-medium text-accent-foreground' : 'hover:bg-foreground/[0.05]'
      )}
    >
      <span className="truncate">{label}</span>
      <span className="text-xs tabular-nums text-muted-foreground">{shelf.factCount}</span>
    </button>
  )
}

function Heading({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="mt-3 mb-1 px-2 text-2xs font-medium uppercase tracking-wide text-muted-foreground first:mt-0">
      {children}
    </div>
  )
}

export function MemoryShelfNav({
  shelves,
  selected,
  onSelect
}: {
  shelves: readonly MemoryShelf[]
  selected: string
  onSelect: (key: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const you = shelves.filter((shelf) => shelf.kind === 'you')
  const projects = shelves.filter((shelf) => shelf.kind === 'project')
  return (
    <nav
      className="flex w-48 shrink-0 flex-col"
      aria-label={t('fleet.memoryPage.shelves', 'Shelves')}
    >
      <Heading>{t('fleet.memoryPage.personal', 'Personal')}</Heading>
      {you.map((shelf) => (
        <ShelfButton
          key={shelf.key}
          shelf={shelf}
          label={t('fleet.memoryPage.you', 'You')}
          active={shelf.key === selected}
          onSelect={onSelect}
        />
      ))}
      {projects.length > 0 ? <Heading>{t('fleet.memoryPage.projects', 'Projects')}</Heading> : null}
      {projects.map((shelf) => (
        <ShelfButton
          key={shelf.key}
          shelf={shelf}
          label={shelf.label}
          active={shelf.key === selected}
          onSelect={onSelect}
        />
      ))}
    </nav>
  )
}
