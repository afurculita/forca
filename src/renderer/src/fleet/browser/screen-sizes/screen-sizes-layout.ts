import { useAppStore } from '@/store'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import { findPage } from '@/store/slices/browser/pages/browser-page-records'

// Forca fork (LOCAL-278): waits for a "Screen sizes" page before Orca can size it.

const PAGE_LOAD_TIMEOUT_MS = 20_000

/** Resolves once the page has started showing a web address (its guest exists), or false. */
export function whenPageShowsUrl(pageId: string): Promise<boolean> {
  const ready = (): boolean => {
    const page = findPage(useAppStore.getState().browserPagesByWorkspace, pageId)
    return Boolean(page && !page.loading && page.url.startsWith('http'))
  }
  if (ready()) {
    return Promise.resolve(true)
  }
  return new Promise((resolve) => {
    const finish = (loaded: boolean): void => {
      clearTimeout(timer)
      unsubscribe()
      resolve(loaded)
    }
    const timer = setTimeout(() => finish(false), PAGE_LOAD_TIMEOUT_MS)
    const unsubscribe = subscribeAppStoreKeys(['browserPagesByWorkspace'], () => {
      if (ready()) {
        finish(true)
      }
    })
  })
}
