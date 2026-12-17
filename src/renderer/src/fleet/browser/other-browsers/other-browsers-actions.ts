import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store'
import { findPage } from '@/store/slices/browser/pages/browser-page-records'
import type { FleetOtherBrowser } from '../../../../../shared/fleet/other-browsers'

// Forca fork (LOCAL-283): the installed browsers, read once per app run, and opening a page in one.

let installed: Promise<FleetOtherBrowser[]> | null = null

/** The browsers installed on this computer. Asked once; apps rarely come and go during a run. */
export function loadOtherBrowsers(): Promise<FleetOtherBrowser[]> {
  const api = window.api.fleet?.devServer.otherBrowsers
  if (!api) {
    return Promise.resolve([])
  }
  installed ??= api.list().catch(() => {
    installed = null
    return []
  })
  return installed
}

/** Opens the page's current address in `browser`. Shows a toast when that fails. */
export async function openInOtherBrowser(
  browserPageId: string,
  browser: FleetOtherBrowser
): Promise<void> {
  const page = findPage(useAppStore.getState().browserPagesByWorkspace, browserPageId)
  const api = window.api.fleet?.devServer.otherBrowsers
  const opened = page && api ? await api.open(browser.id, page.url).catch(() => false) : false
  if (!opened) {
    toast.error(
      translate('fleet.otherBrowsers.failed', 'Could not open this page in {{browser}}.', {
        browser: browser.label
      })
    )
  }
}
