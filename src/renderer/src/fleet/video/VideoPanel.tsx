// Forca fork: the video panel (fleet/plans/youtube.md, steps 1 and 2). It is drawn inside the
// page's own viewport shell, docked on the right; the page leaves it room through the
// `--browser-side-panel-width` seam the extension side panel uses. So it shows and hides with its
// page and never covers the player. Its left edge drags to resize.
import { useEffect, useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { BROWSER_SIDE_PANEL_WIDTH_VARIABLE } from '@/components/browser-pane/host-guest/viewport/browser-page-viewport'
import { acquireWebviewsDragPassthrough } from '@/components/browser-pane/host-guest/drag/webview-drag-passthrough'
import { closeVideo } from './video-actions'
import { askAboutVideo } from './video-ask-open'
import { useVideoSettings } from './video-settings'
import { VideoSegmentsBar } from './VideoSegmentsBar'
import { notesMarkdown, transcriptMarkdown, transcriptText } from './video-export'
import { useVideoNotes } from './video-saved'
import { useVideo, type VideoSession, type VideoTab } from './video-store'
import { useVideoClock } from './use-video-clock'
import { VideoNotesTab } from './VideoNotesTab'
import { VideoSummaryTab } from './VideoSummaryTab'
import { VideoTranscriptTab } from './VideoTranscriptTab'
import './video-panel.css'

const COPIED_MS = 1500

/** The page's viewport shell and its address-bar spacer; looked up again if the shell is rebuilt. */
function usePageShell(pageId: string): { shell: HTMLElement | null; top: number } {
  const [shell, setShell] = useState<HTMLElement | null>(null)
  const [top, setTop] = useState(0)
  useEffect(() => {
    const find = (): void => {
      const next = document.querySelector<HTMLElement>(
        `[data-browser-page-viewport-id="${CSS.escape(pageId)}"]`
      )
      setShell((current) => (current === next ? current : next))
    }
    find()
    const timer = setInterval(find, 1000)
    return () => clearInterval(timer)
  }, [pageId])
  useLayoutEffect(() => {
    const inset = shell?.querySelector<HTMLElement>('[data-browser-page-chrome-inset]')
    if (!inset) {
      return
    }
    const measure = (): void => setTop(inset.offsetHeight)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(inset)
    return () => observer.disconnect()
  }, [shell])
  return { shell, top }
}

/** Focus: hides Shorts, feed suggestions, the up-next list and end screens; autoplay off. */
function FocusChip() {
  const t = useTranslate()
  const focus = useVideoSettings((s) => s.focus)
  return (
    <button
      type="button"
      data-video-focus=""
      aria-pressed={focus}
      title={t(
        'fleet.video.focusHint',
        'Hide Shorts, suggestions, up next and end screens, and turn autoplay off'
      )}
      onClick={() => useVideoSettings.getState().set({ focus: !focus })}
      className={
        focus
          ? 'rounded-full border border-foreground bg-foreground px-2 py-0.5 text-[12px] text-background'
          : 'rounded-full border border-border bg-card px-2 py-0.5 text-[12px] text-card-foreground hover:bg-accent hover:text-accent-foreground'
      }
    >
      {t('fleet.video.focus', 'Focus')}
    </button>
  )
}

function CopyChip({ label, text, name }: { label: string; text: () => string; name: string }) {
  const t = useTranslate()
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) {
      return
    }
    const timer = setTimeout(() => setCopied(false), COPIED_MS)
    return () => clearTimeout(timer)
  }, [copied])
  return (
    <button
      type="button"
      data-video-copy={name}
      onClick={() => {
        void window.api.ui
          .writeClipboardText(text())
          .then(() => setCopied(true))
          .catch(() => undefined)
      }}
      className="rounded-full border border-border bg-card px-2 py-0.5 text-[12px] text-card-foreground hover:bg-accent hover:text-accent-foreground"
    >
      {copied ? t('fleet.video.copied', 'Copied') : label}
    </button>
  )
}

function ResizeEdge(): React.JSX.Element {
  const t = useTranslate()
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={t('fleet.video.resize', 'Resize the video panel')}
      onPointerDown={(event) => {
        event.preventDefault()
        const startX = event.clientX
        const startWidth = useVideo.getState().width
        const release = acquireWebviewsDragPassthrough()
        const move = (next: PointerEvent): void =>
          useVideo.getState().setWidth(startWidth + (startX - next.clientX))
        const up = (): void => {
          release()
          window.removeEventListener('pointermove', move)
          window.removeEventListener('pointerup', up)
        }
        window.addEventListener('pointermove', move)
        window.addEventListener('pointerup', up)
      }}
      className="absolute top-0 bottom-0 -left-1 z-20 w-2 cursor-col-resize"
    />
  )
}

