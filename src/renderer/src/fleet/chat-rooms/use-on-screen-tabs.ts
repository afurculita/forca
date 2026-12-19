import { useMemo } from 'react'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { onScreenTabIds } from './screen-state'
import { useScreens } from './screen-store'
import { useChatSideView } from './use-chat-room-view'
import { useRoomHiddenPanes } from './use-room-hidden-panes'
import { useScreenSplit } from './use-split-cards'
import { workspaceOwners } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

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
  // The chat on the left, room or plain chat: the screen shows either alone (FOR-463).
  const room = useMemo(
    () => (side ? { left: side.left, right: side.right, chat: side.chat } : null),
    [side]
  )
  const links = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId).links)
  const shared = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId).shared)
  const owners = useMemo(() => ({ links, shared }), [links, shared])
  // Joined, so the answer compares by value and rows re-render only when it changes.
  const key = useAppStoreFields(
    [
      'activeWorktreeId',
      'groupsByWorktree',
      'unifiedTabsByWorktree',
      'layoutByWorktree',
      'activeGroupIdByWorktree'
    ],
    (state) => onScreenTabIds({ state, worktreeId, room, screen, split, hidden, owners }).join('\n')
  )
  return useMemo(() => new Set(key ? key.split('\n') : []), [key])
}
