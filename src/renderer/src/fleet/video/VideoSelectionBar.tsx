// Forca fork: select words in the transcript to keep them (fleet/plans/youtube.md, "Transcript as
// an article"). A small bar shows over the selection: save it as a note at that moment (with the
// frame when notes take frames), copy it as a quote with a link to the moment, or ask about it in
// the tab chat.
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Copy, MessageCircleQuestion, NotebookPen } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { formatVideoTime, videoTimeLink } from '../../../../shared/fleet/video/video-time'
import type { VideoSentence } from './video-article'
import { askAboutVideo } from './video-ask-open'
import { grabVideoFrame, keepFrame, withFrameByDefault } from './video-frames'
import { useVideoNotes } from './video-saved'
import type { VideoInfo } from './video-transcript'

type Picked = { text: string; t: number; left: number; top: number }

const QUOTE_CHARS = 1200

/** The selection inside `list`, with the time of the sentence it starts in. */
function readSelection(list: HTMLElement, sentences: readonly VideoSentence[]): Picked | null {
  const selection = window.getSelection()
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
    return null
  }
  const range = selection.getRangeAt(0)
  if (!list.contains(range.commonAncestorContainer)) {
    return null
  }
  const text = selection.toString().replace(/\s+/g, ' ').trim().slice(0, QUOTE_CHARS)
  if (!text) {
    return null
  }
  const start =
    range.startContainer instanceof Element
      ? range.startContainer
      : range.startContainer.parentElement
  const index = Number(start?.closest('[data-video-sentence]')?.getAttribute('data-video-sentence'))
  const t = sentences[Number.isFinite(index) ? index : -1]?.t ?? 0
  const box = range.getBoundingClientRect()
  return { text, t, left: box.left + box.width / 2, top: box.top }
}

export function VideoSelectionBar({
  pageId,
  info,
  sentences,
  list
}: {
  pageId: string
  info: VideoInfo
  sentences: readonly VideoSentence[]
  list: HTMLElement | null
}): React.JSX.Element | null {
  const t = useTranslate()
  const add = useVideoNotes((s) => s.add)
  const [picked, setPicked] = useState<Picked | null>(null)
  const [done, setDone] = useState<'saved' | 'copied' | null>(null)

  useEffect(() => {
    if (!list) {
      return
    }
    const read = (): void => {
      // After the browser settles the selection.
      window.setTimeout(() => {
        setPicked(readSelection(list, sentences))
        setDone(null)
      }, 0)
    }
    const drop = (): void => {
      if (window.getSelection()?.isCollapsed !== false) {
        setPicked(null)
      }
    }
    list.addEventListener('mouseup', read)
    list.addEventListener('keyup', read)
    document.addEventListener('selectionchange', drop)
    // The bar sits over where the words were; scrolling moves them.
    window.addEventListener('wheel', drop, { passive: true, capture: true })
    return () => {
      list.removeEventListener('mouseup', read)
      list.removeEventListener('keyup', read)
      document.removeEventListener('selectionchange', drop)
      window.removeEventListener('wheel', drop, { capture: true })
    }
  }, [list, sentences])

  if (!picked) {
    return null
  }

  const finish = (what: 'saved' | 'copied'): void => {
    setDone(what)
    window.setTimeout(() => {
      window.getSelection()?.removeAllRanges()
      setPicked(null)
      setDone(null)
    }, 900)
  }

  const save = async (): Promise<void> => {
    const frame = withFrameByDefault() ? await grabVideoFrame(pageId) : null
    const id = add(info.videoId, picked.t, `“${picked.text}”`)
    if (frame) {
      keepFrame(id, frame)
    }
    finish('saved')
  }

  const copy = (): void => {
    const time = formatVideoTime(picked.t)
    const link = videoTimeLink(info.videoId, picked.t)
    const quote = `> ${picked.text}\n>\n> — [${info.title}, ${time}](${link})\n`
    void window.api.ui.writeClipboardText(quote).then(() => finish('copied'))
  }

  const ask = (): void => {
    askAboutVideo(
      pageId,
      t('fleet.video.askQuote', 'About “{{quote}}” ({{time}}): ', {
        quote: picked.text,
        time: formatVideoTime(picked.t)
      })
    )
    window.getSelection()?.removeAllRanges()
    setPicked(null)
  }

  const button =
    'inline-flex items-center gap-1 rounded px-1.5 py-1 hover:bg-accent hover:text-accent-foreground'
  return createPortal(
    <div
      data-video-selection-bar=""
      // Keeps the selection: a press on the bar must not clear it before the click.
      onMouseDown={(event) => event.preventDefault()}
      style={{ left: picked.left, top: Math.max(4, picked.top - 6) }}
      className="fixed z-[60] flex -translate-x-1/2 -translate-y-full items-center gap-0.5 rounded-md border border-border bg-popover p-0.5 text-[12px] text-popover-foreground shadow-md"
    >
      {done ? (
        <span
          data-video-selection-done={done}
          className="inline-flex items-center gap-1 px-1.5 py-1"
        >
          <Check className="size-3.5" aria-hidden />
          {done === 'saved'
            ? t('fleet.video.quoteSaved', 'Saved to notes')
            : t('fleet.video.quoteCopied', 'Copied')}
        </span>
      ) : (
        <>
          <button
            type="button"
            data-video-quote-note=""
            className={button}
            onClick={() => void save()}
          >
            <NotebookPen className="size-3.5" aria-hidden />
            {t('fleet.video.quoteNote', 'Save as note')}
          </button>
          <button type="button" data-video-quote-copy="" className={button} onClick={copy}>
            <Copy className="size-3.5" aria-hidden />
            {t('fleet.video.quoteCopy', 'Copy quote')}
          </button>
          <button type="button" data-video-quote-ask="" className={button} onClick={ask}>
            <MessageCircleQuestion className="size-3.5" aria-hidden />
            {t('fleet.video.quoteAsk', 'Ask')}
          </button>
        </>
      )}
    </div>,
    document.body
  )
}
