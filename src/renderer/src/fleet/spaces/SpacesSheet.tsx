import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Pin, Search } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { formatUiRelativeTime } from '@/i18n/relative-time-format'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { useSpaces } from './spaces-store'
import {
  usePinnedSpaces,
  useShownSpace,
  useSpaceCatalog,
  useSpaceList,
  useSpaceRows,
  useSpaceSections,
  useSpaceStatus,
  type SpaceInfo
} from './space-data'
import {
  matchesQuery,
  passesSheetFilter,
  recentAndBusy,
  SHEET_FILTERS,
  sheetFilterCounts,
  type SheetFilter,
  type SpaceStatus
} from './space-nav-model'
import { SpaceSquare } from './SpaceIcon'
import { ActivityBadges, activityLabel } from './SpaceBadges'
import { NO_ACTIVITY, type SpaceActivity } from './space-activity'
import { useSpaceActivity } from './space-tasks'
import {
  QuietLinkDot,
  openSpaceAtLinks,
  quietLinkLabel,
  useQuietLinkCounts
} from '../link-routing/QuietLinkDot'
import { SpaceMenu, SpaceMenuDialogs } from './SpaceMenu'
import { OrcaNote } from '../mascot/OrcaMascot'
import { FindIconsButton } from './icons'
import { SpaceDragContext, useDockDrag, useSpaceDraggable } from './SpaceDragContext'
import {
  groupCardSections,
  SheetViewSwitch,
  treeCardSections,
  useSheetTree,
  type CardSection
} from './SheetTree'

const RECENT_LIMIT = 4

/** Moves the selection to the card left, right, above or below, by where the cards sit. */
function nextCard(
  cards: readonly HTMLElement[],
  current: HTMLElement | undefined,
  key: string
): HTMLElement | undefined {
  if (!current) {
    return key === 'ArrowUp' ? cards.at(-1) : cards[0]
  }
  const index = cards.indexOf(current)
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    return cards[index + (key === 'ArrowLeft' ? -1 : 1)] ?? current
  }
  const from = current.getBoundingClientRect()
  const down = key === 'ArrowDown'
  const others = cards
    .map((card) => ({ card, box: card.getBoundingClientRect() }))
    .filter(({ box }) => (down ? box.top > from.top + 4 : box.top < from.top - 4))
  if (others.length === 0) {
    return current
  }
  const rowTop = down
    ? Math.min(...others.map(({ box }) => box.top))
    : Math.max(...others.map(({ box }) => box.top))
  const row = others.filter(({ box }) => Math.abs(box.top - rowTop) < 4)
  const center = from.left + from.width / 2
  row.sort(
    (a, b) =>
      Math.abs(a.box.left + a.box.width / 2 - center) -
      Math.abs(b.box.left + b.box.width / 2 - center)
  )
  return row[0]?.card ?? current
}

