// Forca fork: Reddit's keys (fleet/plans/essential-sites.md, step 5, FOR-399). In a thread: j / k
// move between top-level comments, Enter folds or opens a comment's replies, n jumps to the next
// new comment, o opens the post's link beside the thread. On old Reddit's feeds j / k move between
// posts, Enter opens one, o opens its link beside and . opens its picture in place. New Reddit's
// feeds keep Reddit's own keys. Goes to the page as source text: self-contained.
import type { SocialPart } from '../social-types'

export const redditKeys: SocialPart = (doc, kit) => {
  const win = doc.defaultView
  if (!win || !kit.options.tools.keys) {
    return
  }
  kit.once('keys', () => {
    kit.listen(doc, 'keydown', (event) => {
      if (!(event instanceof KeyboardEvent) || event.defaultPrevented) {
        return
      }
      if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing) {
        return
      }
      // Typing in a box (also inside Reddit's own elements) keeps its keys.
      const first = event.composedPath()[0]
      if (
        first instanceof HTMLElement &&
        (first.isContentEditable || /^(input|textarea|select)$/i.test(first.localName))
      ) {
        return
      }
      const key = event.key
      if (!['j', 'k', 'Enter', 'n', 'o', '.'].includes(key)) {
        return
      }
      const old = win.location.hostname === 'old.reddit.com'
      const thread = /\/comments\/[a-z0-9]+/i.test(win.location.pathname)
      if (!thread && !old) {
        return
      }
      const items = Array.from(
        thread
          ? doc.querySelectorAll(
              old ? '.commentarea > .sitetable > .thing.comment' : 'shreddit-comment[depth="0"]'
            )
          : doc.querySelectorAll('#siteTable > .thing.link:not(.promoted)')
      ).filter((el): el is HTMLElement => el instanceof HTMLElement)
      const focused = doc.querySelector('[data-forca-r-focus]')
      const current = focused instanceof HTMLElement && items.includes(focused) ? focused : null
      const go = (el: HTMLElement): void => {
        focused?.removeAttribute('data-forca-r-focus')
        kit.mark(el, 'data-forca-r-focus')
        const top = el.getBoundingClientRect().top + win.scrollY - 72
        win.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
      }
      const done = (): void => {
        event.preventDefault()
        event.stopPropagation()
      }
      const beside = (href: string | null | undefined): void => {
        try {
          const url = new URL(href ?? '', win.location.href)
          if (
            /^https?:$/.test(url.protocol) &&
            !/(^|\.)(reddit\.com|redd\.it)$/.test(url.hostname)
          ) {
            kit.send({ type: 'beside', url: url.toString() })
          }
        } catch {
          // Not an address.
        }
      }
      if (key === 'j' || key === 'k') {
        let next: HTMLElement | undefined
        if (current) {
          next = items[items.indexOf(current) + (key === 'j' ? 1 : -1)]
        } else {
          // Nothing picked yet: start from what is on screen.
          const below = items.findIndex((el) => el.getBoundingClientRect().top > 80)
          next = key === 'j' ? items[below] : items[Math.max(0, below - 1)]
        }
        if (next) {
          go(next)
        }
        done()
      } else if (key === 'Enter' && current) {
        if (thread) {
          if (current.hasAttribute('data-forca-r-open')) {
            current.removeAttribute('data-forca-r-open')
          } else if (current.hasAttribute('data-forca-r-fold')) {
            current.setAttribute('data-forca-r-open', '')
            current.querySelector('[data-forca-s-line="replies"]')?.remove()
          }
        } else {
          const comments = current.querySelector('a.comments')
          if (comments instanceof HTMLAnchorElement) {
            win.location.assign(comments.href)
          }
        }
        done()
      } else if (key === 'n' && thread) {
        const fresh = Array.from(doc.querySelectorAll('[data-forca-r-new]')).filter(
          (el): el is HTMLElement => el instanceof HTMLElement
        )
        // The first new comment below the top of the screen; one in folded replies counts where
        // its fold is, and its fold opens.
        for (const el of fresh) {
          const fold = el.parentElement?.closest('[data-forca-r-fold]:not([data-forca-r-open])')
          if ((fold ?? el).getBoundingClientRect().top <= 90) {
            continue
          }
          if (fold) {
            fold.setAttribute('data-forca-r-open', '')
            fold.querySelector('[data-forca-s-line="replies"]')?.remove()
          }
          go(el)
          break
        }
        done()
      } else if (key === 'o') {
        if (thread) {
          const post = doc.querySelector('shreddit-post[content-href]')
          beside(
            post?.getAttribute('content-href') ??
              doc.querySelector('#siteTable .thing.link')?.getAttribute('data-url')
          )
        } else if (current) {
          beside(current.getAttribute('data-url'))
        }
        done()
      } else if (key === '.' && old) {
        const target = thread ? doc.querySelector('#siteTable .thing.link') : current
        const expando = target?.querySelector('.expando-button')
        if (expando instanceof HTMLElement) {
          expando.click()
        }
        done()
      }
    })
  })
}
