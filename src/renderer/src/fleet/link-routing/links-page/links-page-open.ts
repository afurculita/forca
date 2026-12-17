// Forca fork (fleet/plans/link-routing-next.md, step 4): the Links page is a top-level view, opened
// from Settings › Links and the command palette.
import { appStoreActions } from '@/store/actions'

export function openLinksPage(): void {
  appStoreActions.openLinksPage()
}

export function closeLinksPage(): void {
  appStoreActions.closeLinksPage()
}