function SpaceCard({
  space,
  status,
  activity,
  links,
  workspaces,
  pinned,
  current,
  selected,
  recent,
  spaceIds,
  now,
  cardKey,
  onOpen,
  onHover
}: {
  space: SpaceInfo
  status: SpaceStatus | undefined
  activity: SpaceActivity
  /** Links that landed here quietly (link routing step 6); opening the card goes to the newest. */
  links: number
  workspaces: number
  pinned: boolean
  current: boolean
  selected: boolean
  recent: boolean
  spaceIds: readonly string[]
  now: number
  cardKey: string
  onOpen: () => void
  onHover: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const waiting = status?.waiting ?? 0
  const working = status?.working ?? false
  const counts = t('fleet.spaces.sheet.workspaces', '{{count}} workspaces', {
    count: workspaces,
    defaultValue_one: '{{count}} workspace'
  })
  const { ref: dragRef, listeners: dragListeners } = useSpaceDraggable(space, 'sheet')
  const last = status?.lastActivityAt ?? 0
  const quiet = last > 0 ? `${counts} · ${formatUiRelativeTime(last - now)}` : counts
  const sub =
    recent && waiting > 0
      ? t('fleet.spaces.sheet.waiting', '{{count}} waiting on you', { count: waiting })
      : recent && working
        ? t('fleet.spaces.sheet.working', 'Agent working')
        : quiet
  return (
    <div className="group/card relative min-w-0">
      <SpaceMenu space={space} spaceIds={spaceIds}>
        <button
          ref={dragRef}
          {...dragListeners}
          type="button"
          tabIndex={-1}
          data-forca-space-sheet-card={space.id}
          aria-label={[activityLabel(t, space.name, activity), quietLinkLabel(t, links)]
            .filter(Boolean)
            .join(', ')}
          data-card-key={cardKey}
          data-selected={selected ? 'true' : undefined}
          aria-current={current ? 'true' : undefined}
          onClick={onOpen}
          onMouseMove={onHover}
          className={cn(
            'flex h-[60px] w-full min-w-0 items-center gap-3 rounded-[10px] border border-border/60 bg-foreground/[0.03] py-2 ps-2.5 pe-3 text-left transition-colors outline-none',
            'hover:border-foreground/20 hover:bg-foreground/[0.06]',
            current && 'border-foreground/25',
            selected && 'border-ring bg-accent/70 hover:border-ring hover:bg-accent/70'
          )}
        >
          <span className="relative shrink-0">
            <SpaceSquare space={space} size="lg" />
            <ActivityBadges activity={activity} className="ring-popover" />
            <QuietLinkDot count={links} className="ring-popover" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate text-[13px] font-semibold text-foreground">{space.name}</span>
            <span className="truncate text-[11.5px] text-muted-foreground">{sub}</span>
          </span>
        </button>
      </SpaceMenu>
      <button
        type="button"
        tabIndex={-1}
        aria-pressed={pinned}
        data-forca-space-sheet-pin={space.id}
        title={
          pinned ? t('fleet.spaces.unpin', 'Unpin from dock') : t('fleet.spaces.pin', 'Pin to dock')
        }
        onClick={() => useSpaces.getState().toggleDocked(spaceIds, space.id)}
        className={cn(
          'absolute top-1.5 right-1.5 grid size-5 place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground',
          pinned ? 'opacity-70' : 'opacity-0 group-hover/card:opacity-70'
        )}
      >
        <Pin aria-hidden className={cn('size-3', pinned && 'fill-current')} />
      </button>
    </div>
  )
}

function SheetBody(): React.JSX.Element {
  const t = useTranslate()
  const spaces = useSpaceList()
  const rows = useSpaceRows()
  const status = useSpaceStatus(rows)
  const activity = useSpaceActivity(rows)
  const links = useQuietLinkCounts()
  const catalog = useSpaceCatalog()
  const sections = useSpaceSections(t('fleet.spaces.noGroup', 'Not in a group'))
  const pinnedIds = usePinnedSpaces()
  const shown = useShownSpace()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<SheetFilter>('all')
  const [selected, setSelected] = useState<string | null>(null)
  const [now] = useState(() => Date.now())
  const bodyRef = useRef<HTMLDivElement>(null)
  const pinned = useMemo(() => new Set(pinnedIds), [pinnedIds])
  const byId = useMemo(() => new Map(spaces.map((space) => [space.id, space])), [spaces])
  const spaceIds = useMemo(() => spaces.map((space) => space.id), [spaces])
  const counts = sheetFilterCounts(spaceIds, status, pinned)
  const { view, hasTree, treeView, tree } = useSheetTree(spaceIds)

  const keep = (id: string): boolean =>
    passesSheetFilter(filter, status.get(id), pinned.has(id)) &&
    matchesQuery(byId.get(id)?.name ?? '', query)
  const cardSections: CardSection[] = []
  if (filter === 'all' && !query.trim()) {
    const recent = recentAndBusy(spaceIds, status, RECENT_LIMIT).flatMap((id) => {
      const space = byId.get(id)
      return space ? [space] : []
    })
    if (recent.length > 0) {
      cardSections.push({
        key: 'recent',
        name: t('fleet.spaces.sheet.recent', 'Recent & busy'),
        spaces: recent,
        recent: true
      })
    }
  }
  const keptSpaces = (ids: readonly string[]): SpaceInfo[] =>
    ids.flatMap((id) => {
      const space = byId.get(id)
      return space && keep(id) ? [space] : []
    })
  if (treeView) {
    cardSections.push(...treeCardSections(tree, keptSpaces, (id) => byId.get(id)?.name ?? id, t))
  } else {
    cardSections.push(...groupCardSections(sections, keptSpaces))
  }
  const keys = cardSections.flatMap((section) =>
    section.spaces.map((space) => `${section.key}:${space.id}`)
  )
  const active = selected && keys.includes(selected) ? selected : null
  const firstKey = keys[0] ?? null

  useEffect(() => {
    if (active) {
      bodyRef.current
        ?.querySelector(`[data-card-key="${CSS.escape(active)}"]`)
        ?.scrollIntoView({ block: 'nearest' })
    }
  }, [active])

  const open = (id: string): void => {
    useSpaces.getState().setSheetOpen(false)
    openSpaceAtLinks(id)
  }

  const onKeyDown = (event: React.KeyboardEvent): void => {
    if (event.key === 'Enter') {
      const key = active ?? (query.trim() ? firstKey : null)
      const id = key?.slice(key.lastIndexOf(':') + 1)
      if (id) {
        event.preventDefault()
        open(id)
      }
      return
    }
    const sideways = event.key === 'ArrowLeft' || event.key === 'ArrowRight'
    if (!['ArrowUp', 'ArrowDown'].includes(event.key) && !sideways) {
      return
    }
    // Left and right move the caret while you type, until a card is picked.
    if (sideways && !active && query) {
      return
    }
    event.preventDefault()
    const cards = [...(bodyRef.current?.querySelectorAll<HTMLElement>('[data-card-key]') ?? [])]
    const current = cards.find((card) => card.dataset.cardKey === active)
    setSelected(nextCard(cards, current, event.key)?.dataset.cardKey ?? null)
  }

  const chipLabel: Record<SheetFilter, string> = {
    all: t('fleet.spaces.sheet.filterAll', 'All'),
    busy: t('fleet.spaces.sheet.filterBusy', 'Busy'),
    waiting: t('fleet.spaces.sheet.filterWaiting', 'Needs you'),
    pinned: t('fleet.spaces.sheet.filterPinned', 'Pinned')
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col" onKeyDown={onKeyDown}>
      <DialogTitle className="sr-only">{t('fleet.spaces.allSpaces', 'All spaces')}</DialogTitle>
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border/60 px-4 py-3">
        <label className="flex h-8 min-w-[220px] flex-1 items-center gap-2 rounded-lg border border-border/70 bg-foreground/[0.04] px-2.5 text-muted-foreground focus-within:border-ring">
          <Search aria-hidden className="size-3.5 shrink-0" />
          <input
            autoFocus
            data-forca-space-sheet-search
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setSelected(null)
            }}
            placeholder={t('fleet.spaces.sheet.search', 'Find a project…')}
            className="min-w-0 flex-1 bg-transparent text-[13px] text-foreground outline-none placeholder:text-muted-foreground"
          />
          <kbd className="rounded border border-border/70 px-1 text-[10px] leading-4">esc</kbd>
        </label>
        <div role="group" className="flex items-center gap-1.5">
          {SHEET_FILTERS.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              data-forca-space-sheet-filter={id}
              onClick={() => {
                setFilter(id)
                setSelected(null)
              }}
              className={cn(
                'flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[12px] whitespace-nowrap transition-colors',
                filter === id
                  ? 'border-ring bg-accent text-foreground'
                  : 'border-border/70 text-muted-foreground hover:text-foreground'
              )}
            >
              {chipLabel[id]}
              <span className="text-[11px] tabular-nums opacity-70">{counts[id]}</span>
            </button>
          ))}
        </div>
        {hasTree ? <SheetViewSwitch view={view} onPick={() => setSelected(null)} /> : null}
        <div data-forca-space-sheet-actions className="flex items-center gap-1.5">
          <FindIconsButton />
        </div>
      </div>
      <div
        ref={bodyRef}
        data-forca-space-sheet-body
        className="min-h-0 flex-1 overflow-y-auto px-4 pt-1 pb-4 scrollbar-sleek"
      >
        {cardSections.length === 0 ? (
          <OrcaNote pose="hello">{t('fleet.spaces.sheet.empty', 'No projects match')}</OrcaNote>
        ) : null}
        {cardSections.map((section) => (
          <section key={section.key} data-forca-space-sheet-section={section.key}>
            <h4 className="flex items-center gap-2 pt-3.5 pb-2 text-[10.5px] font-semibold tracking-wider text-muted-foreground/80 uppercase">
              {section.name}
              <span className="font-normal tabular-nums opacity-70">{section.spaces.length}</span>
            </h4>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-2">
              {section.spaces.map((space) => {
                const cardKey = `${section.key}:${space.id}`
                return (
                  <SpaceCard
                    key={cardKey}
                    cardKey={cardKey}
                    space={space}
                    status={status.get(space.id)}
                    activity={activity.get(space.id) ?? NO_ACTIVITY}
                    links={links.get(space.id) ?? 0}
                    workspaces={catalog.bySpace.get(space.id)?.length ?? 0}
                    pinned={pinned.has(space.id)}
                    current={space.id === shown}
                    selected={cardKey === active}
                    recent={section.recent}
                    spaceIds={spaceIds}
                    now={now}
                    onOpen={() => open(space.id)}
                    onHover={() => setSelected(cardKey)}
                  />
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

/** "All spaces": every project as a card, by project group, with search and filters. */
export function SpacesSheet(): React.JSX.Element | null {
  const on = useSpaces((state) => state.on)
  const open = useSpaces((state) => state.sheetOpen)
  // While a card is dragged to the dock, the sheet fades so the dock behind it shows.
  const dragging = useDockDrag((state) => state.drag?.from === 'sheet')
  if (!on) {
    return null
  }
  return (
    <>
      <SpaceMenuDialogs />
      <Dialog open={open} onOpenChange={(next) => useSpaces.getState().setSheetOpen(next)}>
        {open ? (
          <DialogContent
            size="flush"
            showCloseButton={false}
            aria-describedby={undefined}
            data-forca-space-sheet
            data-dragging={dragging ? 'true' : undefined}
            overlayClassName={cn('transition-opacity', dragging && 'opacity-0')}
            className={cn(
              'flex h-[min(640px,calc(100vh-4rem))] w-[min(1000px,calc(100vw-4rem))] max-w-none flex-col overflow-hidden transition-opacity sm:max-w-none',
              dragging && 'opacity-20'
            )}
          >
            <SpaceDragContext>
              <SheetBody />
            </SpaceDragContext>
          </DialogContent>
        ) : null}
      </Dialog>
    </>
  )
}
