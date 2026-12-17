// Forca fork: the Memory page's one list: a search over memory and notes, then You, each project
// (the one in use marked), General notes, and at the bottom Inbox, History, Import and the settings.
import { BookOpen, History, Import, Inbox, Search, Settings } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { appStoreActions } from '@/store/actions'
import type { MemoryShelf } from './memory-page-shelves'

export type MemoryView =
  | { kind: 'shelf'; key: string; topic?: string | null; highlight?: string | null }
  | { kind: 'notes'; note?: string | null }
  | { kind: 'inbox' }
  | { kind: 'history' }
  | { kind: 'import' }

const itemClass = (on: boolean): string =>
  cn(
    'flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-[13px] text-muted-foreground hover:bg-accent hover:text-accent-foreground',
    on && 'bg-accent font-medium text-foreground'
  )

function Count({ value }: { value: number }): React.JSX.Element {
  return <span className="ml-auto text-[11px] tabular-nums text-muted-foreground">{value}</span>
}

function Section({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="px-2.5 pt-3 pb-1 text-[10.5px] tracking-wider text-muted-foreground uppercase">
      {children}
    </div>
  )
}

export function MemoryNav({
  shelves,
  current,
  notes,
  inbox,
  view,
  onView,
  query,
  onQuery
}: {
  shelves: readonly MemoryShelf[]
  current: string | null
  notes: number
  inbox: number
  view: MemoryView
  onView: (view: MemoryView) => void
  query: string
  onQuery: (query: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const you = shelves.find((shelf) => shelf.kind === 'you')
  const projects = shelves.filter((shelf) => shelf.kind === 'project')
  const on = (kind: MemoryView['kind'], key?: string): boolean =>
    query === '' && view.kind === kind && (key === undefined || ('key' in view && view.key === key))
  const openSettings = (): void => {
    appStoreActions.openSettingsTarget({ pane: 'memory', repoId: null })
    appStoreActions.openSettingsPage()
  }
  return (
    <nav
      aria-label={t('fleet.memoryPage.title', 'Memory')}
      className="flex w-[232px] shrink-0 flex-col gap-0.5 border-r border-border bg-card/60 px-2.5 py-3.5 @max-[60rem]/rail-page:w-[184px]"
    >
      <label className="mb-2 flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5 text-muted-foreground focus-within:border-ring">
        <Search className="size-3.5 shrink-0" />
        <input
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          aria-label={t('fleet.memoryPage.search', 'Search memory & notes')}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              onQuery('')
            }
          }}
          placeholder={t('fleet.memoryPage.search', 'Search memory & notes')}
          className="min-w-0 flex-1 bg-transparent text-[13px] text-foreground outline-none placeholder:text-muted-foreground"
        />
      </label>
      <Section>{t('fleet.memoryPage.personal', 'Personal')}</Section>
      {you ? (
        <button
          type="button"
          className={itemClass(on('shelf', you.key))}
          aria-current={on('shelf', you.key) ? 'page' : undefined}
          onClick={() => onView({ kind: 'shelf', key: you.key })}
        >
          <span className="grid size-[18px] place-items-center rounded-full bg-muted text-[9px] font-semibold text-foreground">
            {t('fleet.memoryPage.youInitial', 'Y')}
          </span>
          {t('fleet.memoryPage.you', 'You')}
          <Count value={you.factCount} />
        </button>
      ) : null}
      <Section>{t('fleet.memoryPage.projects', 'Projects')}</Section>
      <div className="-mx-1 flex max-h-[40%] min-h-0 flex-col gap-0.5 overflow-y-auto px-1">
        {projects.map((shelf) => (
          <button
            key={shelf.key}
            type="button"
            className={itemClass(on('shelf', shelf.key))}
            aria-current={on('shelf', shelf.key) ? 'page' : undefined}
            onClick={() => onView({ kind: 'shelf', key: shelf.key })}
          >
            <span className="size-1.5 shrink-0 rounded-full bg-muted-foreground/60" />
            <span className="truncate">{shelf.label}</span>
            {shelf.key === current ? (
              <span className="ml-auto shrink-0 rounded border border-border px-1.5 text-[9.5px] text-muted-foreground">
                {t('fleet.memoryPage.current', 'current')}
              </span>
            ) : (
              <Count value={shelf.factCount} />
            )}
          </button>
        ))}
      </div>
      <Section>{t('fleet.memoryPage.knowledge', 'Knowledge')}</Section>
      <button
        type="button"
        className={itemClass(on('notes'))}
        aria-current={on('notes') ? 'page' : undefined}
        onClick={() => onView({ kind: 'notes' })}
      >
        <BookOpen className="size-4 shrink-0" />
        {t('fleet.memoryPage.notes', 'General notes')}
        <Count value={notes} />
      </button>
      <div className="flex-1" />
      <button
        type="button"
        className={itemClass(on('inbox'))}
        aria-current={on('inbox') ? 'page' : undefined}
        onClick={() => onView({ kind: 'inbox' })}
      >
        <Inbox className="size-4 shrink-0" />
        {t('fleet.memoryPage.inbox', 'Inbox')}
        {inbox > 0 ? (
          <span className="ml-auto grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[var(--status-warning)] px-1.5 text-[10.5px] font-semibold text-background">
            {inbox}
          </span>
        ) : null}
      </button>
      <button
        type="button"
        className={itemClass(on('history'))}
        aria-current={on('history') ? 'page' : undefined}
        onClick={() => onView({ kind: 'history' })}
      >
        <History className="size-4 shrink-0" />
        {t('fleet.memoryPage.history', 'History')}
      </button>
      <button
        type="button"
        className={itemClass(on('import'))}
        aria-current={on('import') ? 'page' : undefined}
        onClick={() => onView({ kind: 'import' })}
      >
        <Import className="size-4 shrink-0" />
        {t('fleet.memoryPage.import', 'Import')}
      </button>
      <button type="button" className={itemClass(false)} onClick={openSettings}>
        <Settings className="size-4 shrink-0" />
        {t('fleet.memoryPage.settings', 'Memory settings')}
      </button>
    </nav>
  )
}
