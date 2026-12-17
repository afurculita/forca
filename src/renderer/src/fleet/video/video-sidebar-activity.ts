// Forca fork: the right sidebar's "Video" activity item (fleet/plans/youtube.md, "Where the tools
// show"). Only there while the video tools are set to show in the right sidebar.
import { TvMinimalPlay } from 'lucide-react'
import type { Translate } from '@/i18n/use-translate'
import type { ActivityBarItem } from '@/components/right-sidebar/activity-bar/activity-bar-buttons'
import { VIDEO_SIDEBAR_TAB } from './video-place'
import { useVideoSettings } from './video-settings'

export function useVideoSidebarTabOn(): boolean {
  return useVideoSettings((s) => s.place === 'sidebar')
}

export function videoSidebarActivityItems(on: boolean, t: Translate): ActivityBarItem[] {
  return on
    ? [
        {
          id: VIDEO_SIDEBAR_TAB,
          icon: TvMinimalPlay,
          title: t('fleet.video.sidebarTab', 'Video'),
          shortcut: ''
        }
      ]
    : []
}
