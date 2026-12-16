import { create } from 'zustand'
import { createSharedLocalJson } from '../shared-local-json/shared-local-json'
import {
  addLooseLink,
  dropLooseTab,
  parseLooseLinks,
  workspaceLooseLinks,
  type LooseLinksByWorkspace
} from './loose-tree-model'

const STORAGE_KEY = 'forca.chatRooms.looseParents.v1'

type LooseTreeState = {
  byWorkspace: LooseLinksByWorkspace
  /** Records that `tabId` was opened from `from`, a view no chat owns. */
  add: (worktreeId: string, tabId: string, from: string) => void
  /** The view closed or joined a chat; its children move up. */
  drop: (worktreeId: string, tabId: string) => void
}

// One entry per view, so windows saving at once keep each other's.
const saved = createSharedLocalJson({
  key: STORAGE_KEY,
  parse: parseLooseLinks,
  split: (path) => path.length <= 1,
  delayMs: 500
})

/** Forca fork (fleet/plans/room-tree.md, step 6): parents of views no chat owns, per workspace. */
export const useLooseTrees = create<LooseTreeState>((set, get) => {
  const update = (worktreeId: string, next: LooseLinksByWorkspace[string]): void => {
    const current = get().byWorkspace
    if (workspaceLooseLinks(current, worktreeId) === next) {
      return
    }
    set({ byWorkspace: { ...current, [worktreeId]: next } })
    saved.save()
  }
  return {
    byWorkspace: saved.load(),
    add: (worktreeId, tabId, from) =>
      update(
        worktreeId,
        addLooseLink(workspaceLooseLinks(get().byWorkspace, worktreeId), tabId, from, Date.now())
      ),
    drop: (worktreeId, tabId) =>
      update(worktreeId, dropLooseTab(workspaceLooseLinks(get().byWorkspace, worktreeId), tabId))
  }
})

saved.connect(
  () => useLooseTrees.getState().byWorkspace,
  (byWorkspace) => useLooseTrees.setState({ byWorkspace })
)
