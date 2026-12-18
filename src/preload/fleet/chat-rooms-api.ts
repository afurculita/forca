import { ipcRenderer, type IpcRendererEvent } from 'electron'
import {
  FLEET_CHAT_ROOM_CHANNELS,
  type FleetChatRoomsApi,
  type FleetTabOwnerEvent
} from '../../shared/fleet/chat-rooms/tab-owner-ids'

/** Forca fork: which chat opened a tab (main to window), and where agents' views go (window to main). */
export function chatRoomsApi(): FleetChatRoomsApi {
  return {
    onTabOwner: (listener) => {
      const handler = (_event: IpcRendererEvent, event: FleetTabOwnerEvent): void => listener(event)
      ipcRenderer.on(FLEET_CHAT_ROOM_CHANNELS.tabOwner, handler)
      return () => ipcRenderer.removeListener(FLEET_CHAT_ROOM_CHANNELS.tabOwner, handler)
    },
    setAgentHomes: (homes) => ipcRenderer.send(FLEET_CHAT_ROOM_CHANNELS.agentHomes, homes)
  }
}
