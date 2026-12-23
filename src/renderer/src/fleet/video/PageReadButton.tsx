// Forca fork: the "read this page" control in the URL field (fleet/plans/youtube.md, rule 1). On a
// video page it is ▶︎ and opens the video panel; elsewhere it is reading mode's 📖. ⌥R does the
// same as the button. The video panel is drawn from here so it lives exactly as long as its page,
// and so do the watching tools (sponsor skip, speed per channel, Focus).
import { useEffect, useRef, useState } from 'react'
import { TvMinimalPlay } from 'lucide-react'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { videoIdFromUrl } from '../../../../shared/fleet/video/video-time'
import { ReadingAddressButton } from '../reading/ReadingAddressButton'
import { openReading } from '../reading/reading-actions'
import { useKeptWikiCopy } from '../reading/wiki-kept'
import { SiteThemeButton } from '../reading/site-themes/SiteThemeButton'
import { useSiteThemePage } from '../reading/site-themes/use-site-theme-page'
import { checkVideo, closeVideo, openVideo, toggleVideoFor } from './video-actions'
import { introLabelFor } from './video-button-label'
import { appLanguageName } from './video-languages'
import { useVideoSidebarShown } from './video-place'
import { useSummaryKept } from './video-saved'
import { useVideoSettings } from './video-settings'
import { useVideo } from './video-store'
import { useVideoWatch } from './video-watch'
import { useVideoHover } from './video-hover-card'
import { VideoHoverCard } from './VideoHoverCard'
import { VideoPanel } from './VideoPanel'
import './video-panel.css'

/** Check again a little later: YouTube builds its player after load and on in-page navigation. */
const CHECK_DELAYS_MS = [400, 1500, 4000]

/** Keeps the page's "is a video" answer and its open panel in step with its address. */
function useVideoCheck(pageId: string, url: string, loading: boolean): void {
  const videoId = videoIdFromUrl(url)
  const lastId = useRef(videoId)
  useEffect(() => {
    if (lastId.current === videoId) {
      return
    }
    lastId.current = videoId
    const open = useVideo.getState().open[pageId]
    if (!videoId) {
      useVideo.getState().setVideo(pageId, false)
      if (open) {
        closeVideo(pageId)
      }
    } else if (open && open.videoId !== videoId) {
      // Another video in the same page: the open panel follows it once the player has it.
      setTimeout(() => {
        if (useVideo.getState().open[pageId]) {
          openVideo(pageId, videoId)
        }
      }, 1500)
    }
  }, [pageId, videoId])
  useEffect(() => {
    if (!videoId || loading) {
      return
    }
    const timers = CHECK_DELAYS_MS.map((delay) =>
      setTimeout(() => {
        if (!useVideo.getState().video[pageId]) {
          void checkVideo(pageId)
        }
      }, delay)
    )
    return () => timers.forEach((timer) => clearTimeout(timer))
  }, [pageId, videoId, loading])
}

function VideoAddressButton({ pageId, videoId }: { pageId: string; videoId: string }) {
  const t = useTranslate()
  // With the tools in the right sidebar, the button is pressed while that tab shows them.
  const inSidebar = useVideoSettings((s) => s.place === 'sidebar')
  const sidebarShown = useVideoSidebarShown()
  const hasSession = useVideo((s) => s.open[pageId] !== undefined)
  const open = hasSession && (!inSidebar || sidebarShown)
  const working = useVideo((s) => {
    const session = s.open[pageId]
    return session ? session.summarizing || session.transcript.state === 'loading' : false
  })
  const label = open
    ? t('fleet.video.leave', 'Close the video panel (⌥R)')
    : t('fleet.video.open', 'Video panel: summary, transcript, notes (⌥R)')
  // Words beside the icon while the panel is closed: "Summary ready" when one is kept, else
  // "Summary" on the first few videos. No model call either way.
  const ai = useVideoSettings((s) => s.ai)
  const [intro] = useState(() => introLabelFor(videoId))
  const kept = useSummaryKept(videoId, appLanguageName())
  const ready = ai && kept
  const words =
    open || !ai
      ? null
      : ready
        ? t('fleet.video.buttonReady', 'Summary ready')
        : intro
          ? t('fleet.video.buttonIntro', 'Summary')
          : null
  return (
    <span className="relative inline-flex">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            size="xs"
            variant="muted-field-icon"
            data-video-button=""
            aria-label={label}
            aria-pressed={open}
            onClick={() => toggleVideoFor(pageId, videoId)}
            className={words ? 'w-auto gap-1 px-1.5' : undefined}
          >
            <TvMinimalPlay aria-hidden className="size-3.5" />
            {words ? (
              <span data-video-button-words="" className="text-[11.5px] font-medium">
                {words}
              </span>
            ) : null}
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={6}>
          {label}
        </TooltipContent>
      </Tooltip>
      {working && open ? <span aria-hidden data-video-working="" /> : null}
    </span>
  )
}

export function PageReadButton({
  browserPageId,
  workspaceId
}: {
  browserPageId: string
  workspaceId: string
}): React.JSX.Element {
  const page = useAppStoreFields(['browserPagesByWorkspace'], (state) => {
    const found = (state.browserPagesByWorkspace[workspaceId] ?? []).find(
      (candidate) => candidate.id === browserPageId
    )
    return `${found?.loading === true ? '1' : '0'}${found?.url ?? ''}`
  })
  const loading = page.startsWith('1')
  const url = page.slice(1)
  useVideoCheck(browserPageId, url, loading)
  const videoId = videoIdFromUrl(url)
  const isVideo = useVideo(
    (s) => s.video[browserPageId] === true || s.open[browserPageId] !== undefined
  )
  // Sponsor skip, speed per channel and Focus (step 4), with or without the panel open.
  useVideoWatch(browserPageId, url, videoId && isVideo ? videoId : null, loading)
  // The ⌥-hover summary card (step 6), on any YouTube page when its setting is on.
  useVideoHover(browserPageId)
  // Site themes restyle the live page (fleet/plans/site-themes.md), panel or not.
  useSiteThemePage(browserPageId, url)
  // Offline: a Wikipedia page that failed to load opens its kept copy (essential-sites.md step 8).
  useKeptWikiCopy(browserPageId, workspaceId, openReading)
  if (!videoId || !isVideo) {
    return (
      <>
        <SiteThemeButton pageId={browserPageId} url={url} />
        <ReadingAddressButton browserPageId={browserPageId} workspaceId={workspaceId} />
        <VideoHoverCard pageId={browserPageId} />
      </>
    )
  }
  return (
    <>
      <SiteThemeButton pageId={browserPageId} url={url} />
      <VideoAddressButton key={videoId} pageId={browserPageId} videoId={videoId} />
      <VideoPanel pageId={browserPageId} />
      <VideoHoverCard pageId={browserPageId} />
    </>
  )
}
