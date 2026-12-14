import React, { useEffect, useRef, useState } from 'react'
import { LayoutGrid } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { useShortcutKeyComboDetails } from '@/lib/keyboard/useShortcutLabel'
import { useSpaces } from './spaces-store'
import { dockedSpaces } from './spaces-model'
import { countWaiting, hasWorking, useDock, type SpaceInfo, type SpaceRows } from './space-data'
import { switchToSpace } from './space-actions'
import { SpaceChatRow, SectionLabel } from './SpaceRows'
import { OrcaNote } from '../mascot/OrcaMascot'
import { SpaceSquare } from './SpaceIcon'
import { SpaceMenu } from './SpaceMenu'
import { useDockDrag, useDockPreview, useSpaceDraggable } from './SpaceDragContext'

export function WaitingBadge({
  count,
  inline = false
}: {
  count: number
  /** In a row or card rather than on a square's corner. */
  inline?: boolean
}): React.JSX.Element | null {
  return count > 0 ? (
    <span
      data-forca-space-waiting={count}
      className={cn(
        'grid h-3.5 min-w-3.5 place-items-center rounded-full bg-agent-question px-1 text-[9px] leading-none font-semibold text-black',
        inline ? 'relative' : 'absolute -top-1.5 -right-1.5 ring-2 ring-worktree-sidebar'
      )}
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
        <OrcaNote pose="hello">{t('fleet.spaces.noChatsHere', 'No chats in this space')}</OrcaNote>
      )}
    </div>
  )
}

let pointer: { x: number; y: number } | null = null
let following = false

/** Where the pointer last was, for the peek's check below. Installed once, kept for the window. */
function followPointer(): void {
  if (following) {
    return
  }
  following = true
  const note = (event: MouseEvent): void => {
    pointer = { x: event.clientX, y: event.clientY }
  }
  window.addEventListener('pointermove', note, { capture: true, passive: true })
  window.addEventListener('mousemove', note, { capture: true, passive: true })
}

/**
 * A peek opens only for a square under the pointer or with keyboard focus. After a drag the
 * squares move under a still pointer, and a hover timer could otherwise open a peek nobody asked for.
 */
function pointerOrKeyboardOn(element: HTMLElement | null): boolean {
  if (!element) {
    return false
  }
  if (element.matches(':focus-visible')) {
    return true
  }
  const box = element.getBoundingClientRect()
  return Boolean(
    pointer &&
    pointer.x >= box.left &&
    pointer.x <= box.right &&
    pointer.y >= box.top &&
    pointer.y <= box.bottom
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
  digitPrefix,
  placeholder
}: {
  space: SpaceInfo
  digitPrefix: string
  /** Where the dragged project would land: drawn faint, in its new slot. */
  placeholder: boolean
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
  const key = index >= 0 && index < 9 && digitPrefix ? `${digitPrefix}${index + 1}` : ''
  const draggable = useSpaceDraggable(space, 'dock')
  const dragging = useDockDrag((state) => state.drag !== null)
  const [peek, setPeek] = useState(false)
  const buttonRef = useRef<HTMLButtonElement | null>(null)
  useEffect(followPointer, [])
  // A drag closes the peek; it opens again only on a new hover.
  useEffect(() => {
    if (dragging) {
      setPeek(false)
    }
  }, [dragging])
  return (
    <HoverCard
      openDelay={450}
      closeDelay={80}
      open={peek && !dragging}
      onOpenChange={(next) =>
        setPeek(next && !useDockDrag.getState().drag && pointerOrKeyboardOn(buttonRef.current))
      }
    >
      <SpaceMenu space={space} spaceIds={spaceIds} className="shrink-0">
        <HoverCardTrigger asChild>
          <button
            ref={(node) => {
              draggable.ref(node)
              buttonRef.current = node
            }}
            {...draggable.listeners}
            type="button"
            data-forca-space-dock-square={space.id}
            data-placeholder={placeholder ? 'true' : undefined}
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
              'relative shrink-0 touch-none rounded-[7px] outline-none focus-visible:ring-2 focus-visible:ring-ring',
              on && 'ring-2 ring-foreground ring-offset-2 ring-offset-worktree-sidebar',
              placeholder &&
                'opacity-35 outline-1 outline-offset-2 outline-foreground/50 outline-dashed'
            )}
          >
            <SpaceSquare space={space} />
            <WaitingBadge count={waiting} />
            {working && !docked ? (
              <span className="absolute -bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-agent-working" />
            ) : null}
          </button>
        </HoverCardTrigger>
      </SpaceMenu>
      <HoverCardContent side="top" align="start" variant="row-details">
        <SpacePeek space={space} rows={rows} now={now} />
      </HoverCardContent>
    </HoverCard>
  )
}

/** The dock at the bottom of the sidebar: pinned spaces, then busy ones; "All" opens the sheet. */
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
  const t = useTranslate()
  const saved = useDock(rows)
  const preview = useDockPreview(saved)
  const savedDock = useSpaces((state) => state.docked)
  const spaceIds = spaces.map((space) => space.id)
  const dockedIds = dockedSpaces(savedDock, spaceIds)
  const digitPrefix = (
    useShortcutKeyComboDetails('workspace.selectByIndex')[0]?.keys.slice(0, -1) ?? []
  ).join('')
  return (
    <div
      data-forca-space-dock
      data-drop={preview.incoming ? 'true' : undefined}
      className={cn(
        'flex shrink-0 items-center gap-2 border-t border-sidebar-border px-2.5 pt-2.5 pb-2.5 transition-colors',
        preview.incoming && 'bg-accent/60'
      )}
    >
      <div className="flex min-w-0 items-center gap-2 overflow-x-auto py-2 ps-0.5 pe-2 scrollbar-none">
        {preview.order.map((id) => {
          const space = spaces.find((entry) => entry.id === id)
          return space ? (
            <DockSquare
              key={id}
              space={space}
              index={saved.indexOf(id)}
              placeholder={id === preview.dragged}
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
      <button
        type="button"
        data-forca-space-all-button
        onClick={() => useSpaces.getState().setSheetOpen(true)}
        className="ms-auto flex h-6 shrink-0 items-center gap-1 rounded-md px-1.5 text-[11.5px] whitespace-nowrap text-muted-foreground hover:bg-accent/60 hover:text-foreground"
      >
        <LayoutGrid aria-hidden className="size-3.5" />
        {t('fleet.spaces.allCount', 'All {{count}}', { count: spaces.length })}
      </button>
    </div>
  )
}
