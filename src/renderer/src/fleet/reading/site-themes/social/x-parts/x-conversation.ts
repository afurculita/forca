// Forca fork: X tool "Conversation as a thread" (fleet/plans/essential-sites.md, "X reading
// tools", FOR-458). On a status page it marks <html> with the post's id; the 📖 shows for that mark
// (THREAD_PAGE_SELECTOR) and the reading view's X adapter (reading-guest-x-conversation.ts) reads
// the page only while it is there. Goes to the page as source text: self-contained, no imports or
// outside names.
import type { SocialPart } from '../social-types'

export const xConversation: SocialPart = (doc, kit) => {
  const root = doc.documentElement
  const path = doc.defaultView?.location.pathname ?? ''
  const status = /^\/[A-Za-z0-9_]{1,15}\/status\/(\d+)\/?$/.exec(path)
  const id = kit.options.tools.conversation && status ? status[1] : ''
  if (!id) {
    root.removeAttribute('data-forca-x-conversation')
    return
  }
  if (root.getAttribute('data-forca-x-conversation') !== id) {
    kit.mark(root, 'data-forca-x-conversation', id)
    // The 📖 lights up now, even when the readable check ran before this mark.
    kit.send({ type: 'thread', count: 0 })
  }
}
