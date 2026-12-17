import type { WebContents } from 'electron'
import {
  acquireElectronDebugger,
  type ElectronDebuggerLease
} from '../../../browser/cdp/debugger/electron-debugger-lease'
import {
  isTabNetworkDefault,
  speedConditions,
  type FleetTabNetwork
} from '../../../../shared/fleet/tab-network'
import { isTabEmulationDefault } from '../../../../shared/fleet/tab-emulation'
import { headerRecord } from '../../../../shared/fleet/tab-network-headers'
import { stopTabFetch, syncTabFetch } from './tab-network-fetch'
import {
  forgetTabEmulation,
  hasTabEmulation,
  languageHeader,
  sendTabEmulation
} from './tab-emulation-guest'

// Forca fork (LOCAL-273, LOCAL-276, LOCAL-279): applies a tab's network and page settings to its page through the
// DevTools Protocol. It shares Orca's one debugger attachment through a lease (attaching twice
// fails), and holds the lease only while something is set. No session-wide webRequest listener:
// those are held by Orca's request gate and would slow every tab.

type Held = {
  lease: ElectronDebuggerLease
  stopWatching: () => void
  /** The settings last sent, so a repeat call sends nothing. */
  applied: string | null
}

export type TabNetworkApplyOutcome = 'ok' | 'busy' | 'failed'

const heldByGuest = new WeakMap<WebContents, Held>()
const queueByGuest = new WeakMap<WebContents, Promise<unknown>>()

function send(guest: WebContents, method: string, params?: object): Promise<unknown> {
  return guest.debugger.sendCommand(method, params)
}

function release(guest: WebContents, held: Held): void {
  if (heldByGuest.get(guest) === held) {
    heldByGuest.delete(guest)
  }
  stopTabFetch(guest)
  forgetTabEmulation(guest)
  try {
    held.stopWatching()
  } catch {
    // The page may be gone already.
  }
  try {
    held.lease.release()
  } catch {
    // The page may be gone already.
  }
}

function hold(guest: WebContents): Held | null {
  let lease: ElectronDebuggerLease
  try {
    lease = acquireElectronDebugger(guest)
  } catch {
    // DevTools or another client can refuse the attach; the next navigation tries again.
    return null
  }
  // A detach from outside (DevTools taking over) drops every setting; the next navigation
  // or read sends them again.
  const onDetach = (): void => release(guest, held)
  const onDestroyed = (): void => release(guest, held)
  guest.debugger.on('detach', onDetach)
  guest.once('destroyed', onDestroyed)
  const held: Held = {
    lease,
    applied: null,
    stopWatching: () => {
      guest.debugger.off('detach', onDetach)
      guest.off('destroyed', onDestroyed)
    }
  }
  heldByGuest.set(guest, held)
  return held
}

/** Every setting, each sent even when off, so turning one off undoes it. */
async function sendAll(guest: WebContents, settings: FleetTabNetwork): Promise<void> {
  await send(guest, 'Network.emulateNetworkConditions', speedConditions(settings.speed))
  // Headers for one site go through Fetch instead, so other sites never see them.
  await send(guest, 'Network.setExtraHTTPHeaders', {
    headers: {
      ...languageHeader(settings.emulation),
      ...(settings.headersOrigin === null ? headerRecord(settings.headers) : {})
    }
  })
  await send(guest, 'Network.setCacheDisabled', { cacheDisabled: settings.disableCache })
  await send(guest, 'Network.setBypassServiceWorker', { bypass: settings.bypassServiceWorker })
  await syncTabFetch(guest, settings)
  // A tab that never touched its toggles leaves Orca's per-site Appearance alone.
  if (!isTabEmulationDefault(settings.emulation) || hasTabEmulation(guest)) {
    await sendTabEmulation(guest, settings.emulation, (method, params) =>
      send(guest, method, params)
    )
  }
}

async function apply(
  guest: WebContents,
  settings: FleetTabNetwork
): Promise<TabNetworkApplyOutcome> {
  if (guest.isDestroyed()) {
    return 'failed'
  }
  const key = JSON.stringify(settings)
  const current = heldByGuest.get(guest)
  if (isTabNetworkDefault(settings)) {
    if (current) {
      // Other clients may keep the attachment: undo what we set before letting go.
      await sendAll(guest, settings).catch(() => undefined)
      release(guest, current)
    }
    return 'ok'
  }
  if (current?.applied === key && guest.debugger.isAttached()) {
    return 'ok'
  }
  const held = current ?? hold(guest)
  if (!held) {
    return 'busy'
  }
  try {
    await send(guest, 'Network.enable')
    await sendAll(guest, settings)
    held.applied = key
    return 'ok'
  } catch {
    return 'failed'
  }
}

/** Sends `settings` to the page, one call at a time per page. Nothing set lets the debugger go. */
export function applyTabNetwork(
  guest: WebContents,
  settings: FleetTabNetwork
): Promise<TabNetworkApplyOutcome> {
  const previous = queueByGuest.get(guest) ?? Promise.resolve()
  const next = previous.then(
    () => apply(guest, settings),
    () => apply(guest, settings)
  )
  queueByGuest.set(
    guest,
    next.catch(() => undefined)
  )
  return next
}

/** True when this page already has `settings` and nothing needs sending. */
export function hasTabNetwork(guest: WebContents, settings: FleetTabNetwork): boolean {
  const held = heldByGuest.get(guest)
  return isTabNetworkDefault(settings)
    ? !held
    : held?.applied === JSON.stringify(settings) && guest.debugger.isAttached()
}
