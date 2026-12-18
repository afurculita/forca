import {
  pickFleetTabOwnerIds,
  type FleetOpenedTab,
  type FleetTabOwnerEvent,
  type FleetTabOwnerIds
} from '../../../shared/fleet/chat-rooms/tab-owner-ids'

// No Electron import here: upstream's runtime (which also runs headless) reaches this file.
// installFleet sets the sink that forwards events to the app windows.
let sink: ((event: FleetTabOwnerEvent) => void) | null = null

export function setFleetTabOwnerSink(next: ((event: FleetTabOwnerEvent) => void) | null): void {
  sink = next
}

/**
 * Called with `browser.tabCreate`'s params and result. When the CLI named the chat that ran it,
 * tells the windows so the new tab gets that chat as its owner. Returns the result unchanged.
 */
export function noteFleetTabOwner<T extends { browserPageId: string }>(
  params: FleetTabOwnerIds,
  result: T
): T {
  noteFleetOpenedTab(params, { browserPageId: result.browserPageId })
  return result
}

function stringField(value: unknown, key: string): string | undefined {
  if (value === null || typeof value !== 'object') {
    return undefined
  }
  const field: unknown = Reflect.get(value, key)
  return typeof field === 'string' && field.length > 0 ? field : undefined
}

/** The owner ids a call's raw params carry (schemas drop unknown fields), or null. */
export function fleetTabOwnerOfRawParams(rawParams: unknown): FleetTabOwnerIds | null {
  return pickFleetTabOwnerIds({
    ownerAgentSessionId: stringField(rawParams, 'ownerAgentSessionId'),
    ownerTabId: stringField(rawParams, 'ownerTabId')
  })
}

/**
 * Seam after every RPC answer: `files.open`, `files.openDiff` and `terminal.create` called by a
 * chat (the CLI sends its ids, see `fleetTabOwnerParams`) tell the window which chat opened the
 * file or terminal. Reads the raw params, since the methods' schemas drop unknown fields.
 */
export function noteFleetRpcTabOwner(method: string, result: unknown, rawParams: unknown): void {
  if (method !== 'files.open' && method !== 'files.openDiff' && method !== 'terminal.create') {
    return
  }
  const owner = fleetTabOwnerOfRawParams(rawParams) ?? {}
  if (method === 'terminal.create') {
    const terminal: unknown =
      result !== null && typeof result === 'object' ? Reflect.get(result, 'terminal') : undefined
    const worktreeId = stringField(terminal, 'worktreeId')
    const terminalTabId = stringField(terminal, 'tabId')
    const reattach =
      terminal !== null && typeof terminal === 'object' && Reflect.get(terminal, 'isReattach')
    if (worktreeId && terminalTabId && reattach !== true) {
      noteFleetOpenedTab(owner, { worktreeId, terminalTabId })
    }
    return
  }
  const opened =
    result !== null && typeof result === 'object' && Reflect.get(result, 'opened') === true
  const worktreeId = stringField(result, 'worktree')
  const relativePath = stringField(result, 'relativePath')
  if (opened && worktreeId && relativePath) {
    noteFleetOpenedTab(owner, { worktreeId, relativePath })
  }
}

/** Before an agent's tab is made: the window links the tab to its chat the moment it lands. */
export function noteFleetComingTab(params: FleetTabOwnerIds, opened: FleetOpenedTab): void {
  noteFleetOpenedTab(params, opened, true)
}

function noteFleetOpenedTab(
  params: FleetTabOwnerIds,
  opened: FleetOpenedTab,
  coming = false
): void {
  const owner = pickFleetTabOwnerIds(params)
  if (sink && owner) {
    try {
      sink({ ...owner, ...opened, at: Date.now(), ...(coming ? { coming: true as const } : {}) })
    } catch {
      // The tab is already made; a failed note must never fail the CLI call.
    }
  }
}
