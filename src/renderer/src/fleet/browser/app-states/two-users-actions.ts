import { create } from 'zustand'
import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import type { ForcaContainerView } from '../../../../../shared/fleet/browser-containers'
import type { FleetAppStateSummary } from '../../../../../shared/fleet/app-states'
import { createContainer, parentProfileOf } from '../containers/container-actions'
import { useForcaContainers } from '../containers/container-store'
import { tabProfileId } from '../profiles/profile-inheritance'
import { restoreAppState } from './app-states-actions'

// Forca fork (LOCAL-271): the same local page twice, side by side, as two users. Each side runs in
// a container of its own ("User A", "User B"), so their cookies and storage never mix. A side can
// start from a saved app state (LOCAL-270); else it keeps the container's own sign-in.

type TwoUsersPrompt = {
  worktreeId: string
  browserTabId: string
  pageUrl: string
}

export const useTwoUsersPrompt = create<{
  prompt: TwoUsersPrompt | null
  ask: (prompt: TwoUsersPrompt) => void
  close: () => void
}>((set) => ({
  prompt: null,
  ask: (prompt) => set({ prompt }),
  close: () => set({ prompt: null })
}))

export type UserSide = { name: string; color: string; icon: string }

export function userSides(): [UserSide, UserSide] {
  return [
    { name: translate('fleet.twoUsers.userA', 'User A'), color: '#7c3aed', icon: 'A' },
    { name: translate('fleet.twoUsers.userB', 'User B'), color: '#0d9488', icon: 'B' }
  ]
}

const PAGE_LOAD_TIMEOUT_MS = 20_000

/** The container for one side, made the first time and reused after, so its sign-in stays. */
async function sideContainer(
  parentProfileId: string,
  side: UserSide
): Promise<ForcaContainerView | null> {
  const existing = useForcaContainers
    .getState()
    .containers.find(
      (container) => container.parentProfileId === parentProfileId && container.name === side.name
    )
  return existing ?? createContainer(parentProfileId, side)
}

/** Resolves once the page has loaded its address, or false after a while. */
function pageLoaded(workspaceId: string, pageId: string): Promise<boolean> {
  const ready = (): boolean => {
    const page = useAppStore
      .getState()
      .browserPagesByWorkspace[workspaceId]?.find((entry) => entry.id === pageId)
    return Boolean(page && !page.loading && page.url.startsWith('http'))
  }
  if (ready()) {
    return Promise.resolve(true)
  }
  return new Promise((resolve) => {
    const finish = (loaded: boolean): void => {
      clearTimeout(timer)
      unsubscribe()
      resolve(loaded)
    }
    const timer = setTimeout(() => finish(false), PAGE_LOAD_TIMEOUT_MS)
    const unsubscribe = subscribeAppStoreKeys(['browserPagesByWorkspace'], () => {
      if (ready()) {
        finish(true)
      }
    })
  })
}

async function startFrom(
  workspaceId: string,
  pageId: string | null | undefined,
  state: FleetAppStateSummary | null
): Promise<void> {
  if (!state || !pageId || !(await pageLoaded(workspaceId, pageId))) {
    return
  }
  await restoreAppState(pageId, state, true)
}

/**
 * Opens `pageUrl` as User A in the pane in use and as User B in a split to its right. Each side
 * starts from its saved state, or keeps its container's own cookies when `null`.
 */
export async function openTwoUsers(
  prompt: TwoUsersPrompt,
  states: [FleetAppStateSummary | null, FleetAppStateSummary | null]
): Promise<boolean> {
  const store = useAppStore.getState()
  const tab = (store.browserTabsByWorktree[prompt.worktreeId] ?? []).find(
    (entry) => entry.id === prompt.browserTabId
  )
  const parentProfileId = parentProfileOf(tabProfileId(tab ?? {}))
  const [sideA, sideB] = userSides()
  const containerA = await sideContainer(parentProfileId, sideA)
  const containerB = containerA ? await sideContainer(parentProfileId, sideB) : null
  if (!containerA || !containerB) {
    return false
  }
  const sourceGroupId = useAppStore.getState().activeGroupIdByWorktree[prompt.worktreeId]
  const open = (container: ForcaContainerView, split: boolean) =>
    useAppStore.getState().createBrowserTab(prompt.worktreeId, prompt.pageUrl, {
      activate: true,
      sessionProfileId: container.id,
      sessionPartition: container.partition,
      ...(split && sourceGroupId
        ? { split: { sourceGroupId, splitDirection: 'right' as const } }
        : {})
    })
  const tabA = open(containerA, false)
  const tabB = open(containerB, true)
  await Promise.all([
    startFrom(tabA.id, tabA.activePageId, states[0]),
    startFrom(tabB.id, tabB.activePageId, states[1])
  ])
  return true
}
