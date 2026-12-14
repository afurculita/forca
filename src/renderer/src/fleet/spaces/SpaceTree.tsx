import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useTranslate } from '@/i18n/use-translate'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { useOptionalShortcutLabel } from '@/lib/keyboard/useShortcutLabel'
import { workspaceOrder, type SpaceWorkspace } from './space-workspaces'
import type { SpaceId } from './spaces-model'
import { useSpaces } from './spaces-store'
import {
  todayRows,
  usePinnedSpaces,
  useSpaceCatalog,
  useSpaceSections,
  type SpaceInfo,
  type SpaceRows
} from './space-data'
import { NO_GROUP, parentRow, stepRow, treeRows, type TreeRow } from './space-nav-model'
import { switchToSpace } from './space-actions'
import { lastEnteredDoneAt } from '@/components/dashboard/rows/agent-finished-timestamp'
import { activeChatFilter, filterChats } from './space-chat-filter'
import { NO_ACTIVITY, type SpaceActivity } from './space-activity'
import { SpaceChatRow } from './SpaceRows'
import { GroupRow, ProjectRow, WorkspaceRow } from './SpaceTreeRows'

const EMPTY: readonly SpaceWorkspace[] = []

/**
 * The spaces tree: project groups › projects › workspaces, with a filter box on top. The project on
 * screen is open, and today's chats sit under the workspace in use. Keys: ↑ ↓ move, → opens,
 * ← folds, Enter goes, typing narrows.
 */
