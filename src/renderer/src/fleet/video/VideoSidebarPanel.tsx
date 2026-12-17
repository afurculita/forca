// Forca fork: the right sidebar's Video tab (fleet/plans/youtube.md, "Where the tools show"). It
// shows the tools of the video in the focused pane; on any other tab it keeps the last video, so
// notes and the outline stay at hand. A video page with no tools open yet gets them at once.
import { useEffect, useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store/index'
import { readingPageInPane } from '../reading/reading-actions'
import { openVideo } from './video-actions'
import { useVideo } from './video-store'
import { useVideoClock } from './use-video-clock'
import { PanelBody } from './VideoPanel'
import { VideoPlaceMenu } from './VideoPlaceMenu'
import './video-panel.css'

/** The browser page shown in the focused pane, or null. */
function useFocusedPage(): string | null {
  return useAppStore((s) => {
    const worktreeId = s.activeWorktreeId
    const groupId = worktreeId ? s.activeGroupIdByWorktree[worktreeId] : undefined
    return worktreeId && groupId ? readingPageInPane(s, worktreeId, groupId) : null
  })
}

export default function VideoSidebarPanel(): React.JSX.Element {
  const t = useTranslate()
  const focused = useFocusedPage()
  const focusedIsVideo = useVideo((s) =>
    focused ? s.video[focused] === true || s.open[focused] !== undefined : false
  )
  const [last, setLast] = useState<string | null>(null)
  useEffect(() => {
    if (focused && focusedIsVideo) {
      setLast(focused)
    }
  }, [focused, focusedIsVideo])
  const pageId = focused && focusedIsVideo ? focused : last
  const session = useVideo((s) => (pageId ? s.open[pageId] : undefined))
  const isVideo = useVideo((s) => (pageId ? s.video[pageId] === true : false))
  useEffect(() => {
    if (pageId && isVideo && !useVideo.getState().open[pageId]) {
      openVideo(pageId, '')
    }
  }, [pageId, isVideo])
  const [panel, setPanel] = useState<HTMLDivElement | null>(null)
  useVideoClock(pageId ?? '', pageId && session ? panel : null)
  if (!pageId || !session) {
    return (
      <div data-video-sidebar="empty" className="flex flex-col gap-3 p-3 text-[13px]">
        <div className="flex items-start gap-2">
          <p className="m-0 flex-1 text-muted-foreground">
            {t(
              'fleet.video.sidebarEmpty',
              'Open a YouTube video to see its summary, transcript and notes here.'
            )}
          </p>
          <VideoPlaceMenu />
        </div>
      </div>
    )
  }
  return (
    <div
      ref={setPanel}
      data-video-panel=""
      data-video-place="sidebar"
      data-video-id={session.videoId}
      className="flex min-h-0 flex-1 flex-col bg-background text-foreground"
    >
      <PanelBody pageId={pageId} session={session} inSidebar />
    </div>
  )
}
