import { useMemo } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import type { ChatSideView } from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { roomHiddenPaneIds } from './room-right-panes'
import { workspaceOwners } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

/**
 * Forca fork (fleet/plans/rooms-simplify.md, step 7): the right-side parts the chat on screen
 * leaves out of the drawn layout: parts with no tab it shows, and its lower parts while ⌘J hides
 * them. They stay in main's layout, their pages and terminals running.
 */
export function useRoomHiddenPanes(
  worktreeId: string,
  view: Pick<ChatSideView, 'chat' | 'left' | 'right'> | null,
  layout: TabGroupLayoutNode | undefined
): ReadonlySet<string> {
  const chat = view?.chat
  const left = view?.left
  const right = view?.right
  const owners = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId))
  const lowerHidden = useChatRooms((s) => (chat ? s.rooms[chat]?.lowerHidden === true : false))
  // Joined, so the answer compares by value and callers re-render only when it changes.
  const key = useAppStoreKey('unifiedTabsByWorktree', (all) =>
    chat && left && right
      ? roomHiddenPaneIds({
          layout,
          view: { chat, left, right },
          tabs: all[worktreeId] ?? [],
          owners,
          lowerHidden
        }).join('\0')
      : ''
  )
  return useMemo(() => new Set(key ? key.split('\0') : []), [key])
}
