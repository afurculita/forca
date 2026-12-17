import { useAppStore } from '@/store/index'
import { containerById } from '../browser/containers/container-store'
import { useLinkRouting } from './link-routing-store'

/**
 * Forca fork (fleet/plans/link-routing.md, step 7, "which profile is signed in"): when exactly
 * one browser profile or container holds sign-in cookies for a site, a new tab for it opens
 * there. Two or more, or none, leave the choice to Settings › Browser as before.
 */

export type LinkProfile = { sessionProfileId: string; sessionPartition: string; label: string }

// The cookie look-up is quick; a link never waits longer than this for it.
const WAIT_MS = 1000

export async function signedInProfile(url: string): Promise<LinkProfile | null> {
  const api = window.api.fleet?.linkRouting
  if (!api || !useLinkRouting.getState().smart.profile) {
    return null
  }
  const profiles = useAppStore.getState().browserSessionProfiles
  if (profiles.length < 2) {
    return null
  }
  const candidates = profiles.map((profile) => ({ id: profile.id, partition: profile.partition }))
  const ids = await Promise.race([
    api.signedInProfiles(url, candidates).catch(() => []),
    new Promise<string[]>((resolve) => setTimeout(() => resolve([]), WAIT_MS))
  ])
  if (ids.length !== 1) {
    return null
  }
  const profile = profiles.find((entry) => entry.id === ids[0])
  if (!profile) {
    return null
  }
  return {
    sessionProfileId: profile.id,
    sessionPartition: profile.partition,
    label: containerById(profile.id)?.name ?? profile.label
  }
}
