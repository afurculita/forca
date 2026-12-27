import type { BrowserProfileSiteStore } from '../../../browser/site-settings/browser-profile-site-store'
import type { ForcaContainer } from '../../../../shared/fleet/browser-containers'

// Sync on purpose: upstream asks on every extension load and permission prompt.
const parentById = new Map<string, string>()

/** Called whenever the saved container list is read or changed. */
export function setKnownContainers(containers: readonly ForcaContainer[]): void {
  parentById.clear()
  for (const container of containers) {
    parentById.set(container.id, container.parentProfileId)
  }
}

/** The profile a container belongs to; null for anything that is not a container. */
export function forcaContainerParentId(profileId: string): string | null {
  return parentById.get(profileId) ?? null
}

/** The profile whose extensions, pins and site settings apply: the parent for a container. */
export function forcaContainerOwnerId(profileId: string): string {
  return parentById.get(profileId) ?? profileId
}

export function forcaContainerIdsOf(parentProfileId: string): string[] {
  return [...parentById].filter(([, parent]) => parent === parentProfileId).map(([id]) => id)
}

/**
 * A container reads and saves its profile's site settings (permissions, zoom). Forget stays keyed
 * by the id itself, so deleting a container never wipes its profile's answers.
 */
export function withContainerSiteOwners<Entry>(
  store: BrowserProfileSiteStore<Entry>
): BrowserProfileSiteStore<Entry> {
  return {
    ...store,
    get: (profileId, site) => store.get(forcaContainerOwnerId(profileId), site),
    update: (profileId, site, change) =>
      store.update(forcaContainerOwnerId(profileId), site, change),
    list: (profileId) => store.list(forcaContainerOwnerId(profileId))
  }
}
