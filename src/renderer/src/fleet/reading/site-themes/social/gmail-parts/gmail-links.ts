// Forca fork: Gmail links open beside the mail (fleet/plans/essential-sites.md, step 6, FOR-400).
// A plain click on a link in a mail's text opens it in a split on the right; with a modifier key
// Gmail does what it always does. Goes to the page as source text: self-contained.
import type { SocialPart } from '../social-types'

export const gmailLinks: SocialPart = (doc, kit) => {
  if (!kit.options.tools.linksBeside) {
    return
  }
  kit.once('links', () => {
    kit.listen(doc, 'click', (event) => {
      if (!(event instanceof MouseEvent) || event.button !== 0) {
        return
      }
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return
      }
      const target = event.target instanceof Element ? event.target : null
      const link = target?.closest('.a3s a[href]')
      if (!(link instanceof HTMLAnchorElement) || !/^https?:$/.test(link.protocol)) {
        return
      }
      if (link.hostname === 'mail.google.com') {
        return
      }
      event.preventDefault()
      event.stopImmediatePropagation()
      kit.send({ type: 'beside', url: link.href })
    })
  })
}
