// Forca fork: inside a child workspace, the pane head shows "↖ <parent>" and the child's finishing
// button ("Merge · 3", "Create PR · 3", "Done") (fleet/plans/child-workspaces.md, step 4). It is
// always shown, in the workspace's first pane only, so a split does not repeat it. A chat's own
// header draws it; the sidebar-only pane head draws it for any other view (terminal, page, file).
import React, { useCallback, useEffect, useMemo } from 'react'
import { CornerLeftUp } from 'lucide-react'
import { create } from 'zustand'
import type { AppState } from '@/store/types'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { findKnownWorktreeById } from '@/store/slices/worktrees/listing/detected-worktree-meta'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { useTranslate } from '@/i18n/use-translate'
import { BRANCH_SOURCE_KEYS } from '../chat-worktrees/chat-worktree-launch'
import { ChildFinishButton } from './ChildFinish'
import { useChatRoomView } from '../chat-rooms/use-chat-room-view'
import { useLineage } from './SpaceLineageSection'
import { useSpaceRows } from './space-data'
import { useChildStatuses } from './use-child-statuses'

/**
 * This one child's status, read here rather than from the sidebar list: the child often lives in
 * another space, so the parent's list is not on screen to read it.
 */
function useOwnStatus(worktreeId: string, hasParent: boolean) {
  const lineage = useLineage()
  const rows = useSpaceRows()
  const ids = useMemo(() => (hasParent ? [worktreeId] : []), [worktreeId, hasParent])
  const chatsOf = useCallback(
    (id: string) => [...rows.values()].flat().filter((row) => row.tab.worktreeId === id),
    [rows]
  )
  return useChildStatuses(ids, lineage, chatsOf, false).get(worktreeId)
}

/** Panes whose chat header shows the button, so their pane head leaves it out. */
const useChatHeadPanes = create<{ count: Record<string, number> }>(() => ({ count: {} }))

function countChatHead(key: string, step: 1 | -1): void {
  useChatHeadPanes.setState((state) => ({
    count: { ...state.count, [key]: (state.count[key] ?? 0) + step }
  }))
}

export function ChildPaneFinish({
  worktreeId,
  groupId,
  chatHeader = false
}: {
  worktreeId: string
  groupId: string
  /** Drawn in a native chat's own header, which sits under the pane head when there is one. */
  chatHeader?: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  const key = `${worktreeId}\n${groupId}`
  const firstPane = useAppStoreKey(
    'groupsByWorktree',
    (groups) => groups[worktreeId]?.[0]?.id === groupId
  )
  // A room's chat is its left pane, the first one on screen.
  const roomLeft = useChatRoomView(worktreeId)?.left === groupId
  const chatHere = useChatHeadPanes((state) => (state.count[key] ?? 0) > 0)
  useEffect(() => {
    if (!chatHeader) {
      return
    }
    countChatHead(key, 1)
    return () => countChatHead(key, -1)
  }, [chatHeader, key])
  const first = chatHeader ? firstPane || roomLeft : firstPane && !chatHere
  const parentId = useAppStoreKey(
    'worktreeLineageById',
    (lineage) => lineage[worktreeId]?.parentWorktreeId ?? null
  )
  const pickName = useCallback(
    (state: Pick<AppState, (typeof BRANCH_SOURCE_KEYS)[number]>) =>
      parentId ? (findKnownWorktreeById(state, parentId)?.displayName ?? null) : null,
    [parentId]
  )
  const parentName = useAppStoreFields(BRANCH_SOURCE_KEYS, pickName)
  const status = useOwnStatus(worktreeId, first && parentId !== null)
  if (!first || !parentId || !parentName) {
    return null
  }
  return (
    <div
      data-forca-child-pane-finish={worktreeId}
      className="pointer-events-auto flex shrink-0 items-center gap-1.5"
    >
      <button
        type="button"
        onClick={() => activateAndRevealWorkspace(parentId)}
        title={t('fleet.childWorkspaces.goToParent', 'Go to {{name}}', { name: parentName })}
        className="flex min-w-0 items-center gap-0.5 rounded px-0.5 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring"
      >
        <CornerLeftUp aria-hidden className="size-3 shrink-0" />
        <span className="max-w-32 truncate">{parentName}</span>
      </button>
      {status ? (
        <ChildFinishButton status={status} childId={worktreeId} withCount place="head" />
      ) : null}
    </div>
  )
}
