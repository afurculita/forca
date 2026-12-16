import { useMemo } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { useRoomBottomPane } from './room-bottom-pane-store'
import { useRoomOwnPanes } from './room-own-panes-store'
import { livingChatKeys, roomHiddenPaneIds } from './room-right-panes'
import type { ChatSideView } from './chat-room-model'

/**
 * Forca fork (fleet/plans/shared-tabs.md, step 7): the right-side panes the chat on screen leaves
 * out of the drawn layout: other rooms' own splits, and its own bottom pane while ⌘J folds it.
 */
export function useRoomHiddenPanes(
  worktreeId: string,
  view: ChatSideView | null,
  layout: TabGroupLayoutNode
): ReadonlySet<string> {
  const chat = view?.chat
  const byRoom = useRoomOwnPanes((s) => s.byRoom)
  const bottom = useRoomBottomPane((s) => (chat ? s.byRoom[chat] : undefined))
  const living = useAppStoreKey('unifiedTabsByWorktree', (tabs) =>
    [...livingChatKeys(tabs[worktreeId] ?? [])].sort().join('\0')
  )
  const left = view?.left
  const right = view?.right
  const key =
    chat && left && right
      ? roomHiddenPaneIds({
          layout,
          view: { chat, left, right },
          byRoom,
          living: new Set(living.split('\0')),
          bottom
        }).join('\0')
      : ''
  return useMemo(() => new Set(key ? key.split('\0') : []), [key])
}
