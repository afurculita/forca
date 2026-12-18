// Forca fork: where the video tools show (fleet/plans/youtube.md, "Where the tools show"). In the
// page, docked beside the video (the default); as the "Video" tab of the right sidebar, which
// follows the video on screen; below the video; or as a card floating over the page. The panel's
// "Move to" menu and Settings › Video switch it.
import { useAppStore } from '@/store/index'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useVideoSettings, type VideoPlace } from './video-settings'

/** The right sidebar tab that holds the video tools. */
export const VIDEO_SIDEBAR_TAB = 'video'

/** Whether the right sidebar shows the Video tab right now. */
export function videoSidebarShown(): boolean {
  const app = useAppStore.getState()
  return app.rightSidebarOpen && app.rightSidebarEffectiveTab === VIDEO_SIDEBAR_TAB
}

export function useVideoSidebarShown(): boolean {
  return useAppStoreFields(
    ['rightSidebarOpen', 'rightSidebarEffectiveTab'],
    (s) => s.rightSidebarOpen && s.rightSidebarEffectiveTab === VIDEO_SIDEBAR_TAB
  )
}

export function showVideoSidebar(): void {
  const app = useAppStore.getState()
  app.setRightSidebarTab(VIDEO_SIDEBAR_TAB)
  app.setRightSidebarOpen(true)
}

export function hideVideoSidebar(): void {
  if (videoSidebarShown()) {
    useAppStore.getState().setRightSidebarOpen(false)
  }
}

/** Moves the tools and remembers the place. The open video stays open in its new place. */
export function moveVideoTools(place: VideoPlace): void {
  useVideoSettings.getState().set({ place })
  if (place === 'sidebar') {
    showVideoSidebar()
  } else {
    hideVideoSidebar()
  }
}