export function SpaceTree({
  spaces,
  rows,
  activity,
  shownId,
  now,
  top
}: {
  spaces: readonly SpaceInfo[]
  rows: SpaceRows
  activity: ReadonlyMap<SpaceId, SpaceActivity>
  shownId: SpaceId | null
  now: number
  /** Shown above the tree while nothing is typed: favorites and Needs you. */
  top: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const shortcut = useOptionalShortcutLabel('fleet.goToSpace')
  const sections = useSpaceSections(t('fleet.spaces.noGroup', 'Not in a group'))
  const catalog = useSpaceCatalog()
  const folded = useSpaces((state) => state.foldedGroups)
  const finderFocus = useSpaces((state) => state.finderFocus)
  const finishedAfterMs = useSpaces((state) => state.finishedAfterMs)
  const filter = activeChatFilter(
    useSpaces((state) => state.chatFilter),
    shownId
  )
  const pinnedIds = usePinnedSpaces()
  const activeWorktreeId = useAppStore((state) => state.activeWorktreeId)
  const [query, setQuery] = useState('')
  const [openOverride, setOpenOverride] = useState<Record<string, boolean>>({})
  const [cursor, setCursor] = useState<string | null>(null)
  const [keyboard, setKeyboard] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const byId = useMemo(() => new Map(spaces.map((space) => [space.id, space])), [spaces])
  const spaceIds = useMemo(() => spaces.map((space) => space.id), [spaces])
  const workspaces = useMemo(() => {
    const map = new Map<SpaceId, SpaceWorkspace[]>()
    for (const [id, list] of catalog.bySpace) {
      map.set(id, workspaceOrder(list))
    }
    return map
  }, [catalog])
  // The status badge's filter opens the project on screen and keeps only its matching chats.
  const isOpen = (id: SpaceId): boolean =>
    (filter !== null && id === shownId) || (openOverride[id] ?? id === shownId)
  const shownChats = (shownId ? rows.get(shownId) : undefined) ?? []
  const today = todayRows(shownChats, now, finishedAfterMs)
  const filtered = filter
    ? filterChats(shownChats, filter, lastEnteredDoneAt, now, finishedAfterMs)
    : null
  const filteredWorkspaces = new Set(filtered?.map((chat) => chat.tab.worktreeId))
  const all = treeRows({ sections, workspaces, folded, isOpen, query })
  // With no project groups at all, the tree is a plain list without a "Not in a group" header.
  const lone = sections.length === 1 && sections[0]?.id === NO_GROUP
  const visible = (lone ? all.filter((row) => row.kind !== 'group') : all).filter(
    (row) =>
      !(
        filtered &&
        row.kind === 'workspace' &&
        row.space === shownId &&
        !filteredWorkspaces.has(row.id)
      )
  )
  const clearFilter = (): void => useSpaces.getState().setChatFilter(null)
  const shownCursor = cursor && visible.some((row) => row.key === cursor) ? cursor : null

  useEffect(() => {
    const store = useSpaces.getState()
    store.setFinderShown(true)
    return () => store.setFinderShown(false)
  }, [])
  useEffect(() => {
    if (finderFocus > 0) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [finderFocus])
  useEffect(() => {
    if (keyboard && shownCursor) {
      listRef.current
        ?.querySelector(`[data-forca-space-tree-key="${CSS.escape(shownCursor)}"]`)
        ?.scrollIntoView({ block: 'nearest' })
    }
  }, [keyboard, shownCursor])

  const setOpen = (id: SpaceId, open: boolean): void =>
    setOpenOverride((previous) => ({ ...previous, [id]: open }))

  const go = (row: TreeRow): void => {
    if (row.kind === 'group') {
      useSpaces.getState().toggleFolded(row.id)
      return
    }
    setQuery('')
    inputRef.current?.blur()
    if (row.kind === 'project') {
      switchToSpace(row.id)
    } else {
      activateAndRevealWorkspace(row.id)
    }
  }

  const onKeyDown = (event: React.KeyboardEvent): void => {
    const row = visible.find((entry) => entry.key === shownCursor)
    const move = (key: string | null): void => {
      event.preventDefault()
      setKeyboard(true)
      setCursor(key)
    }
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        move(stepRow(visible, shownCursor, event.key === 'ArrowDown' ? 1 : -1))
        return
      case 'ArrowRight':
        if (!row) {
          return
        }
        if (row.kind === 'group' && folded.includes(row.id) && !query) {
          event.preventDefault()
          useSpaces.getState().toggleFolded(row.id)
        } else if (row.kind === 'project' && !row.open) {
          event.preventDefault()
          setOpen(row.id, true)
        } else if (row.kind !== 'workspace') {
          move(stepRow(visible, row.key, 1))
        }
        return
      case 'ArrowLeft':
        if (!row) {
          return
        }
        if (row.kind === 'group' && !folded.includes(row.id) && !query) {
          event.preventDefault()
          useSpaces.getState().toggleFolded(row.id)
        } else if (row.kind === 'project' && row.open && !query) {
          event.preventDefault()
          setOpen(row.id, false)
        } else {
          const parent = parentRow(visible, row.key)
          if (parent) {
            move(parent)
          }
        }
        return
      case 'Enter': {
        const target = row ?? visible.find((entry) => entry.kind !== 'group')
        if (target) {
          event.preventDefault()
          go(target)
        }
        return
      }
      case 'Escape':
        if (filter && !query) {
          event.preventDefault()
          clearFilter()
          return
        }
        if (query || document.activeElement === inputRef.current) {
          event.preventDefault()
          setQuery('')
          setCursor(null)
          inputRef.current?.blur()
        }
        break
      default:
    }
  }

  const sectionOf = new Map(sections.map((section) => [section.id, section]))

  return (
    <div
      className="flex min-h-0 flex-1 flex-col"
      onKeyDown={onKeyDown}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setKeyboard(false)
        }
      }}
    >
      <label className="relative mx-2 mt-2 mb-1 flex h-[30px] shrink-0 items-center gap-2 rounded-lg border border-border/70 bg-foreground/[0.04] px-2.5 text-muted-foreground focus-within:border-ring">
        <Search aria-hidden className="size-3.5 shrink-0" />
        <input
          ref={inputRef}
          data-forca-space-finder
          value={query}
          onChange={(event) => {
            const next = event.target.value
            setQuery(next)
            setKeyboard(true)
            const first = treeRows({ sections, workspaces, folded, isOpen, query: next }).find(
              (entry) => entry.kind !== 'group'
            )
            setCursor(next.trim() ? (first?.key ?? null) : null)
          }}
          onFocus={() => {
            // The arrows start from the top, not from a row clicked earlier.
            setKeyboard(true)
            setCursor(null)
          }}
          placeholder={t('fleet.spaces.finder', 'Go to project or workspace…')}
          className="min-w-0 flex-1 bg-transparent text-[12.5px] text-foreground outline-none placeholder:text-muted-foreground"
        />
        {shortcut ? (
          <kbd className="shrink-0 rounded border border-border/70 px-1 font-sans text-[10px] leading-4">
            {shortcut}
          </kbd>
        ) : null}
      </label>
      <div
        ref={listRef}
        tabIndex={-1}
        data-forca-space-tree
        className="relative min-h-0 flex-1 overflow-y-auto px-1.5 pb-2 outline-none scrollbar-sleek"
      >
        {query ? null : top}
        {visible.length === 0 ? (
          <div className="px-3 py-4 text-center text-xs text-muted-foreground">
            {t('fleet.spaces.finderEmpty', 'No project or workspace matches')}
          </div>
        ) : null}
        {visible.map((row) => {
          const isCursor = keyboard && row.key === shownCursor
          const wrap = (child: React.ReactNode, extra?: React.ReactNode): React.JSX.Element => (
            <div
              key={row.key}
              data-forca-space-tree-key={row.key}
              data-cursor={isCursor ? 'true' : undefined}
              className="min-w-0"
              onMouseDown={() => setCursor(row.key)}
            >
              {child}
              {extra}
            </div>
          )
          if (row.kind === 'group') {
            const section = sectionOf.get(row.id)
            return wrap(
              <div data-forca-space-tree-group={row.id}>
                <GroupRow
                  name={section?.name ?? ''}
                  count={section?.projects.length ?? 0}
                  folded={!query && folded.includes(row.id)}
                  cursor={isCursor}
                  onToggle={() => useSpaces.getState().toggleFolded(row.id)}
                />
              </div>
            )
          }
          if (row.kind === 'project') {
            const space = byId.get(row.id)
            if (!space) {
              return null
            }
            const current = row.id === shownId
            const empty =
              current && filtered?.length === 0 ? (
                <div
                  data-forca-space-filter-empty
                  className="flex items-center gap-1.5 py-1 ps-[34px] pe-2 text-[11.5px] text-muted-foreground"
                >
                  <span className="min-w-0 truncate">
                    {filter === 'working'
                      ? t('fleet.spaces.filter.noneWorking', 'No chats working right now.')
                      : t('fleet.spaces.filter.noneDone', 'No finished chats today.')}
                  </span>
                  <button
                    type="button"
                    onClick={clearFilter}
                    className="shrink-0 text-foreground underline-offset-2 hover:underline"
                  >
                    {t('fleet.spaces.filter.clearShort', 'Clear')}
                  </button>
                </div>
              ) : null
            return wrap(
              <div data-forca-space-tree-project={row.id}>
                <ProjectRow
                  space={space}
                  chats={rows.get(row.id) ?? []}
                  activity={activity.get(row.id) ?? NO_ACTIVITY}
                  today={current ? today : []}
                  current={current}
                  open={row.open}
                  pinned={pinnedIds.includes(row.id)}
                  cursor={isCursor}
                  spaceIds={spaceIds}
                  onClick={() => {
                    setCursor(row.key)
                    if (current) {
                      setOpen(row.id, !row.open)
                    } else {
                      setQuery('')
                      switchToSpace(row.id)
                    }
                  }}
                />
              </div>,
              empty
            )
          }
          const worktree = (workspaces.get(row.space) ?? EMPTY).find((ws) => ws.id === row.id)
          if (!worktree) {
            return null
          }
          const active = row.id === activeWorktreeId
          const chats = rows.get(row.space) ?? []
          const mine = filtered
            ? row.space === shownId
              ? filtered.filter((chat) => chat.tab.worktreeId === row.id)
              : []
            : active && !query
              ? today.filter((chat) => chat.tab.worktreeId === row.id)
              : []
          return wrap(
            <WorkspaceRow worktree={worktree} chats={chats} active={active} cursor={isCursor} />,
            mine.length > 0 ? (
              <div
                data-forca-space-today
                data-forca-space-filtered={filter ?? undefined}
                className="ms-[26px] border-s border-border/50 ps-1"
              >
                {mine.map((chat) => (
                  <SpaceChatRow key={chat.paneKey} row={chat} now={now} />
                ))}
              </div>
            ) : null
          )
        })}
      </div>
    </div>
  )
}
