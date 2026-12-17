// Forca fork: reads the comments YouTube has loaded under a video, for "What viewers say"
// (fleet/plans/youtube.md, step 5). YouTube loads comments only when they scroll into view, so
// "load" scrolls to them for a moment and puts the page back where it was.

import {
  VIDEO_COMMENT_CHARS,
  VIDEO_MAX_COMMENTS,
  type VideoComment
} from '../../../../shared/fleet/video/video-comments'

export type GuestComments = { comments: { text: string; likes: number }[] }

/** Runs in the page (as text). No outside names. */
export function readCommentsInGuest(doc: Document): GuestComments {
  const likesOf = (raw: string): number => {
    const match = /^([\d.]+)\s*([KkMm])?/.exec(raw.trim().replace(/,/g, ''))
    if (!match) {
      return 0
    }
    const value = Number(match[1])
    const scale = !match[2] ? 1 : /[Kk]/.test(match[2]) ? 1000 : 1_000_000
    return Number.isFinite(value) ? Math.round(value * scale) : 0
  }
  const comments: GuestComments['comments'] = []
  for (const thread of Array.from(doc.querySelectorAll('ytd-comment-thread-renderer'))) {
    const text = (thread.querySelector('#content-text')?.textContent ?? '').trim()
    if (text) {
      const likes = thread.querySelector('#vote-count-middle')?.textContent ?? ''
      comments.push({ text: text.slice(0, 600), likes: likesOf(likes) })
    }
    if (comments.length >= 100) {
      break
    }
  }
  return { comments }
}

/** Runs in the page (as text): scrolls the comments into view until some load, then back. */
export async function loadCommentsInGuest(
  doc: Document,
  read: (doc: Document) => GuestComments
): Promise<GuestComments> {
  const loaded = (): number => doc.querySelectorAll('ytd-comment-thread-renderer').length
  const box = doc.querySelector('#comments')
  // Hidden comments (Settings › Video) never load: nothing to read.
  if (loaded() < 5 && box instanceof HTMLElement && box.getClientRects().length > 0) {
    const y = window.scrollY
    box.scrollIntoView({ block: 'start' })
    for (let wait = 0; wait < 40 && loaded() === 0; wait += 1) {
      await new Promise((resolve) => setTimeout(resolve, 200))
    }
    // The first page of comments comes in pieces.
    await new Promise((resolve) => setTimeout(resolve, 600))
    window.scrollTo(0, y)
  }
  return read(doc)
}

export const VIDEO_COMMENTS_READ_SCRIPT = `(function () {
  try { return (${readCommentsInGuest.toString()})(document) } catch (error) { return { comments: [] } }
})()`

export const VIDEO_COMMENTS_LOAD_SCRIPT = `(function () {
  try { return (${loadCommentsInGuest.toString()})(document, ${readCommentsInGuest.toString()}).catch(function () { return { comments: [] } }) } catch (error) { return { comments: [] } }
})()`

/** What the page sent back, checked and trimmed. */
export function toComments(raw: unknown): VideoComment[] {
  const list = raw && typeof raw === 'object' ? (raw as { comments?: unknown }).comments : undefined
  if (!Array.isArray(list)) {
    return []
  }
  const comments: VideoComment[] = []
  for (const item of list) {
    const text = item && typeof item === 'object' ? (item as { text?: unknown }).text : undefined
    const likes = item && typeof item === 'object' ? (item as { likes?: unknown }).likes : undefined
    if (typeof text === 'string' && text.trim()) {
      comments.push({
        text: text.trim().slice(0, VIDEO_COMMENT_CHARS),
        likes: typeof likes === 'number' && likes >= 0 ? Math.min(likes, 1_000_000_000) : 0
      })
    }
  }
  return comments.slice(0, VIDEO_MAX_COMMENTS)
}
