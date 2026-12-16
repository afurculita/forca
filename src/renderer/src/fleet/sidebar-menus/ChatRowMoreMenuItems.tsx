import React from 'react'
import { Braces, Columns2, FileDown, FileText, Pencil, Pin, PinOff, X } from 'lucide-react'
import { ChatArchiveMenuItem } from './ChatArchiveMenuItem'
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { dispatchWorkspaceTabCommand } from '@/lib/workspace/tabs/workspace-tab-commands'
import {
  canMoveTabToNewPaneColumn,
  moveTabToNewPaneColumn
} from '@/components/tab-bar/pane-actions/tab-move-to-pane-column'
import { TabWindowMenuItems } from '@/components/tab-bar/pane-actions/TabWindowMenuItems'
import { useTabWindowMenuModel } from '@/components/tab-bar/pane-actions/tab-window-menu-model'
import type { AgentRowMenuTab } from '@/components/sidebar/workspace-actions/context-menu/agent-row-menu-target'
import { canExportChat, runChatExport } from '../chat-export/run-chat-export'
import { useChatRename } from './chat-rename-store'

/**
 * Forca fork: the extra actions on a chat row's right-click menu in the sidebar, the same ones
 * its tab has in the tab bar: open beside, move to a window, rename, pin, export and close, plus
 * archive, which takes the chat out of the Chats list.
 */
export function ChatRowMoreMenuItems({
  tab,
  worktreeId,
  open,
  archiveKey
}: {
  tab: AgentRowMenuTab
  worktreeId: string
  open: () => void
  /** The chat row's pane key; set, the menu offers Archive. */
  archiveKey?: string
}): React.JSX.Element | null {
  const unifiedTabId = tab.reference.unifiedTabId
  const unified = useAppStoreKey(
    'unifiedTabsByWorktree',
    (tabs) => tabs[worktreeId]?.find((entry) => entry.id === unifiedTabId) ?? null
  )
  const windowModel = useTabWindowMenuModel({
    worktreeId,
    tabId: unifiedTabId,
    groupId: unified?.groupId ?? '',
    scope: 'tab'
  })
  if (!unified) {
    return null
  }
  const groupId = unified.groupId
  // The store renames a terminal tab by its terminal id and a structured chat by its tab id.
  const renameId =
    tab.reference.kind === 'terminal'
      ? (tab.reference.terminalTabId ?? unified.entityId)
      : unified.id
  const nativeChat = tab.localChat?.nativeChat
  const canSplit = canMoveTabToNewPaneColumn(unifiedTabId, groupId)
  return (
    <>
      <DropdownMenuSeparator />
      {canSplit ? (
        <DropdownMenuItem
          onSelect={() => {
            moveTabToNewPaneColumn({
              worktreeId,
              unifiedTabId,
              groupId,
              direction: 'right'
            })
            open()
          }}
        >
          <Columns2 className="size-3.5" />
          Open to the Side
        </DropdownMenuItem>
      ) : null}
      {windowModel ? <TabWindowMenuItems model={windowModel} menuKind="dropdown" /> : null}
      <DropdownMenuItem
        onSelect={() =>
          useChatRename.getState().open({
            tabId: renameId,
            title: unified.customLabel ?? unified.label
          })
        }
      >
        <Pencil className="size-3.5" />
        Rename…
      </DropdownMenuItem>
      <DropdownMenuItem
        onSelect={() => {
          const store = useAppStore.getState()
          if (unified.isPinned) {
            store.unpinTab(unifiedTabId)
          } else {
            store.pinTab(unifiedTabId)
          }
        }}
      >
        {unified.isPinned ? <PinOff className="size-3.5" /> : <Pin className="size-3.5" />}
        {unified.isPinned ? 'Unpin Tab' : 'Pin Tab'}
      </DropdownMenuItem>
      {nativeChat && canExportChat() ? (
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <FileDown className="size-3.5" />
            Export chat…
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="min-w-[10rem]">
            <DropdownMenuItem
              onSelect={() =>
                void runChatExport({ worktreeId, unifiedTabId, ...nativeChat }, 'markdown')
              }
            >
              <FileText className="size-3.5" />
              Markdown (.md)
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() =>
                void runChatExport({ worktreeId, unifiedTabId, ...nativeChat }, 'json')
              }
            >
              <Braces className="size-3.5" />
              JSON (.json)
            </DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      ) : null}
      <DropdownMenuSeparator />
      {archiveKey ? <ChatArchiveMenuItem paneKey={archiveKey} /> : null}
      <DropdownMenuItem
        disabled={unified.isPinned}
        onSelect={() =>
          dispatchWorkspaceTabCommand({
            type: 'close',
            target: { kind: 'tab', worktreeId, tabId: unifiedTabId }
          })
        }
      >
        <X className="size-3.5" />
        Close Chat
      </DropdownMenuItem>
    </>
  )
}
