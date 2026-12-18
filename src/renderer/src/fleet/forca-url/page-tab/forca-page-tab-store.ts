// Forca fork (FOR-428): store reads for forca:// page tabs, kept apart from forca-page-tab.ts,
// which the store itself imports.
import { useAppStore } from '@/store'
import { forcaTabPageOf } from './forca-page-tab'

export { keepsForcaPageAddress } from './forca-page-tab'

/** The tab's address when it shows a Forca page, else null. */
export function lastKnownForcaPageUrl(pageId: string): string | null {
  for (const pages of Object.values(useAppStore.getState().browserPagesByWorkspace)) {
    const page = pages.find((entry) => entry.id === pageId)
    if (page) {
      return forcaTabPageOf(page.url) ? page.url : null
    }
  }
  return null
}
