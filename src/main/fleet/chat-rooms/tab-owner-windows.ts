import { BrowserWindow, ipcMain } from 'electron'
import {
  FLEET_CHAT_ROOM_CHANNELS,
  type FleetAgentHomes
} from '../../../shared/fleet/chat-rooms/tab-owner-ids'
import { setFleetTabOwnerSink } from './tab-owner-notify'
import { setFleetAgentHomes } from './agent-homes'

/** Only string maps of string maps; anything else is dropped. */
function parseAgentHomes(raw: unknown): FleetAgentHomes {
  const homes: FleetAgentHomes = {}
  if (!raw || typeof raw !== 'object') {
    return homes
  }
  for (const [worktreeId, byChat] of Object.entries(raw)) {
    if (!byChat || typeof byChat !== 'object') {
      continue
    }
    const kept: Record<string, string> = {}
    for (const [chat, groupId] of Object.entries(byChat)) {
      if (typeof groupId === 'string' && groupId.length > 0) {
        kept[chat] = groupId
      }
    }
    homes[worktreeId] = kept
  }
  return homes
}

/**
 * Sends "this chat opened that tab" to every app window, and takes the window's map of where
 * each chat's agent views go (FOR-448).
 */
export function installFleetTabOwnerWindows(): void {
  ipcMain.on(FLEET_CHAT_ROOM_CHANNELS.agentHomes, (_event, raw: unknown) =>
    setFleetAgentHomes(parseAgentHomes(raw))
  )
  setFleetTabOwnerSink((event) => {
    for (const window of BrowserWindow.getAllWindows()) {
      if (!window.isDestroyed()) {
        window.webContents.send(FLEET_CHAT_ROOM_CHANNELS.tabOwner, event)
      }
    }
  })
}
