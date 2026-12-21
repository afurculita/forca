import { useMemo } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { useZoomedSplitLayout } from '../splits/use-zoomed-split'
import { layoutLeaves } from './chat-room-model'
import { useChatRoomShownLayout } from './use-chat-room-view'

const NO_LAYOUT: TabGroupLayoutNode = { type: 'leaf', groupId: '' }

/**
 * The panes a workspace draws now, as TabGroupSplitNodeTree draws them (the room on screen, its
 * parts, a zoomed split). An overlay placed on a pane that is not drawn has no anchor and falls to
 * the top left, over the header buttons, so overlays draw only over these.
 */
export function useDrawnPaneIds(worktreeId: string): ReadonlySet<string> {
  const given = useAppStoreKey('layoutByWorktree', (all) => all[worktreeId]) ?? NO_LAYOUT
  const focused = useAppStoreKey('activeGroupIdByWorktree', (all) => all[worktreeId])
  const shown = useZoomedSplitLayout(worktreeId, useChatRoomShownLayout(worktreeId, given), focused)
  return useMemo(() => new Set(layoutLeaves(shown.layout)), [shown.layout])
}
