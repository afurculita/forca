import { ipcMain } from 'electron'
import { BrowserError } from '../../browser/browser-error'
import { isAgentRpcCaller } from '../../runtime/rpc/callers/rpc-caller-identity'
import { getActiveRpcCaller } from '../../runtime/rpc/callers/active-call'
import {
  AGENT_WHEEL_HELD_MESSAGE,
  FLEET_AGENT_WHEEL_CHANNELS
} from '../../../shared/fleet/browser-agent-wheel'

/** Pages a person took the wheel of; an agent's commands on them fail until it is given back. */
const heldPages = new Set<string>()

export function setAgentWheelHeld(browserPageId: string, held: boolean): void {
  if (held) {
    heldPages.add(browserPageId)
  } else {
    heldPages.delete(browserPageId)
  }
}

export function isAgentWheelHeld(browserPageId: string): boolean {
  return heldPages.has(browserPageId)
}

/** Forca fork seam in the agent browser queue: an agent may not act on a page the person holds. */
export function assertFleetAgentMayDrive(browserPageId: string): void {
  if (heldPages.has(browserPageId) && isAgentRpcCaller(getActiveRpcCaller())) {
    throw new BrowserError('browser_person_has_wheel', AGENT_WHEEL_HELD_MESSAGE)
  }
}

export function registerAgentWheelIpc(): void {
  ipcMain.handle(
    FLEET_AGENT_WHEEL_CHANNELS.set,
    (_event, browserPageId: unknown, held: unknown) => {
      if (typeof browserPageId === 'string' && typeof held === 'boolean') {
        setAgentWheelHeld(browserPageId, held)
      }
    }
  )
}
