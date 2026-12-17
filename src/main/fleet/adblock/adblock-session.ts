// Forca fork: puts the ad blocker on every browser-tab session (called from
// installBrowserSessionPartitionPoliciesSync), and answers the page preload's questions.
import { ipcMain, type Session } from 'electron'
import {
  ADBLOCK_PRELOAD_FILE,
  FLEET_ADBLOCK_CHANNELS,
  type AdblockCosmetics
} from '../../../shared/fleet/adblock/adblock-types'
import {
  registerBrowserSessionFramePreload,
  unregisterBrowserSessionFramePreload
} from '../../browser/sessions/browser-session-frame-preloads'
import { holdBrowserSessionRequestGate } from '../../browser/sessions/requests/browser-session-request-gate'
import { setFleetBeforeRequestCheck } from '../../browser/sessions/requests/browser-session-request-decisions'
import { adblockOffFor, decideAdblockRequest } from './adblock-requests'
import { adblockEngines } from './adblock-service'
import { readAdblockSettings } from './adblock-settings-store'
// Focus site rules share the one request check (fleet/plans/focus-tools.md, step 2).
import { decideFocusRequest, focusBlocksActive, onFocusBlocksChanged } from '../focus/focus-blocks'

const PRELOAD_ID = 'forca-adblock'
/** Every session with the blocker, and its hold on the request gate while blocking is on. */
const sessions = new Map<Session, (() => void) | null>()

const NO_COSMETICS: AdblockCosmetics = {
  css: '',
  script: '',
  generic: false,
  exceptions: [],
  procedural: []
}

/** Holds every request of the session for a decision while blocking (ads or focus sites) is on, and only then. */
export function syncAdblockSessionHolds(): void {
  const on = readAdblockSettings().level !== 'off' || focusBlocksActive()
  for (const [session, release] of sessions) {
    if (on && !release) {
      sessions.set(session, holdBrowserSessionRequestGate(session))
    } else if (!on && release) {
      release()
      sessions.set(session, null)
    }
  }
}

export function installAdblockSession(session: Session): void {
  if (sessions.has(session)) {
    return
  }
  if (!registerBrowserSessionFramePreload(session, PRELOAD_ID, ADBLOCK_PRELOAD_FILE)) {
    console.warn('[adblock] page preload is missing')
  }
  sessions.set(session, null)
  syncAdblockSessionHolds()
}

export function removeAdblockSession(session: Session): void {
  if (!sessions.has(session)) {
    return
  }
  sessions.get(session)?.()
  sessions.delete(session)
  unregisterBrowserSessionFramePreload(session, PRELOAD_ID)
}

function topUrlOf(event: Electron.IpcMainEvent | Electron.IpcMainInvokeEvent): string {
  try {
    return event.senderFrame?.top?.url ?? event.sender.getURL()
  } catch {
    return ''
  }
}

function hideRule(selector: string): string {
  return `${selector}{display:none!important}`
}

export function cosmeticsFor(frameUrl: string, topUrl: string): AdblockCosmetics {
  const engines = adblockEngines()
  if (!engines || adblockOffFor(topUrl)) {
    return NO_COSMETICS
  }
  const selectors = new Set<string>()
  const exceptions = new Set<string>()
  const scripts: string[] = []
  const procedural = new Set<string>()
  let generic = true
  for (const engine of [engines.others, engines.all]) {
    const found = engine.cosmetics(frameUrl)
    found.hide_selectors.forEach((selector) => selectors.add(selector))
    found.exceptions.forEach((exception) => exceptions.add(exception))
    found.procedural_actions?.forEach((action) => procedural.add(action))
    if (found.injected_script && !scripts.includes(found.injected_script)) {
      scripts.push(found.injected_script)
    }
    generic &&= !found.generichide
  }
  return {
    // One rule per selector: a selector this Chromium can't read then drops only its own rule.
    css: [...selectors].map(hideRule).join('\n'),
    script: scripts.join('\n'),
    generic,
    exceptions: [...exceptions],
    procedural: [...procedural]
  }
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string').slice(0, 2000)
    : []
}

export function registerAdblockPageIpc(): void {
  onFocusBlocksChanged(syncAdblockSessionHolds)
  // A page of a site focus blocks is stopped first; everything else goes to the ad blocker.
  // Focus may hold the gate with ad blocking off; the ad blocker then stays out of it.
  setFleetBeforeRequestCheck(
    (_session, details) =>
      decideFocusRequest(details) ??
      (readAdblockSettings().level === 'off' ? null : decideAdblockRequest(details))
  )
  ipcMain.removeAllListeners(FLEET_ADBLOCK_CHANNELS.cosmetics)
  // Synchronous so the page scripts run before the page's own scripts do.
  ipcMain.on(FLEET_ADBLOCK_CHANNELS.cosmetics, (event, frameUrl: unknown) => {
    try {
      event.returnValue =
        typeof frameUrl === 'string' ? cosmeticsFor(frameUrl, topUrlOf(event)) : NO_COSMETICS
    } catch (error) {
      console.warn('[adblock] page rules failed:', error)
      event.returnValue = NO_COSMETICS
    }
  })
  ipcMain.removeHandler(FLEET_ADBLOCK_CHANNELS.classIdSelectors)
  ipcMain.handle(
    FLEET_ADBLOCK_CHANNELS.classIdSelectors,
    (event, classes: unknown, ids: unknown, exceptions: unknown): string => {
      const engines = adblockEngines()
      if (!engines || adblockOffFor(topUrlOf(event))) {
        return ''
      }
      const found = new Set<string>()
      for (const engine of [engines.others, engines.all]) {
        engine
          .classIdSelectors(stringArray(classes), stringArray(ids), stringArray(exceptions))
          .forEach((selector) => found.add(selector))
      }
      return [...found].map(hideRule).join('\n')
    }
  )
}
