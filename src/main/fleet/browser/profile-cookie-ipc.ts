import { ipcMain, session } from 'electron'
import {
  FORCA_BROWSER_PROFILE_CHANNELS,
  type ForcaCopySignInsResult,
  type ForcaProfileSite
} from '../../../shared/fleet/browser-profiles'
import { browserSessionRegistry } from '../../browser/sessions/profiles/browser-session-registry'
import { isTrustedBrowserRenderer } from '../../ipc/browser/browser-renderer-trust'
import { copySessionCookies, groupCookieSites } from './profile-cookie-copy'

const MAX_SITES = 5000

/** One of this computer's browser profiles, by id; never an arbitrary partition. */
function profileSession(profileId: unknown): Electron.Session | null {
  if (typeof profileId !== 'string') {
    return null
  }
  const partition = browserSessionRegistry.getProfile(profileId)?.partition
  return partition ? session.fromPartition(partition) : null
}

function siteList(value: unknown): Set<string> | null {
  if (!Array.isArray(value)) {
    return null
  }
  return new Set(
    value.filter((site): site is string => typeof site === 'string').slice(0, MAX_SITES)
  )
}

export function registerBrowserProfileCookieIpc(): void {
  ipcMain.handle(
    FORCA_BROWSER_PROFILE_CHANNELS.listSites,
    async (event, profileId: unknown): Promise<ForcaProfileSite[]> => {
      const sess = isTrustedBrowserRenderer(event.sender) ? profileSession(profileId) : null
      return sess ? groupCookieSites(await sess.cookies.get({})) : []
    }
  )
  ipcMain.handle(
    FORCA_BROWSER_PROFILE_CHANNELS.copySignIns,
    async (event, args: unknown): Promise<ForcaCopySignInsResult> => {
      if (!isTrustedBrowserRenderer(event.sender) || !args || typeof args !== 'object') {
        return { ok: false, message: 'Not allowed.' }
      }
      const fromProfileId = 'fromProfileId' in args ? args.fromProfileId : null
      const toProfileId = 'toProfileId' in args ? args.toProfileId : null
      const from = profileSession(fromProfileId)
      const to = profileSession(toProfileId)
      if (!from || !to || fromProfileId === toProfileId) {
        return { ok: false, message: 'Pick two different profiles.' }
      }
      const sites = 'sites' in args ? siteList(args.sites) : null
      try {
        return await copySessionCookies(from, to, sites, Date.now() / 1000)
      } catch (error) {
        return {
          ok: false,
          message: error instanceof Error ? error.message : 'Copying sign-ins failed.'
        }
      }
    }
  )
}
