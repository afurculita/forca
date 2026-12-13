import { toast } from 'sonner'
import { create } from 'zustand'
import { useAppStore } from '@/store'
import type { AppState } from '@/store/types'
import { inheritedProfileId, tabProfileId } from './profile-inheritance'
import { switchTabProfile } from './profile-actions'
import { useForcaProfiles } from './profile-store'
import { worktreeDisplayName } from './workspace-name'

export type FollowingTab = { id: string; title: string; pageIds: string[] }

/** A workspace profile change waiting for the person to confirm what happens to its open tabs. */
export type WorkspaceSwitchRequest = {
  worktreeId: string
  workspaceName: string
  /** Null goes back to the project default. */
  profileId: string | null
  fromProfileId: string
  toProfileId: string
  tabs: FollowingTab[]
}

export const useWorkspaceSwitchRequest = create<{
  request: WorkspaceSwitchRequest | null
  setRequest: (request: WorkspaceSwitchRequest | null) => void
}>((set) => ({ request: null, setRequest: (request) => set({ request }) }))

function picksWith(
  picks: Readonly<Record<string, string>>,
  worktreeId: string,
  profileId: string | null
): Record<string, string> {
  const next = { ...picks }
  if (profileId) {
    next[worktreeId] = profileId
  } else {
    delete next[worktreeId]
  }
  return next
}

/** Open tabs that follow the workspace's profile, so a change of workspace profile reaches them. */
export function followingTabs(
  state: AppState,
  worktreeId: string,
  profileId: string
): FollowingTab[] {
  return (state.browserTabsByWorktree[worktreeId] ?? [])
    .filter((tab) => !tab.clientHost && tabProfileId(tab) === profileId)
    .map((tab) => ({
      id: tab.id,
      title: tab.title || tab.url,
      pageIds: tab.pageIds?.length ? tab.pageIds : [tab.activePageId ?? tab.id]
    }))
}

/** Picks a profile for a workspace; asks first when open tabs would have to reload. */
export function requestWorkspaceProfile(worktreeId: string, profileId: string | null): void {
  const state = useAppStore.getState()
  const picks = useForcaProfiles.getState().workspacePicks
  const from = inheritedProfileId(state, worktreeId, picks)
  const to = inheritedProfileId(state, worktreeId, picksWith(picks, worktreeId, profileId))
  const tabs = from && to && from !== to ? followingTabs(state, worktreeId, from) : []
  if (!from || !to || tabs.length === 0) {
    applyWorkspaceProfile(worktreeId, profileId, [])
    return
  }
  useWorkspaceSwitchRequest.getState().setRequest({
    worktreeId,
    workspaceName: worktreeDisplayName(state, worktreeId),
    profileId,
    fromProfileId: from,
    toProfileId: to,
    tabs
  })
}

/** Saves the pick and reloads the chosen tabs in the new profile; other tabs keep theirs. */
export function applyWorkspaceProfile(
  worktreeId: string,
  profileId: string | null,
  moveTabIds: readonly string[]
): void {
  useForcaProfiles.getState().setWorkspacePick(worktreeId, profileId)
  const state = useAppStore.getState()
  const to = inheritedProfileId(state, worktreeId, useForcaProfiles.getState().workspacePicks)
  if (to) {
    for (const tabId of moveTabIds) {
      switchTabProfile(tabId, to)
    }
  }
  const name = worktreeDisplayName(state, worktreeId)
  const moved = moveTabIds.length
  toast(
    moved > 0
      ? `${name} uses a new profile. ${moved} tab${moved === 1 ? '' : 's'} moved.`
      : `New tabs in ${name} use the new profile.`
  )
}
