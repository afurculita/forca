import { ipcMain, type IpcMainInvokeEvent } from 'electron'
import { FLEET_LINK_CHANNELS } from '../../../shared/fleet/link-window-types'
import { linkWindowForSender, type LinkWindow } from './link-window'
import { listLinkWorkspaces } from './link-workspaces'

const channels = FLEET_LINK_CHANNELS

/** Only a link window's own top bar may drive it; any other sender is refused. */
function requireLinkWindow(event: IpcMainInvokeEvent): LinkWindow {
  const link = linkWindowForSender(event.sender)
  if (!link) {
    throw new Error('Not a link window.')
  }
  return link
}

export function registerLinkWindowIpc(): void {
  ipcMain.handle(channels.getState, (event) => requireLinkWindow(event).state())
  ipcMain.handle(channels.listWorkspaces, (event) => {
    requireLinkWindow(event)
    return listLinkWorkspaces()
  })
  ipcMain.handle(channels.send, (event, workspaceId: unknown) =>
    requireLinkWindow(event).send(typeof workspaceId === 'string' ? workspaceId : undefined)
  )
  ipcMain.handle(channels.openInSystemBrowser, (event) =>
    requireLinkWindow(event).openInSystemBrowser()
  )
  ipcMain.handle(channels.copyUrl, (event) => requireLinkWindow(event).copyUrl())
  ipcMain.handle(channels.setPickerOpen, (event, open: unknown) =>
    requireLinkWindow(event).setPickerOpen(open === true)
  )
  ipcMain.handle(channels.goBack, (event) => requireLinkWindow(event).goBack())
  ipcMain.handle(channels.goForward, (event) => requireLinkWindow(event).goForward())
  ipcMain.handle(channels.reload, (event) => requireLinkWindow(event).reload())
  ipcMain.handle(channels.close, (event) => requireLinkWindow(event).close())
}
