import React, { useState } from 'react'
import { LayoutGrid, Pin } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger
} from '@/components/ui/context-menu'
import { useShortcutKeyComboDetails } from '@/lib/keyboard/useShortcutLabel'
import { useSpaces } from './spaces-store'
import { dockedSpaces } from './spaces-model'
import { countWaiting, hasWorking, useDock, type SpaceInfo, type SpaceRows } from './space-data'
import { switchToSpace } from './space-actions'
import { SpaceChatRow, SectionLabel } from './SpaceRows'
import { readableTextOn } from './space-colors'

const SQUARE_SIZE = {
  xs: 'size-4 rounded text-[8.5px]',
  sm: 'size-5 rounded-[5px] text-[10px]',
  md: 'size-6 rounded-[7px] text-[10.5px]',
  lg: 'size-9 rounded-lg text-sm'
} as const

/** A space's coloured square with its first letter. */
export function SpaceSquare({
  space,
  size = 'md',
  className
}: {
  space: SpaceInfo
  size?: keyof typeof SQUARE_SIZE
  className?: string
}): React.JSX.Element {
  return (
    <span
      aria-hidden
      data-forca-space-square=""
      className={cn(
        'grid shrink-0 place-items-center font-bold uppercase',
        SQUARE_SIZE[size],
        className
      )}
      style={{ background: space.color, color: readableTextOn(space.color) }}
    >
      {space.name.trim().charAt(0) || '·'}
    </span>
  )
}

function WaitingBadge({ count }: { count: number }): React.JSX.Element | null {
  return count > 0 ? (
    <span
      data-forca-space-waiting={count}
      className="absolute -top-1.5 -right-1.5 grid h-3.5 min-w-3.5 place-items-center rounded-full bg-agent-question px-1 text-[9px] leading-none font-semibold text-black ring-2 ring-worktree-sidebar"
    >
      {count}
    </span>
  ) : null
}

/** Hovering a square shows that space's chats without switching to it. */
function SpacePeek({
  space,
  rows,
  now
}: {
  space: SpaceInfo
  rows: SpaceRows
  now: number
}): React.JSX.Element {
  const t = useTranslate()
  const chats = rows.get(space.id) ?? []
  return (
    <div data-forca-space-peek={space.id} className="min-w-0">
      <div className="flex items-center gap-2 px-2 pt-1">
        <SpaceSquare space={space} size="sm" />
        <span className="min-w-0 truncate text-[13px] font-semibold">{space.name}</span>
      </div>
      {chats.length > 0 ? (
        <>
          <SectionLabel>{t('fleet.spaces.chats', 'Chats')}</SectionLabel>
          {chats.slice(0, 6).map((row) => (
            <SpaceChatRow key={row.paneKey} row={row} now={now} />
          ))}
        </>
      ) : (
        <div className="px-2 py-2 text-xs text-muted-foreground">
          {t('fleet.spaces.noChatsHere', 'No chats in this space')}
        </div>
      )}
    </div>
  )
}

function DockSquare({
  space,
  index,
  on,
  docked,
  rows,
  now,
  spaceIds,
  digitPrefix
}: {
  space: SpaceInfo
  digitPrefix: string
  index: number
  on: boolean
  docked: boolean
  rows: SpaceRows
  now: number
  spaceIds: readonly string[]
}): React.JSX.Element {
  const t = useTranslate()
  const waiting = countWaiting(rows.get(space.id))
  const working = hasWorking(rows.get(space.id))
  const key = index < 9 && digitPrefix ? `${digitPrefix}${index + 1}` : ''
  return (
    <HoverCard openDelay={450} closeDelay={80}>
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <HoverCardTrigger asChild>
            <button
              type="button"
              data-forca-space-dock-square={space.id}
              aria-label={
                waiting > 0
                  ? t('fleet.spaces.dock.waitingLabel', '{{name}}, {{count}} chats need you', {
                      name: space.name,
                      count: waiting,
                      defaultValue_one: '{{name}}, {{count}} chat needs you'
                    })
                  : space.name
              }
              aria-current={on ? 'true' : undefined}
              title={key ? `${space.name}  ${key}` : space.name}
              onClick={() => switchToSpace(space.id)}
              className={cn(
                // Every square keeps its full colour; the ring alone marks the current space.
                'relative shrink-0 rounded-[7px] outline-none focus-visible:ring-2 focus-visible:ring-ring',
                on && 'ring-2 ring-foreground ring-offset-2 ring-offset-worktree-sidebar'
              )}
            >
              <SpaceSquare space={space} />
              <WaitingBadge count={waiting} />
              {working && !docked ? (
                <span className="absolute -bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-agent-working" />
              ) : null}
            </button>
          </HoverCardTrigger>
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem onSelect={() => useSpaces.getState().toggleDocked(spaceIds, space.id)}>
            <Pin />
            {docked
              ? t('fleet.spaces.removeFromDock', 'Remove from dock')
              : t('fleet.spaces.keepInDock', 'Keep in dock')}
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <HoverCardContent side="top" align="start" variant="row-details">
        <SpacePeek space={space} rows={rows} now={now} />
      </HoverCardContent>
    </HoverCard>
  )
}

