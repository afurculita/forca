import React from 'react'
import { Copy, Ellipsis, Globe, LogOut, X } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/class-names'
import { useAppStore } from '@/store/index'
import { useChatTabOwners } from '../../chat-rooms/tab-owner-store'
import { closeChipTab } from '../../chat-rooms/chat-chips-actions'
import { KeepLoadedMenuItem } from '../keep-loaded/KeepLoadedMenuItem'

/** The page's address, read when a menu item is picked. */
function pageUrl(worktreeId: string, pageId: string): string | null {
  return (
    useAppStore.getState().browserTabsByWorktree[worktreeId]?.find((page) => page.id === pageId)
      ?.url ?? null
  )
}

export const TAB_ROW_BUTTON =
  'grid size-5 shrink-0 place-items-center rounded text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-accent hover:text-foreground focus-visible:opacity-100'

/**
 * The "…" menu of a sidebar tab row (a chat's tree, Tabs, Left open): copy a page's link or open it
 * in the default browser, take the tab out of its chat, keep a page loaded, close it. `open` is controlled so right-clicking the row
 * can open it too.
 */
export function TabRowMenu({
  worktreeId,
  tabId,
  pageId,
  inChat,
  open,
  onOpenChange
}: {
  worktreeId: string
  tabId: string
  /** The page's id, for browser tabs. */
  pageId: string | null
  /** The tab belongs to a chat, so "Move out of the chat" shows. */
  inChat: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
}): React.JSX.Element {
  return (
    <DropdownMenu modal={false} open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Tab actions"
          onClick={(event) => event.stopPropagation()}
          className={cn(TAB_ROW_BUTTON, open && 'opacity-100')}
        >
          <Ellipsis className="size-3.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-52">
        {pageId ? (
          <>
            <DropdownMenuItem
              onSelect={() => {
                const url = pageUrl(worktreeId, pageId)
                if (url) {
                  window.api.ui.writeClipboardText(url)
                }
              }}
            >
              <Copy className="size-3.5 shrink-0" />
              Copy Link
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => {
                const url = pageUrl(worktreeId, pageId)
                if (url) {
                  void window.api.shell.openUrl(url)
                }
              }}
            >
              <Globe className="size-3.5 shrink-0" />
              Open in Default Browser
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        ) : null}
        {inChat ? (
          <DropdownMenuItem
            data-forca-tab-move-out
            onSelect={() => useChatTabOwners.getState().release(worktreeId, tabId)}
          >
            <LogOut className="size-3.5 shrink-0" />
            Move out of the chat
          </DropdownMenuItem>
        ) : null}
        {pageId ? <KeepLoadedMenuItem browserTabId={pageId} menuKind="dropdown" /> : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => closeChipTab(worktreeId, tabId)}>
          <X className="size-3.5 shrink-0" />
          Close Tab
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
