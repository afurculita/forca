// Forca fork: the mini player's IPC (fleet/plans/media-player.md, step 4). The main window and the
// mini window both get it; each uses its own half.
import { ipcRenderer, type IpcRendererEvent } from 'electron'
import {
  FLEET_MINI_PLAYER_CHANNELS,
  type FleetMiniPlayerApi,
  type MiniPlayerCommand,
  type MiniPlayerState
} from '../../shared/fleet/mini-player/mini-player'

export const fleetMiniPlayerApi: FleetMiniPlayerApi = {
  open: (mode) => ipcRenderer.send(FLEET_MINI_PLAYER_CHANNELS.open, mode),
  update: (state) => ipcRenderer.send(FLEET_MINI_PLAYER_CHANNELS.update, state),
  onRun: (listener) => {
    const handler = (_event: IpcRendererEvent, command: MiniPlayerCommand): void =>
      listener(command)
    ipcRenderer.on(FLEET_MINI_PLAYER_CHANNELS.run, handler)
    return () => ipcRenderer.removeListener(FLEET_MINI_PLAYER_CHANNELS.run, handler)
  },
  onClosed: (listener) => {
    const handler = (): void => listener()
    ipcRenderer.on(FLEET_MINI_PLAYER_CHANNELS.closed, handler)
    return () => ipcRenderer.removeListener(FLEET_MINI_PLAYER_CHANNELS.closed, handler)
  },
  getState: () => ipcRenderer.invoke(FLEET_MINI_PLAYER_CHANNELS.getState),
  onState: (listener) => {
    const handler = (_event: IpcRendererEvent, state: MiniPlayerState | null): void =>
      listener(state)
    ipcRenderer.on(FLEET_MINI_PLAYER_CHANNELS.state, handler)
    return () => ipcRenderer.removeListener(FLEET_MINI_PLAYER_CHANNELS.state, handler)
  },
  command: (command) => ipcRenderer.send(FLEET_MINI_PLAYER_CHANNELS.command, command),
  drag: (drag) => ipcRenderer.send(FLEET_MINI_PLAYER_CHANNELS.drag, drag),
  layoutChanged: () => ipcRenderer.send(FLEET_MINI_PLAYER_CHANNELS.layout)
}
