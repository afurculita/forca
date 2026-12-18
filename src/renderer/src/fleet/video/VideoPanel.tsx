// Forca fork: the video panel (fleet/plans/youtube.md, steps 1 and 2). It is drawn inside the
// page's own viewport shell, docked on the right; the page leaves it room through the
// `--browser-side-panel-width` seam the extension side panel uses. So it shows and hides with its
// page and never covers the player. Its left edge drags to resize. The same body also shows in the
// right sidebar's Video tab when the tools are moved there (VideoSidebarPanel.tsx).
import { useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { BROWSER_SIDE_PANEL_WIDTH_VARIABLE } from '@/components/browser-pane/host-guest/viewport/browser-page-viewport'
import { acquireWebviewsDragPassthrough } from '@/components/browser-pane/host-guest/drag/webview-drag-passthrough'
import { closeVideo } from './video-actions'
import { hideVideoSidebar } from './video-place'
import { VideoPlaceMenu } from './VideoPlaceMenu'
import { VideoFloatingCard } from './VideoFloatingCard'
import { VideoSideOverlay, YoutubeListButton } from './VideoSideOverlay'
import { useYoutubeSide } from './video-youtube-side'
import {
  useVideoLayout,
  VIDEO_BELOW_MIN_HEIGHT,
  VIDEO_BOTTOM_PANEL_HEIGHT_VARIABLE
} from './video-layout'
import { askAboutVideo } from './video-ask-open'
import { CopyMenu, FocusButton, LanguageButton, type CopyChoice } from './VideoFooterTools'
import { usePageShell } from './use-page-shell'
import { VideoTimeline } from './VideoTimeline'
import { notesMarkdown, transcriptMarkdown, transcriptText } from './video-export'
import { useVideoNotes } from './video-saved'
import { formatVideoTime } from '../../../../shared/fleet/video/video-time'
import { useVideo, type VideoSession, type VideoTab } from './video-store'
import { useVideoClock } from './use-video-clock'
import { useVideoSettings } from './video-settings'
import { VideoNotesTab } from './VideoNotesTab'
import { VideoSummaryTab } from './VideoSummaryTab'
import { VideoTranscriptTab } from './VideoTranscriptTab'
import type { VideoPoint } from '../../../../shared/fleet/video/video-summary'
import './video-panel.css'

const NO_POINTS: VideoPoint[] = []

/** The panel's left edge (beside the video) or top edge (below it) drags to resize. */
function ResizeEdge({ below = false }: { below?: boolean }): React.JSX.Element {
  const t = useTranslate()
  return (
    <div
      role="separator"
      aria-orientation={below ? 'horizontal' : 'vertical'}
      aria-label={t('fleet.video.resize', 'Resize the video panel')}
      onPointerDown={(event) => {
        event.preventDefault()
        const startX = event.clientX
        const startY = event.clientY
        const startWidth = useVideo.getState().width
        const startHeight = useVideoLayout.getState().below
        const release = acquireWebviewsDragPassthrough()
        const move = (next: PointerEvent): void =>
          below
            ? useVideoLayout.getState().setBelow(startHeight + (startY - next.clientY))
            : useVideo.getState().setWidth(startWidth + (startX - next.clientX))
        const up = (): void => {
          release()
          window.removeEventListener('pointermove', move)
          window.removeEventListener('pointerup', up)
        }
        window.addEventListener('pointermove', move)
        window.addEventListener('pointerup', up)
      }}
      className={
        below
          ? 'absolute -top-1 right-0 left-0 z-20 h-2 cursor-row-resize'
          : 'absolute top-0 bottom-0 -left-1 z-20 w-2 cursor-col-resize'
      }
    />
  )
}

export function PanelBody({
  pageId,
  session,
  inSidebar = false,
  wide = false
}: {
  pageId: string
  session: VideoSession
  /** In the right sidebar, closing hides the sidebar; the video stays open there. */
  inSidebar?: boolean
  /** Below the video: two columns, Summary or Notes on the left and the transcript on the right,
   * each kept to a readable width. */
  wide?: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const tab = useVideo((s) => s.tab)
  const setTab = useVideo((s) => s.setTab)
  const notes = useVideoNotes((s) => s.notes[session.videoId]?.length ?? 0)
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null)
  const [sideScroller, setSideScroller] = useState<HTMLDivElement | null>(null)
  const { info, transcript } = session
  // Wide: the transcript has its own column, so the tabs are Summary and Notes.
  const shown = wide && tab === 'transcript' ? 'summary' : tab
  const chapters = (info?.chapters.length ? info.chapters : session.summary?.chapters) ?? []
  const tabs: [VideoTab, string, number][] = [
    ['summary', t('fleet.video.summary', 'Summary'), 0],
    ['transcript', t('fleet.video.transcript', 'Transcript'), 0],
    ['notes', t('fleet.video.notes', 'Notes'), notes]
  ]
  const shownTabs = wide ? tabs.filter(([id]) => id !== 'transcript') : tabs
  const transcriptBody = (column: HTMLDivElement | null): React.JSX.Element =>
    transcript.state === 'ready' && info ? (
      <VideoTranscriptTab
        pageId={pageId}
        info={info}
        lines={transcript.lines}
        chapters={chapters}
        points={session.summary?.points ?? NO_POINTS}
        scroller={column}
      />
    ) : (
      <p
        data-video-transcript-state={transcript.state}
        className="m-0 text-[13px] text-muted-foreground"
      >
        {transcript.state === 'loading'
          ? t('fleet.video.reading', 'Reading the video…')
          : t('fleet.video.noTranscript', 'No transcript for this video.')}
      </p>
    )
  const copies: CopyChoice[] = []
  if (info && transcript.state === 'ready') {
    copies.push(
      {
        name: 'text',
        label: t('fleet.video.copyTranscript', 'Copy transcript'),
        text: () => transcriptText(transcript.lines)
      },
      {
        name: 'markdown',
        label: t('fleet.video.copyMarkdown', 'Copy as Markdown'),
        text: () => transcriptMarkdown({ ...info, chapters }, transcript.lines)
      }
    )
  }
  if (info && notes > 0) {
    copies.push({
      name: 'notes',
      label: t('fleet.video.copyNotes', 'Copy notes'),
      text: () => notesMarkdown(info, useVideoNotes.getState().notes[session.videoId] ?? [])
    })
  }
  // N anywhere in the panel (outside a text box) starts a note at the moment the video is at.
  const noteKey = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    const target = event.target instanceof Element ? event.target : null
    if (
      event.key.toLowerCase() !== 'n' ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      target?.closest('input, textarea, [contenteditable="true"]')
    ) {
      return
    }
    event.preventDefault()
    setTab('notes')
    const root = event.currentTarget
    requestAnimationFrame(() =>
      root.querySelector<HTMLTextAreaElement>('[data-video-note-input]')?.focus()
    )
  }
  return (
    <div className="contents" onKeyDown={noteKey}>
      <div className="flex items-start gap-2 px-3 pt-3">
        <div className="min-w-0 flex-1">
          <div className="line-clamp-2 text-[13px] leading-snug font-semibold" title={info?.title}>
            {info?.title ?? t('fleet.video.reading', 'Reading the video…')}
          </div>
          {info ? (
            <div data-video-byline="" className="mt-0.5 truncate text-[12px] text-muted-foreground">
              {info.channel
                ? t('fleet.video.byline', '{{channel}}, {{length}}', {
                    channel: info.channel,
                    length: formatVideoTime(info.lengthSeconds)
                  })
                : formatVideoTime(info.lengthSeconds)}
            </div>
          ) : null}
        </div>
        <YoutubeListButton />
        <VideoPlaceMenu />
        <button
          type="button"
          data-video-close=""
          aria-label={t('fleet.video.close', 'Close the video panel (⌥R)')}
          onClick={() => (inSidebar ? hideVideoSidebar() : closeVideo(pageId))}
          className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        >
          <X className="size-3.5" />
        </button>
      </div>
      {info ? (
        <VideoTimeline
          pageId={pageId}
          videoId={session.videoId}
          length={info.lengthSeconds}
          chapters={chapters}
        />
      ) : null}
      <div role="tablist" className="mt-1 flex gap-0.5 border-b border-border px-2">
        {shownTabs.map(([id, label, count]) => (
          <button
            key={id}
            type="button"
            role="tab"
            data-video-tab={id}
            aria-selected={shown === id}
            onClick={() => setTab(id)}
            className={
              shown === id
                ? '-mb-px border-b-2 border-foreground px-2 py-1.5 text-[12.5px] font-medium text-foreground'
                : '-mb-px border-b-2 border-transparent px-2 py-1.5 text-[12.5px] text-muted-foreground hover:text-foreground'
            }
          >
            {label}
            {count > 0 ? (
              <span className="ml-1 text-[11px] text-muted-foreground tabular-nums">{count}</span>
            ) : null}
          </button>
        ))}
      </div>
      <div className="flex min-h-0 flex-1">
        <div
          ref={setScroller}
          data-video-scroller=""
          className="scrollbar-sleek min-h-0 flex-1 overflow-y-auto px-3.5 py-3.5"
        >
          <div className={wide ? 'mx-auto max-w-[640px]' : undefined}>
            {shown === 'summary' ? <VideoSummaryTab pageId={pageId} session={session} /> : null}
            {shown === 'transcript' ? transcriptBody(scroller) : null}
            {shown === 'notes' ? <VideoNotesTab pageId={pageId} videoId={session.videoId} /> : null}
          </div>
        </div>
        {wide ? (
          <div
            ref={setSideScroller}
            data-video-transcript-column=""
            className="scrollbar-sleek min-h-0 flex-1 overflow-y-auto border-l border-border px-3.5 py-3.5"
          >
            <div className="mx-auto max-w-[680px]">{transcriptBody(sideScroller)}</div>
          </div>
        ) : null}
      </div>
      {info ? (
        <div className="flex items-center gap-1 border-t border-border px-2.5 py-2">
          <button
            type="button"
            data-video-ask=""
            onClick={() => askAboutVideo(pageId)}
            title={t('fleet.video.askHint', 'Opens the page chat, which reads this video (⌥Space)')}
            className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-lg border border-input px-2.5 text-left text-[12.5px] text-muted-foreground hover:border-ring hover:text-foreground focus-visible:border-ring focus-visible:outline-none"
          >
            <span className="truncate">{t('fleet.video.askBox', 'Ask about this video')}</span>
          </button>
          <FocusButton />
          {transcript.state === 'ready' ? <LanguageButton videoId={session.videoId} /> : null}
          <CopyMenu choices={copies} />
        </div>
      ) : null}
    </div>
  )
}

