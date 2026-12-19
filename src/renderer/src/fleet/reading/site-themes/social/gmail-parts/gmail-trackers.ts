// Forca fork: Gmail read receipts blocked (fleet/plans/essential-sites.md, step 6, FOR-400). Many
// mails hide a tiny picture that tells the sender when and where you opened them. Gmail loads
// pictures through its own proxy, with the real address after "#". The ad blocker stops a known
// tracker before it loads (main/fleet/adblock/adblock-requests.ts); here a picture from a known
// tracker, or one only a pixel big, is emptied as it arrives (its own observer, not the shared
// 250 ms one; a pixel may load first) and the mail gets a line "Read receipt blocked · Mailchimp".
// Goes to the page as source text: self-contained.
import type { SocialPart } from '../social-types'

export const gmailTrackers: SocialPart = (doc, kit) => {
  const win = doc.defaultView
  if (!win || !kit.options.tools.trackers) {
    return
  }
  // Forca's list (shared/fleet/gmail/gmail-trackers.ts), and any address that says "open" or
  // "pixel", which only the page can judge together with the picture's size.
  const TRACKERS: [string, RegExp][] = [
    ...(kit.options.gmail?.trackers ?? []).map((tracker): [string, RegExp] => [
      tracker.name,
      new RegExp(tracker.pattern, 'i')
    ]),
    ['', /\/(open|pixel|beacon)(\.gif|\.png|\?|\/)/i]
  ]
  const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='
  const check = (img: HTMLImageElement): void => {
    if (img.hasAttribute('data-forca-g-tracker') || !img.closest('.a3s')) {
      return
    }
    const src = img.getAttribute('src') ?? ''
    // Gmail's proxy keeps the real address after "#".
    const hash = src.indexOf('#')
    const real = /googleusercontent\.com/.test(src) && hash !== -1 ? src.slice(hash + 1) : src
    const known = TRACKERS.find(([, pattern]) => pattern.test(real))
    const style = img.getAttribute('style') ?? ''
    const tiny =
      (Number(img.getAttribute('width') ?? 9) <= 2 &&
        Number(img.getAttribute('height') ?? 9) <= 2) ||
      /(^|;)\s*(width|height)\s*:\s*[01]px/i.test(style)
    if (!known && !tiny) {
      return
    }
    kit.mark(img, 'data-forca-g-tracker', known ? known[0] : '')
    img.removeAttribute('srcset')
    img.setAttribute('src', BLANK)
  }
  kit.once('trackers', () => {
    const scan = (root: ParentNode): void => {
      for (const img of root.querySelectorAll('.a3s img')) {
        if (img instanceof win.HTMLImageElement) {
          check(img)
        }
      }
    }
    const observer = new win.MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node instanceof win.HTMLImageElement) {
            check(node)
          } else if (node instanceof win.Element) {
            scan(node)
          }
        }
      }
    })
    observer.observe(doc.body, { childList: true, subtree: true })
    kit.onUndo(() => observer.disconnect())
    scan(doc)
  })
  // The line over each mail that had one.
  for (const body of doc.querySelectorAll('.a3s')) {
    const found = Array.from(body.querySelectorAll('[data-forca-g-tracker]'))
    if (found.length === 0) {
      continue
    }
    const names = Array.from(
      new Set(found.map((img) => img.getAttribute('data-forca-g-tracker') ?? '').filter(Boolean))
    )
    const text = names.length
      ? `🛡 ${kit.options.words.trackerBlocked} · ${names.join(', ')}`
      : `🛡 ${kit.options.words.trackerBlocked}`
    let line = body.previousElementSibling
    if (line?.getAttribute('data-forca-s-line') !== 'tracker') {
      line = kit.line('tracker')
      body.before(line)
    }
    if (line.textContent !== text) {
      line.textContent = text
    }
  }
}
