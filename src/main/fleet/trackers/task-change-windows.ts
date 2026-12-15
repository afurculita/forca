import { BrowserWindow } from 'electron'
import { FLEET_TRACKER_CHANNELS } from '../../../shared/fleet/trackers/task-change-ipc'
import { setFleetTasksChangedSink } from './task-change-notify'

/** Sends "tasks changed" to every app window. */
export function installFleetTasksChangedWindows(): void {
  setFleetTasksChangedSink(() => {
    for (const window of BrowserWindow.getAllWindows()) {
      if (!window.isDestroyed()) {
        window.webContents.send(FLEET_TRACKER_CHANNELS.tasksChanged)
      }
    }
  })
}
