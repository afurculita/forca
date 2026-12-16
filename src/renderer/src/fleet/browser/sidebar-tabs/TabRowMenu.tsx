import React from 'react'
import { createPortal } from 'react-dom'
import { Ellipsis } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/class-names'
import { TabRowMenuItems } from './TabRowMenuItems'

export const TAB_ROW_BUTTON =
  'grid size-5 shrink-0 place-items-center rounded text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-accent hover:text-foreground focus-visible:opacity-100'

/** Where a row's menu opens: the mouse for a right-click, below "…" for a click on it. */
export type TabRowMenuAt = { x: number; y: number }

/** The point under the mouse, for a row's onContextMenu. */
export function menuAtPointer(event: React.MouseEvent): TabRowMenuAt {
  event.preventDefault()
  return { x: event.clientX, y: event.clientY }
}

/**
 * The "…" menu of a sidebar tab row (a chat's tree, Tabs). `at` is controlled, so right-clicking
 * the row opens the same menu right where the mouse is.
 */
export function TabRowMenu({
  worktreeId,
  tabId,
  inChat,
  at,
  onAtChange
}: {
  worktreeId: string
  tabId: string
  /** The tab belongs to a chat, so "Move out of the chat" shows. */
  inChat: boolean
  /** Open at this point; null when closed. */
  at: TabRowMenuAt | null
  onAtChange: (at: TabRowMenuAt | null) => void
}): React.JSX.Element {
  return (
    <>
      <button
        type="button"
        aria-label="Tab actions"
        onClick={(event) => {
          event.stopPropagation()
          const box = event.currentTarget.getBoundingClientRect()
          onAtChange(at ? null : { x: box.left, y: box.bottom })
        }}
        className={cn(TAB_ROW_BUTTON, at && 'opacity-100')}
      >
        <Ellipsis className="size-3.5" />
      </button>
      {at ? (
        <DropdownMenu modal={false} open onOpenChange={(open) => !open && onAtChange(null)}>
          {createPortal(
            <DropdownMenuTrigger asChild>
              <span
                aria-hidden
                className="pointer-events-none fixed size-0"
                style={{ left: at.x, top: at.y }}
              />
            </DropdownMenuTrigger>,
            document.body
          )}
          <DropdownMenuContent
            align="start"
            sideOffset={2}
            className="scrollbar-sleek max-h-[70vh] min-w-56 overflow-y-auto"
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
            onContextMenu={(event) => event.stopPropagation()}
          >
            <TabRowMenuItems
              worktreeId={worktreeId}
              tabId={tabId}
              inChat={inChat}
              onDone={() => onAtChange(null)}
            />
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </>
  )
}
