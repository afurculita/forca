import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import { ownWorkspaceEntries } from '@/lib/workspace/ownership/own-workspace-entries'
import type {
  ForcaContainerLook,
  ForcaContainerView
} from '../../../../../shared/fleet/browser-containers'
import { switchTabProfile } from '../profiles/profile-actions'
import {
  DEFAULT_PROFILE_ID,
  localBrowserProfiles,
  tabProfileId
} from '../profiles/profile-inheritance'
import { containerById, refreshContainers, useForcaContainers } from './container-store'

type ContainerTab = {
  id: string
  worktreeId: string
  url: string
  sessionProfileId?: string | null
}

/** The profile a tab's containers belong to: the container's parent, else the tab's own profile. */
export function parentProfileOf(profileId: string): string {
  return containerById(profileId)?.parentProfileId ?? profileId
}

function sessionFor(profileId: string): {
  sessionProfileId: string | null
  sessionPartition: string | null
} {
  const container = containerById(profileId)
  if (container) {
    return { sessionProfileId: container.id, sessionPartition: container.partition }
  }
  const profile = localBrowserProfiles(useAppStore.getState()).find((p) => p.id === profileId)
  return {
    sessionProfileId: profileId === DEFAULT_PROFILE_ID ? null : profileId,
    sessionPartition: profile?.partition ?? null
  }
}

/** Moves a tab into a container, or back to its profile with null. The tab reloads in the new jar. */
export function moveTabToContainer(tab: ContainerTab, container: ForcaContainerView | null): void {
  if (!container) {
    switchTabProfile(tab.id, parentProfileOf(tabProfileId(tab)))
    return
  }
  useAppStore.getState().switchBrowserTabProfile(tab.id, container.id, container.partition)
}

/** Opens the tab's address in a new tab in a container (or the plain profile with null). */
export function openTabInContainer(tab: ContainerTab, container: ForcaContainerView | null): void {
  const profileId = container?.id ?? parentProfileOf(tabProfileId(tab))
  useAppStore.getState().createBrowserTab(tab.worktreeId, tab.url, {
    ...sessionFor(profileId),
    activate: true
  })
}

/** Makes a container in a profile; shows why when it can't. */
export async function createContainer(
  parentProfileId: string,
  look: ForcaContainerLook
): Promise<ForcaContainerView | null> {
  const created = await window.api.fleet?.browserContainers.create(parentProfileId, look)
  if (!created) {
    toast.error(translate('fleet.browserContainers.createFailed', 'Could not make the container.'))
    return null
  }
  const store = useForcaContainers.getState()
  store.setContainers([...store.containers.filter((c) => c.id !== created.id), created])
  return created
}

function desktopTabsIn(profileIds: ReadonlySet<string>): { id: string; worktreeId: string }[] {
  return ownWorkspaceEntries(useAppStore.getState().browserTabsByWorktree).flatMap(([, tabs]) =>
    tabs.filter((tab) => !tab.clientHost && profileIds.has(tabProfileId(tab)))
  )
}

/** Deletes a container and its site data; its open tabs move back to the profile first. */
export async function deleteContainer(container: ForcaContainerView): Promise<boolean> {
  for (const tab of desktopTabsIn(new Set([container.id]))) {
    switchTabProfile(tab.id, container.parentProfileId)
  }
  const ok = (await window.api.fleet?.browserContainers.remove(container.id)) ?? false
  if (!ok) {
    toast.error(
      translate('fleet.browserContainers.deleteFailed', 'Could not delete the container.')
    )
  }
  await refreshContainers()
  return ok
}

/** Clears a container's cookies, storage and cache, then reloads its open pages. */
export async function clearContainerData(container: ForcaContainerView): Promise<boolean> {
  const ok = (await window.api.fleet?.browserContainers.clearData(container.id)) ?? false
  if (!ok) {
    toast.error(translate('fleet.browserContainers.clearFailed', 'Could not clear the container.'))
    return false
  }
  const pagesByTab = useAppStore.getState().browserPagesByWorkspace
  for (const tab of desktopTabsIn(new Set([container.id]))) {
    for (const page of pagesByTab[tab.id] ?? []) {
      webviewRegistry.get(page.id)?.reload()
    }
  }
  toast.success(
    translate('fleet.browserContainers.cleared', 'Cleared {{name}}.', { name: container.name })
  )
  return true
}

/** Ids of the containers inside a profile, for moving tabs off a deleted profile. */
export function containerIdsOf(parentProfileId: string): string[] {
  return useForcaContainers
    .getState()
    .containers.filter((container) => container.parentProfileId === parentProfileId)
    .map((container) => container.id)
}
