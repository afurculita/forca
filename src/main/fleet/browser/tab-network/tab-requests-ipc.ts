import { BrowserWindow, ipcMain } from 'electron'
import { isTrustedBrowserRenderer } from '../../../ipc/browser/browser-renderer-trust'
import { FLEET_TAB_REQUESTS_CHANNELS } from '../../../../shared/fleet/tab-requests'
import { pageGuest } from '../app-states/app-state-session'
import {
  listTabRequests,
  startTabRequests,
  stopTabRequests,
  tabRequestDetail,
  tabResponseBody
} from './tab-requests'

// Forca fork (LOCAL-274, LOCAL-275): the Requests dialog's calls. Only Forca's own windows may
// read a tab's requests: they hold its cookies and tokens.

export function registerTabRequestsIpc(): void {
  const C = FLEET_TAB_REQUESTS_CHANNELS
  ipcMain.handle(C.start, (event, browserPageId: unknown) => {
    const guest = isTrustedBrowserRenderer(event.sender) ? pageGuest(browserPageId) : null
    if (!guest || typeof browserPageId !== 'string') {
      return false
    }
    // Only the page id goes out; the dialog asks for the list itself.
    return startTabRequests(guest, () => {
      for (const window of BrowserWindow.getAllWindows()) {
        if (!window.isDestroyed()) {
          window.webContents.send(C.changed, browserPageId)
        }
      }
    })
  })
  ipcMain.handle(C.stop, (event, browserPageId: unknown) => {
    const guest = isTrustedBrowserRenderer(event.sender) ? pageGuest(browserPageId) : null
    if (guest) {
      stopTabRequests(guest)
    }
  })
  ipcMain.handle(C.list, (event, browserPageId: unknown) => {
    const guest = isTrustedBrowserRenderer(event.sender) ? pageGuest(browserPageId) : null
    return guest ? listTabRequests(guest) : []
  })
  ipcMain.handle(C.detail, (event, browserPageId: unknown, requestId: unknown) => {
    const guest = isTrustedBrowserRenderer(event.sender) ? pageGuest(browserPageId) : null
    return guest && typeof requestId === 'string' ? tabRequestDetail(guest, requestId) : null
  })
  ipcMain.handle(C.responseBody, (event, browserPageId: unknown, requestId: unknown) => {
    const guest = isTrustedBrowserRenderer(event.sender) ? pageGuest(browserPageId) : null
    return guest && typeof requestId === 'string' ? tabResponseBody(guest, requestId) : null
  })
}
