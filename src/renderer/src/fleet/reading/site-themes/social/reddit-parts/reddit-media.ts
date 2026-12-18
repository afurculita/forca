// Forca fork: Reddit pictures and video open in place (fleet/plans/essential-sites.md, step 5,
// FOR-399). New Reddit's card feed already shows them full width; on old Reddit a click on a post's
// small picture opens it under the title (Reddit's own expando) instead of leaving the feed. A
// second click closes it. Goes to the page as source text: self-contained.
import type { SocialPart } from '../social-types'

export const redditMedia: SocialPart = (doc, kit) => {
  if (!kit.options.tools.mediaInPlace || doc.defaultView?.location.hostname !== 'old.reddit.com') {
    return
  }
  kit.once('media', () => {
    kit.listen(doc, 'click', (event) => {
      if (!(event instanceof MouseEvent) || event.button !== 0) {
        return
      }
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return
      }
      const target = event.target instanceof Element ? event.target : null
      const thumb = target?.closest('.thing.link a.thumbnail')
      const expando = thumb?.closest('.thing')?.querySelector('.expando-button')
      if (expando instanceof HTMLElement) {
        event.preventDefault()
        event.stopPropagation()
        expando.click()
      }
    })
  })
}