/** "All": a grid of every space, with the count of chats waiting for you. */
function AllSpaces({
  spaces,
  rows,
  shown,
  dockedIds
}: {
  spaces: readonly SpaceInfo[]
  rows: SpaceRows
  shown: string | null
  dockedIds: readonly string[]
}): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-forca-space-all-button
          className="ms-auto flex h-6 shrink-0 items-center gap-1 rounded-md px-1.5 text-[11.5px] text-muted-foreground hover:bg-accent/60 hover:text-foreground"
        >
          <LayoutGrid aria-hidden className="size-3.5" />
          {t('fleet.spaces.all', 'All')}
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="end"
        collisionPadding={8}
        className="w-72"
        data-forca-space-all
      >
        <div className="px-1 pb-2 text-xs font-semibold">
          {t('fleet.spaces.allSpaces', 'All spaces')}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {spaces.map((space) => {
            const waiting = countWaiting(rows.get(space.id))
            const docked = dockedIds.includes(space.id)
            return (
              <div key={space.id} className="group relative">
                <button
                  type="button"
                  data-forca-space-card={space.id}
                  onClick={() => {
                    setOpen(false)
                    switchToSpace(space.id)
                  }}
                  className={cn(
                    'flex w-full min-w-0 flex-col items-center gap-1.5 rounded-lg border border-transparent px-1 pt-2.5 pb-2 hover:bg-accent/60',
                    space.id === shown && 'border-border bg-accent/50'
                  )}
                >
                  <span className="relative">
                    <SpaceSquare space={space} size="lg" />
                    <WaitingBadge count={waiting} />
                  </span>
                  <span className="w-full truncate text-center text-[11.5px]">{space.name}</span>
                </button>
                <button
                  type="button"
                  aria-pressed={docked}
                  title={
                    docked
                      ? t('fleet.spaces.removeFromDock', 'Remove from dock')
                      : t('fleet.spaces.keepInDock', 'Keep in dock')
                  }
                  onClick={() =>
                    useSpaces.getState().toggleDocked(
                      spaces.map((entry) => entry.id),
                      space.id
                    )
                  }
                  className={cn(
                    'absolute top-1 left-1 grid size-5 place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground',
                    docked ? 'opacity-80' : 'opacity-0 group-hover:opacity-80'
                  )}
                >
                  <Pin aria-hidden className={cn('size-3', docked && 'fill-current')} />
                </button>
              </div>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}

/** The dock at the bottom of the sidebar: docked spaces, then spaces with a running agent. */
export function SpaceDock({
  spaces,
  rows,
  shown,
  now
}: {
  spaces: readonly SpaceInfo[]
  rows: SpaceRows
  shown: string | null
  now: number
}): React.JSX.Element {
  const order = useDock(rows)
  const savedDock = useSpaces((state) => state.docked)
  const spaceIds = spaces.map((space) => space.id)
  const dockedIds = dockedSpaces(savedDock, spaceIds)
  const digitPrefix = (
    useShortcutKeyComboDetails('workspace.selectByIndex')[0]?.keys.slice(0, -1) ?? []
  ).join('')
  return (
    <div
      data-forca-space-dock
      className="flex shrink-0 items-center gap-2 border-t border-sidebar-border px-2.5 pt-2.5 pb-2.5"
    >
      <div className="flex min-w-0 items-center gap-2 overflow-x-auto py-2 ps-0.5 pe-2 scrollbar-none">
        {order.map((id, index) => {
          const space = spaces.find((entry) => entry.id === id)
          return space ? (
            <DockSquare
              key={id}
              space={space}
              index={index}
              on={id === shown}
              docked={dockedIds.includes(id)}
              rows={rows}
              now={now}
              spaceIds={spaceIds}
              digitPrefix={digitPrefix}
            />
          ) : null
        })}
      </div>
      <AllSpaces spaces={spaces} rows={rows} shown={shown} dockedIds={dockedIds} />
    </div>
  )
}
