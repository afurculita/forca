import { app, ipcMain, type WebContents } from 'electron'
import { isAbsolute, join, relative, sep } from 'node:path'
import { gitExecFileAsync } from '../../git/command-runner/git-exec-file'
import {
  FLEET_SPACE_FOLDER_CHANNELS,
  type OutsideLinkMode
} from '../../../shared/fleet/spaces/space-folders-ipc'

/** `~/Forca/Spaces`: every space's own folder lives here. */
export function spaceFoldersParent(): string {
  return join(app.getPath('home'), 'Forca', 'Spaces')
}

/** True for a folder directly inside `~/Forca/Spaces`. */
function isSpaceFolder(path: string): boolean {
  if (!isAbsolute(path)) {
    return false
  }
  const rel = relative(spaceFoldersParent(), path)
  return rel.length > 0 && !rel.startsWith('..') && !rel.includes(sep) && !isAbsolute(rel)
}

// The window that opens outside links as space tabs. Null hands them to the link window.
let linkHandler: WebContents | null = null

/** The window that takes outside links now, if one said so and is still open. */
export function spaceLinkHandler(): WebContents | null {
  return linkHandler && !linkHandler.isDestroyed() ? linkHandler : null
}

/** `onModeKnown` runs each time the window says where outside links go. */
export function registerSpaceFoldersIpc(onModeKnown: () => void): void {
  ipcMain.handle(FLEET_SPACE_FOLDER_CHANNELS.foldersParent, () => spaceFoldersParent())
  ipcMain.handle(FLEET_SPACE_FOLDER_CHANNELS.gitInit, async (_event, path: unknown) => {
    if (typeof path !== 'string' || !isSpaceFolder(path)) {
      return { ok: false, message: 'Only a space folder can be turned into a git repo here.' }
    }
    try {
      await gitExecFileAsync(['init'], { cwd: path })
      return { ok: true }
    } catch (error) {
      return { ok: false, message: error instanceof Error ? error.message : String(error) }
    }
  })
  ipcMain.handle(FLEET_SPACE_FOLDER_CHANNELS.linkHandler, (event, mode: OutsideLinkMode) => {
    if (mode === 'space') {
      linkHandler = event.sender
    } else if (linkHandler === event.sender) {
      linkHandler = null
    }
    onModeKnown()
  })
}
