// Forca fork: X tool "Links beside" (fleet/plans/essential-sites.md, "X reading tools", FOR-458).
// A plain left click on an outside link in a post (t.co links in the text, link cards) opens it in
// a split on the right; X's own links (people, #topics, posts) and any click with a modifier key
// keep X's behaviour. Both X apps link out through https://t.co/ (Control Panel for Twitter,
// insin/control-panel-for-twitter, v5, script.js, 2026-12-18). Goes to the page as source text:
// self-contained, no imports or outside names.
import type { SocialPart } from '../social-types'

export const xLinksBeside: SocialPart = (doc, kit) => {
  if (!kit.options.tools.linksBeside) {
    return
  }
  kit.once('linksBeside', () => {
    kit.listen(doc, 'click', (event) => {
      if (
        !(event instanceof MouseEvent) ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        !(event.target instanceof Element)
      ) {
        return
      }
      const link = event.target.closest('a[href]')
      if (!link || !link.closest('article')) {
        return
      }
      let url: URL
      try {
        url = new URL(link.getAttribute('href') ?? '', doc.baseURI)
      } catch {
        return
      }
      const host = url.hostname.toLowerCase()
      if (
        !/^https?:$/.test(url.protocol) ||
        /(^|\.)(x\.com|twitter\.com)$/.test(host) ||
        link.closest('form, [role="dialog"]')
      ) {
        return
      }
      event.preventDefault()
      event.stopPropagation()
      kit.send({ type: 'beside', url: url.href })
    })
  })
}
