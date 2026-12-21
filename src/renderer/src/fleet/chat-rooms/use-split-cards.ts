import { useMemo } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { findRoomSplit } from './chat-room-model'
import { cardSplitLayout, realSplitPath, type SplitCard } from './drawn-split-paths'
import { placeSplitParts, splitTabIds, type OutsideSplit } from './outside-split-model'
import { screenPanesFrom } from './screen-state'
import { useSplits } from './split-store'
import type { ChatKey } from './tab-owner-model'

// Forca fork (fleet/plans/simple-screens.md, build step 6): what an outside split on screen draws.
// useChatRoomShownLayout (use-chat-room-view.ts) draws these cards in place of the layout.

/** The split the screen shows, or null. */
export function useScreenSplit(worktreeId: string, id: string | null): OutsideSplit | null {
  return useSplits((s) =>
    id ? (s.byWorktree[worktreeId]?.find((entry) => entry.id === id) ?? null) : null
  )
}

/** Each own thing of the split, with the pane it sits in now. */
export function useSplitTabPanes(
  worktreeId: string,
  split: OutsideSplit | null
): ReadonlyMap<string, string> {
  const key = useAppStoreKey('unifiedTabsByWorktree', (all) =>
    split
      ? splitTabIds(split)
          .map((id) => `${id}\t${all[worktreeId]?.find((tab) => tab.id === id)?.groupId ?? ''}`)
          .join('\n')
      : ''
  )
  return useMemo(
    () =>
      new Map(
        key
          .split('\n')
          .map((line) => line.split('\t'))
          .filter(([id, groupId]) => id && groupId)
          .map(([id, groupId]) => [id, groupId])
      ),
    [key]
  )
}

/**
 * The split's cards as drawn: the room's split (its own parts inside), and each own thing's pane.
 * `roomSide`: the room shows only its chat (its tabs hidden) or only its tabs (its chat floats). Null when nothing can be drawn.
 */
export function splitCardsFor(input: {
  layout: TabGroupLayoutNode
  givenLayout: TabGroupLayoutNode
  room: { left: string; right: string; chat: ChatKey } | null
  split: OutsideSplit
  groupOfTab: (tabId: string) => string | undefined
  roomSide: 'chat' | 'view' | null
}): { layout: TabGroupLayoutNode; path: string } | null {
  const { layout, room, split, groupOfTab, roomSide } = input
  const panes = screenPanesFrom(input.givenLayout, room)
  const placed = placeSplitParts({
    split,
    roomChat: panes.roomChat,
    roomPanes: panes.roomPanes,
    groupOfTab
  })
  const cards = placed.flatMap((part): SplitCard[] => {
    if (part.kind === 'tab') {
      return [{ node: { type: 'leaf', groupId: part.groupId }, path: '' }]
    }
    const found = room ? findRoomSplit(layout, room) : null
    if (!found || found.node.type !== 'split') {
      return []
    }
    const path = realSplitPath(found.node) ?? found.path
    const child = (side: 'first' | 'second'): SplitCard => ({
      node: found.node.type === 'split' ? found.node[side] : found.node,
      path: path.length > 0 ? `${path}.${side}` : side
    })
    if (roomSide === 'chat') {
      return [child('first')]
    }
    return [roomSide === 'view' ? child('second') : { node: found.node, path }]
  })
  if (cards.length === 0) {
    return null
  }
  if (cards.length === 1) {
    return { layout: cards[0].node, path: cards[0].path }
  }
  const drawn = cardSplitLayout(cards, split.direction)
  return drawn ? { layout: drawn, path: '' } : null
}