/** The page keeps at least this much height for the video when the tools sit below it. */
const VIDEO_KEEPS = 160

export function VideoPanel({ pageId }: { pageId: string }): React.JSX.Element | null {
  // In the right sidebar the tools show there (VideoSidebarPanel.tsx); the page keeps its size.
  const place = useVideoSettings((s) => s.place)
  const session = useVideo((s) => (place === 'sidebar' ? undefined : s.open[pageId]))
  const width = useVideo((s) => s.width)
  const below = useVideoLayout((s) => s.below)
  const { shell, top, height } = usePageShell(pageId)
  const [panel, setPanel] = useState<HTMLDivElement | null>(null)
  useVideoClock(pageId, session ? panel : null)
  // In YouTube's sidebar while YouTube shows one beside the player; else docked beside the page.
  const side = useYoutubeSide(pageId, shell, place === 'youtube' && session !== undefined)
  const docked = place === 'youtube' && side === null ? 'page' : place
  const belowHeight = Math.max(VIDEO_BELOW_MIN_HEIGHT, Math.min(below, height - top - VIDEO_KEEPS))
  useLayoutEffect(() => {
    if (!shell || !session || (docked !== 'page' && docked !== 'below')) {
      return
    }
    const [variable, size] =
      docked === 'below'
        ? [VIDEO_BOTTOM_PANEL_HEIGHT_VARIABLE, belowHeight]
        : [BROWSER_SIDE_PANEL_WIDTH_VARIABLE, width]
    shell.style.setProperty(variable, `${size}px`)
    return () => {
      shell.style.removeProperty(variable)
    }
  }, [shell, session, docked, width, belowHeight])
  if (!shell || !session) {
    return null
  }
  if (docked === 'youtube') {
    // Not measured yet, or the video is full screen: nothing over the page.
    return side && side !== 'full'
      ? createPortal(
          <VideoSideOverlay side={side} videoId={session.videoId} panelRef={setPanel}>
            <PanelBody pageId={pageId} session={session} />
          </VideoSideOverlay>,
          shell
        )
      : null
  }
  if (place === 'floating') {
    return createPortal(
      <VideoFloatingCard
        pageId={pageId}
        session={session}
        top={top}
        shellHeight={height}
        panelRef={setPanel}
      >
        <PanelBody pageId={pageId} session={session} />
      </VideoFloatingCard>,
      shell
    )
  }
  return createPortal(
    <div
      ref={setPanel}
      data-video-panel=""
      data-video-place={docked}
      data-video-id={session.videoId}
      style={docked === 'below' ? { height: belowHeight } : { top, width }}
      className={
        docked === 'below'
          ? 'absolute right-0 bottom-0 left-0 z-10 flex flex-col border-t border-border bg-background text-foreground'
          : 'absolute right-0 bottom-0 z-10 flex flex-col border-l border-border bg-background text-foreground'
      }
    >
      <ResizeEdge below={docked === 'below'} />
      <PanelBody pageId={pageId} session={session} wide={docked === 'below'} />
    </div>,
    shell
  )
}
