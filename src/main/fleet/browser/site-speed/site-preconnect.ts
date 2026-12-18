// Forca fork: open a site's connections early (fleet/plans/essential-sites.md, step 2, LOCAL-396).
// Three triggers: a link held under the pointer in any page, the address the address bar would open,
// and the person's most-used sites once after launch. Measured gain on a first visit: the first byte
// comes 100–570 ms sooner (GitHub 619 → 50 ms, Wikipedia 264 → 59 ms).
// Each page also gets speculation rules that fetch a same-site link on mouse press.
import { app, ipcMain, session, webContents, type Session, type WebContents } from 'electron'
import { browserSessionRegistry } from '../../../browser/sessions/profiles/browser-session-registry'
import { planPreconnect, sameOrigin } from '../../../../shared/fleet/site-speed/essential-sites'
import {
  SPECULATION_RULES_WORLD_ID,
  speculationRulesFor,
  speculationRulesScript
} from '../../../../shared/fleet/site-speed/speculation-rules'
import {
  FLEET_SITE_SPEED_CHANNELS,
  WARM_SITES_COUNT
} from '../../../../shared/fleet/site-speed/site-speed'

/** How long a link stays under the pointer before Forca opens its connection. */
const HOVER_MS = 80

const openedBySession = new WeakMap<Session, Map<string, number>>()

export function preconnectSite(ses: Session, url: string): void {
  let opened = openedBySession.get(ses)
  if (!opened) {
    opened = new Map()
    openedBySession.set(ses, opened)
  }
  for (const origin of planPreconnect(url, opened, Date.now())) {
    ses.preconnect({ url: origin, numSockets: 1 })
  }
}

function guestSession(id: number): Session | null {
  const guest = webContents.fromId(id)
  return guest && !guest.isDestroyed() && guest.getType() === 'webview' ? guest.session : null
}

/**
 * The default profile's session, only once upstream has set it up: opening a partition early
 * would open its cookie store before saved cookies are put back.
 */
function defaultProfileSession(): Session | null {
  const partition = browserSessionRegistry.resolvePartition(null)
  if (
    browserSessionRegistry.isPartitionDeferred(partition) ||
    browserSessionRegistry.needsSessionInitialization(partition)
  ) {
    return null
  }
  return session.fromPartition(partition)
}

function watchLinkHover(guest: WebContents): void {
  let timer: ReturnType<typeof setTimeout> | null = null
  const cancel = (): void => {
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
  }
  // Electron reports the link under the pointer (or keyboard focus); an empty url means none.
  guest.on('update-target-url', (_event, url) => {
    cancel()
    if (!url) {
      return
    }
    timer = setTimeout(() => {
      timer = null
      if (!guest.isDestroyed() && !sameOrigin(url, guest.getURL())) {
        preconnectSite(guest.session, url)
      }
    }, HOVER_MS)
  })
  guest.once('destroyed', cancel)
}

/**
 * Each new page gets speculation rules, so a same-site link is fetched on mouse press (see
 * speculation-rules.ts). Pages with a strict Content-Security-Policy refuse the rules; changing
 * their policy would need a response-header hook, which makes every response wait on main.
 */
function addPressPrefetch(guest: WebContents): void {
  guest.on('dom-ready', () => {
    const rules = speculationRulesFor(guest.getURL())
    if (!rules || guest.isDestroyed()) {
      return
    }
    guest
      .executeJavaScriptInIsolatedWorld(SPECULATION_RULES_WORLD_ID, [
        { code: speculationRulesScript(rules) }
      ])
      .catch(() => {})
  })
}

export function installSitePreconnect(): void {
  app.on('web-contents-created', (_event, contents) => {
    if (contents.getType() === 'webview') {
      watchLinkHover(contents)
      addPressPrefetch(contents)
    }
  })
  ipcMain.removeAllListeners(FLEET_SITE_SPEED_CHANNELS.preconnect)
  ipcMain.on(FLEET_SITE_SPEED_CHANNELS.preconnect, (_event, id: unknown, url: unknown) => {
    if (typeof url !== 'string') {
      return
    }
    const ses = typeof id === 'number' ? guestSession(id) : defaultProfileSession()
    if (ses) {
      preconnectSite(ses, url)
    }
  })
  ipcMain.removeAllListeners(FLEET_SITE_SPEED_CHANNELS.warmSites)
  ipcMain.on(FLEET_SITE_SPEED_CHANNELS.warmSites, (_event, urls: unknown) => {
    if (!Array.isArray(urls)) {
      return
    }
    const ses = defaultProfileSession()
    if (!ses) {
      return
    }
    for (const url of urls.slice(0, WARM_SITES_COUNT)) {
      if (typeof url === 'string') {
        preconnectSite(ses, url)
      }
    }
  })
}
