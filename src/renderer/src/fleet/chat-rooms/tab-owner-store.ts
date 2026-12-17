import { create } from 'zustand'
import { useShallow } from '@/store/shallow'
import { createSharedLocalJson } from '../shared-local-json/shared-local-json'
import {
  chatClosedTabs,
  chatOpenTabIds,
  closeOwnedTab,
  dropClosedTab,
  forgetChat,
  linkTabOwner,
  releaseTabOwner,
  shareTab,
  unshareTab,
  setSharedAgentsCanType,
  workspaceOwners,
  type ChatKey,
  type ClosedOwnedTab,
  type TabOpenedBy,
  type TabOwnerLink,
  type TabParentChoice,
  type TabOwnersByWorkspace
} from './tab-owner-model'
import { parseTabOwners } from './tab-owner-parse'
import { setSharedHomes } from './shared-tab-home'

import { releaseBranch } from './room-branch-model'

const STORAGE_KEY = 'forca.chatRooms.tabOwners.v1'

type TabOwnerState = {
  byWorkspace: TabOwnersByWorkspace
  /**
   * `at` keeps an older open time, for a closed tab that opens again in its old place. `from` is
   * the tab it was opened from (see `TabParentChoice`; left out, a re-link keeps the old parent).
   */
  link: (
    worktreeId: string,
    tabId: string,
    chat: ChatKey,
    by: TabOpenedBy,
    options?: { at?: number; from?: TabParentChoice }
  ) => void
  close: (worktreeId: string, closed: Omit<ClosedOwnedTab, 'chat' | 'by'>) => void
  /** Removes a closed record, for example once its tab is open again. */
  dropClosed: (worktreeId: string, tabId: string) => void
  /** Takes a tab out of its chat; it stays open, with no owner. */
  release: (worktreeId: string, tabId: string) => void
  /** Takes a view and the views under it out of their chat at once (⇱, room-tree step 7). */
  releaseBranch: (worktreeId: string, branch: readonly string[]) => void
  /** The chat was deleted: its tabs stay open and lose their owner. */
  forgetChat: (chat: ChatKey) => void
  /** Shows a tab in every room of the workspace, with no chat owner. */
  share: (worktreeId: string, tabId: string) => void
  /** Stops sharing a tab and leaves it with no owner. */
  unshare: (worktreeId: string, tabId: string) => void
  /** Lets agents type into a shared terminal, or makes it read-only to them again. */
  setAgentsCanType: (worktreeId: string, tabId: string, on: boolean) => void
  /** Step 7: where shared tabs go back to (null clears). */
  setSharedHomes: (worktreeId: string, homes: Readonly<Record<string, string | null>>) => void
}

// One entry per tab link, per shared tab and per workspace's closed list, so windows saving at
// once keep each other's. Why the delay: closing a group closes many tabs at once; one write
// covers them.
const saved = createSharedLocalJson({
  key: STORAGE_KEY,
  parse: parseTabOwners,
  split: (path) =>
    path.length <= 1 || (path.length === 2 && (path[1] === 'links' || path[1] === 'shared')),
  delayMs: 500
})

/** Forca fork: the chat each tab belongs to, kept in localStorage (shared by every window). */
export const useChatTabOwners = create<TabOwnerState>((set, get) => {
  const update = (next: (state: TabOwnersByWorkspace) => TabOwnersByWorkspace): void => {
    const current = get().byWorkspace
    const updated = next(current)
    if (updated === current) {
      return
    }
    set({ byWorkspace: updated })
    saved.save()
  }
  return {
    byWorkspace: saved.load(),
    link: (worktreeId, tabId, chat, by, options) =>
      update((state) =>
        linkTabOwner(
          state,
          worktreeId,
          tabId,
          { chat, by, at: options?.at ?? Date.now() },
          options?.from
        )
      ),
    close: (worktreeId, closed) => update((state) => closeOwnedTab(state, worktreeId, closed)),
    dropClosed: (worktreeId, tabId) => update((state) => dropClosedTab(state, worktreeId, tabId)),
    release: (worktreeId, tabId) => update((state) => releaseTabOwner(state, worktreeId, tabId)),
    releaseBranch: (worktreeId, branch) =>
      update((state) => releaseBranch(state, worktreeId, branch)),
    forgetChat: (chat) => update((state) => forgetChat(state, chat)),
    share: (worktreeId, tabId) => update((state) => shareTab(state, worktreeId, tabId, Date.now())),
    unshare: (worktreeId, tabId) => update((state) => unshareTab(state, worktreeId, tabId)),
    setAgentsCanType: (worktreeId, tabId, on) =>
      update((state) => setSharedAgentsCanType(state, worktreeId, tabId, on)),
    setSharedHomes: (worktreeId, homes) =>
      update((state) => setSharedHomes(state, worktreeId, homes))
  }
})

saved.connect(
  () => useChatTabOwners.getState().byWorkspace,
  (byWorkspace) => useChatTabOwners.setState({ byWorkspace })
)

/** The chat that owns a tab, or null. For code outside React. */
export function getChatTabOwner(worktreeId: string, tabId: string): TabOwnerLink | null {
  return workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId).links[tabId] ?? null
}

export function useChatTabOwner(worktreeId: string, tabId: string): TabOwnerLink | null {
  return useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId).links[tabId] ?? null)
}

/** The open tabs a chat owns in a workspace, oldest first. */
export function useChatOpenTabIds(worktreeId: string, chat: ChatKey | null): string[] {
  return useChatTabOwners(
    useShallow((s) =>
      chat ? chatOpenTabIds(workspaceOwners(s.byWorkspace, worktreeId), chat) : []
    )
  )
}

/** The closed tabs a chat owned in a workspace, oldest first. */
export function useChatClosedTabs(worktreeId: string, chat: ChatKey | null): ClosedOwnedTab[] {
  return useChatTabOwners(
    useShallow((s) =>
      chat ? chatClosedTabs(workspaceOwners(s.byWorkspace, worktreeId), chat) : []
    )
  )
}

/** Whether a tab is shown in every room of its workspace. */
export function useIsSharedTab(worktreeId: string, tabId: string): boolean {
  return useChatTabOwners((s) =>
    Object.hasOwn(workspaceOwners(s.byWorkspace, worktreeId).shared, tabId)
  )
}
