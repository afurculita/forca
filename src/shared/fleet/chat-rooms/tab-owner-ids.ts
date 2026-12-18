/**
 * Forca fork: the chat that asked for a tab. The `orca` CLI reads it from the agent's
 * environment and sends it with `browser.tabCreate`, `files.open`, `files.openDiff` and
 * `terminal.create`; main passes it to the window.
 */
export type FleetTabOwnerIds = {
  /** A native chat (`ORCA_AGENT_SESSION_ID`). */
  ownerAgentSessionId?: string
  /** A terminal tab, where a chat runs in a terminal (`ORCA_TAB_ID`). */
  ownerTabId?: string
}

/**
 * Main to renderer: the tab a chat's CLI call just opened. One of: a page (`orca tab create`), by
 * its browser page id; a file (`orca file open`), by workspace and relative path; a terminal
 * (`orca terminal create`), by workspace and terminal tab id.
 */
export type FleetTabOwnerEvent = FleetTabOwnerIds &
  FleetOpenedTab & {
    at: number
    /** Sent before the tab is made: the window links it the moment it lands (FOR-448). */
    coming?: true
  }

export type FleetOpenedTab = {
  browserPageId?: string
  worktreeId?: string
  relativePath?: string
  terminalTabId?: string
}

/**
 * Renderer to main (FOR-448): per workspace, the pane where each chat's agent views go, by chat
 * key (`session:<id>` or `tab:<id>`, a terminal a chat owns maps to its chat's pane). Main makes an
 * agent's new terminal there, in the background. Chats missing here keep upstream's placement.
 */
export type FleetAgentHomes = Record<string, Record<string, string>>

export type FleetChatRoomsApi = {
  onTabOwner: (listener: (event: FleetTabOwnerEvent) => void) => () => void
  setAgentHomes: (homes: FleetAgentHomes) => void
}

export const FLEET_CHAT_ROOM_CHANNELS = {
  tabOwner: 'fleet:chatRooms:tabOwner',
  agentHomes: 'fleet:chatRooms:agentHomes'
} as const

/** The chat keys an owner may be filed under, the agent's session first. */
export function fleetOwnerChatKeys(ids: FleetTabOwnerIds | null | undefined): string[] {
  return [
    ...(ids?.ownerAgentSessionId ? [`session:${ids.ownerAgentSessionId}`] : []),
    ...(ids?.ownerTabId ? [`tab:${ids.ownerTabId}`] : [])
  ]
}

/** The owner ids the CLI sends, read from the caller's environment. Empty outside an agent. */
export function fleetTabOwnerParams(env: Record<string, string | undefined>): FleetTabOwnerIds {
  const sessionId = env.ORCA_AGENT_SESSION_ID?.trim()
  const tabId = env.ORCA_TAB_ID?.trim()
  return {
    ...(sessionId ? { ownerAgentSessionId: sessionId } : {}),
    ...(tabId ? { ownerTabId: tabId } : {})
  }
}

/** The owner ids carried by a parsed request, or null when it names no chat. */
export function pickFleetTabOwnerIds(params: FleetTabOwnerIds): FleetTabOwnerIds | null {
  if (!params.ownerAgentSessionId && !params.ownerTabId) {
    return null
  }
  return {
    ...(params.ownerAgentSessionId ? { ownerAgentSessionId: params.ownerAgentSessionId } : {}),
    ...(params.ownerTabId ? { ownerTabId: params.ownerTabId } : {})
  }
}
