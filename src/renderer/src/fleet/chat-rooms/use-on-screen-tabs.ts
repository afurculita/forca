import { useMemo } from 'react'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { onScreenTabIds } from './screen-state'
import { useScreens } from './screen-store'
import { useChatSideView } from './use-chat-room-view'
import { useRoomHiddenPanes } from './use-room-hidden-panes'
import { useScreenSplit } from './use-split-cards'

const EMPTY_LAYOUT: TabGroupLayoutNode = { type: 'leaf', groupId: '' }

/**
 * Forca fork: the tabs on screen now in a workspace (screen-state.ts, onScreenTabIds). The one
 * sidebar highlight reads this, the same on Tabs rows, chat rows and the rows under a chat.
 */
export function useOnScreenTabIds(worktreeId: string): ReadonlySet<string> {
  const side = useChatSideView(worktreeId)
  const screen = useScreens((s) => s.screens[worktreeId])
  const split = useScreenSplit(worktreeId, screen?.kind === 'split' ? screen.id : null)
  const layout = useAppStoreKey('layoutByWorktree', (all) => all[worktreeId])
  const hidden = useRoomHiddenPanes(worktreeId, side, layout ?? EMPTY_LAYOUT)
  const room = useMemo(
    () => (side?.room ? { left: side.left, right: side.right, chat: side.chat } : null),
    [side]
  )
  // Joined, so the answer compares by value and rows re-render only when it changes.
  const key = useAppStoreFields(
    [
      'activeWorktreeId',
      'groupsByWorktree',
      'unifiedTabsByWorktree',
      'layoutByWorktree',
      'activeGroupIdByWorktree'
    ],
    (state) => onScreenTabIds({ state, worktreeId, room, screen, split, hidden }).join('\n')
  )
  return useMemo(() => new Set(key ? key.split('\n') : []), [key])
}