function PanelBody({ pageId, session }: { pageId: string; session: VideoSession }) {
  const t = useTranslate()
  const tab = useVideo((s) => s.tab)
  const setTab = useVideo((s) => s.setTab)
  const notes = useVideoNotes((s) => s.notes[session.videoId]?.length ?? 0)
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null)
  const { info, transcript } = session
  const chapters = (info?.chapters.length ? info.chapters : session.summary?.chapters) ?? []
  const tabs: [VideoTab, string][] = [
    ['summary', t('fleet.video.summary', 'Summary')],
    ['transcript', t('fleet.video.transcript', 'Transcript')],
    [
      'notes',
      notes > 0
        ? t('fleet.video.notesCount', 'Notes · {{count}}', { count: notes })
        : t('fleet.video.notes', 'Notes')
    ]
  ]
  return (
    <>
      <div className="flex items-start gap-2 px-3 pt-2.5">
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] leading-tight font-semibold" title={info?.title}>
            {info?.title ?? t('fleet.video.reading', 'Reading the video…')}
          </div>
          {session.summary?.title ? (
            <div
              data-video-honest-title=""
              {...(session.summaryLate ? { 'data-video-late': '' } : {})}
              className="mt-0.5 text-[12px] leading-snug text-muted-foreground"
            >
              ✦ {session.summary.title}
            </div>
          ) : null}
        </div>
        <button
          type="button"
          aria-label={t('fleet.video.close', 'Close the video panel (⌥R)')}
          onClick={() => closeVideo(pageId)}
          className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        >
          <X className="size-3.5" />
        </button>
      </div>
      {info ? (
        <VideoSegmentsBar pageId={pageId} videoId={session.videoId} length={info.lengthSeconds} />
      ) : null}
      <div role="tablist" className="flex gap-0.5 border-b border-border px-2 pt-1.5">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            data-video-tab={id}
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={
              tab === id
                ? '-mb-px border-b-2 border-foreground px-2 pb-1.5 text-[12.5px] text-foreground'
                : '-mb-px border-b-2 border-transparent px-2 pb-1.5 text-[12.5px] text-muted-foreground hover:text-foreground'
            }
          >
            {label}
          </button>
        ))}
      </div>
      <div
        ref={setScroller}
        data-video-scroller=""
        className="scrollbar-sleek min-h-0 flex-1 overflow-y-auto px-3 py-2.5"
      >
        {tab === 'summary' ? <VideoSummaryTab pageId={pageId} session={session} /> : null}
        {tab === 'transcript' ? (
          transcript.state === 'ready' && info ? (
            <VideoTranscriptTab
              pageId={pageId}
              info={info}
              lines={transcript.lines}
              chapters={chapters}
              scroller={scroller}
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
        ) : null}
        {tab === 'notes' ? <VideoNotesTab pageId={pageId} videoId={session.videoId} /> : null}
      </div>
      {info ? (
        <div className="flex flex-wrap gap-1.5 border-t border-border px-3 py-2">
          <button
            type="button"
            data-video-ask=""
            onClick={() => askAboutVideo(pageId)}
            className="rounded-full border border-border bg-card px-2 py-0.5 text-[12px] text-card-foreground hover:bg-accent hover:text-accent-foreground"
          >
            {t('fleet.video.ask', '✦ Ask about this video')}
          </button>
          <FocusChip />
          {transcript.state === 'ready' ? (
            <>
              <CopyChip
                name="text"
                label={t('fleet.video.copyTranscript', 'Copy transcript')}
                text={() => transcriptText(transcript.lines)}
              />
              <CopyChip
                name="markdown"
                label={t('fleet.video.copyMarkdown', 'Copy as Markdown')}
                text={() => transcriptMarkdown({ ...info, chapters }, transcript.lines)}
              />
            </>
          ) : null}
          {notes > 0 ? (
            <CopyChip
              name="notes"
              label={t('fleet.video.copyNotes', 'Copy notes')}
              text={() =>
                notesMarkdown(info, useVideoNotes.getState().notes[session.videoId] ?? [])
              }
            />
          ) : null}
        </div>
      ) : null}
    </>
  )
}

export function VideoPanel({ pageId }: { pageId: string }): React.JSX.Element | null {
  const session = useVideo((s) => s.open[pageId])
  const width = useVideo((s) => s.width)
  const { shell, top } = usePageShell(pageId)
  const [panel, setPanel] = useState<HTMLDivElement | null>(null)
  useVideoClock(pageId, session ? panel : null)
  useLayoutEffect(() => {
    if (!shell || !session) {
      return
    }
    shell.style.setProperty(BROWSER_SIDE_PANEL_WIDTH_VARIABLE, `${width}px`)
    return () => {
      shell.style.removeProperty(BROWSER_SIDE_PANEL_WIDTH_VARIABLE)
    }
  }, [shell, session, width])
  if (!shell || !session) {
    return null
  }
  return createPortal(
    <div
      ref={setPanel}
      data-video-panel=""
      data-video-id={session.videoId}
      style={{ top, width }}
      className="absolute right-0 bottom-0 z-10 flex flex-col border-l border-border bg-background text-foreground"
    >
      <ResizeEdge />
      <PanelBody pageId={pageId} session={session} />
    </div>,
    shell
  )
}
