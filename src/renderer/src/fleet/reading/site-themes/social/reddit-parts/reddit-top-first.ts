// Forca fork: Reddit's "top answers first" (fleet/plans/essential-sites.md, step 5, FOR-399). In a
// thread every top-level comment shows and its replies fold into one line, "▸ 14 replies · 2 new";
// a click (or Enter on it, reddit-keys.ts) opens them. A link to one comment shows as Reddit
// sends it. Goes to the page as source text: self-contained.
import type { SocialPart } from '../social-types'

export const redditTopFirst: SocialPart = (doc, kit) => {
  const win = doc.defaultView
  const path = win?.location.pathname ?? ''
  const match = /\/comments\/[a-z0-9]+\/?(.*)$/i.exec(path)
  if (!win || !match || !kit.options.tools.topFirst || kit.options.showFolded) {
    return
  }
  // A link to one comment: /comment/<id>/ on new Reddit, /<title>/<id>/ on old Reddit.
  const rest = match[1].split('/').filter(Boolean)
  if (rest[0] === 'comment' || rest.length >= 2 || win.location.search.includes('context=')) {
    return
  }
  const old = win.location.hostname === 'old.reddit.com'
  const tops = old
    ? doc.querySelectorAll('.commentarea > .sitetable > .thing.comment')
    : doc.querySelectorAll('shreddit-comment[depth="0"]')
  for (const top of tops) {
    if (top.hasAttribute('data-forca-r-open')) {
      continue
    }
    // Reddit's own fold (a closed comment) already hides the replies.
    if (!old && top.querySelector(':scope > details:not([open])')) {
      continue
    }
    const boxes = Array.from(
      old
        ? top.querySelectorAll(':scope > .child:has(.thing.comment, .morechildren)')
        : top.querySelectorAll(
            ':scope > details > div > :is(div:has(> shreddit-comment), .fold-more)'
          )
    )
    if (boxes.length === 0) {
      continue
    }
    const replies = top.querySelectorAll(old ? '.child .thing.comment' : 'shreddit-comment').length
    const fresh = top.querySelectorAll(
      old ? '.child .thing.comment[data-forca-r-new]' : 'shreddit-comment[data-forca-r-new]'
    ).length
    const words = kit.options.words
    const freshText = fresh > 0 ? ` · ${words.newReplies.replace('{{count}}', String(fresh))}` : ''
    const text = `▸ ${replies === 1 ? words.oneReply : words.replies.replace('{{count}}', String(replies))}${freshText}`
    if (!top.hasAttribute('data-forca-r-fold')) {
      kit.mark(top, 'data-forca-r-fold')
    }
    for (const box of boxes) {
      if (!box.hasAttribute('data-forca-r-hide')) {
        kit.mark(box, 'data-forca-r-hide')
      }
    }
    const parent = boxes[0].parentElement
    let line = parent?.querySelector(':scope > [data-forca-s-line="replies"]')
    if (!line) {
      line = kit.line('replies')
      const button = doc.createElement('button')
      button.type = 'button'
      button.addEventListener('click', (event) => {
        event.preventDefault()
        event.stopPropagation()
        // Not a kit mark: a comment you opened stays open when the tools re-run.
        top.setAttribute('data-forca-r-open', '')
        line?.remove()
      })
      line.append(button)
      boxes[0].before(line)
    }
    const button = line.querySelector('button')
    if (button && button.textContent !== text) {
      button.textContent = text
    }
  }
}
