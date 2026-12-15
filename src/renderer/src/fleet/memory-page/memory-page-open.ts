// Forca fork: the Memory page is a top-level view, opened from the sidebar and Settings → Memory.
import { appStoreActions } from '@/store/actions'

export function openMemoryPage(): void {
  appStoreActions.openMemoryPage()
}

export function closeMemoryPage(): void {
  appStoreActions.closeMemoryPage()
}
