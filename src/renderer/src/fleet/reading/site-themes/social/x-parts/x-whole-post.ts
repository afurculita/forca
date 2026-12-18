// Forca fork: "Always the whole post" on X (fleet/plans/essential-sites.md, "X reading tools",
// FOR-456). Long posts open by themselves, quoted posts show in full, and X's automatic
// translation (since April 2026) switches back to the original text. Goes to the page as source
// text: self-contained, no imports or outside names.
//
// Markup: the older app's "Show more" is button[data-testid="tweet-text-show-more-link"] (an <a>
// with the same mark opens the post's page, so only buttons are pressed); post text is
// [data-testid="tweetText"] with a lang attribute. The newer app ("xweb") writes post text as
// article div[dir="auto"].whitespace-pre-wrap and quoted posts as
// [data-slot="embedded-tweet-frame"] (Control Panel for Twitter, insin/control-panel-for-twitter,
// v5 script.js: shouldMuteTweet, getTweetType, read 2026-12-18).
import type { SocialKit } from '../social-types'

export function xWholePost(doc: Document, kit: SocialKit): void {
  const win = doc.defaultView
  if (!kit.options.tools.wholePost || !win) {
    return
  }
  // Quoted posts in full: take the line limit off their text.
  kit.once('x-whole-post-style', () => {
    const style = doc.createElement('style')
    style.setAttribute('data-forca-x-whole-post', '')
    style.textContent = `
article [role="link"] [data-testid="tweetText"],
[data-slot="embedded-tweet-frame"] :is(div[dir="auto"], [class*="line-clamp"]) {
  -webkit-line-clamp: unset !important; line-clamp: unset !important;
  max-height: none !important; overflow: visible !important;
}`
    ;(doc.head ?? doc.documentElement).append(style)
    kit.onUndo(() => style.remove())
  })
  // Posts already switched to their original text, so a post is never switched twice.
  kit.once('x-whole-post-original', () => {
    Reflect.set(win, '__forcaXOriginal', new Set<string>())
    kit.onUndo(() => Reflect.deleteProperty(win, '__forcaXOriginal'))
  })
  const switched: unknown = Reflect.get(win, '__forcaXOriginal')
  const done = switched instanceof Set ? switched : new Set<unknown>()
  const TEXT = '[data-testid="tweetText"], article div[dir="auto"][class~="whitespace-pre-wrap"]'
  const inQuote = (el: Element): boolean =>
    el.closest('[data-slot="embedded-tweet-frame"], article [role="link"]') !== null
  const clamped = (el: Element | null): boolean =>
    el !== null &&
    (/(^|\s)line-clamp/.test(el.getAttribute('class') ?? '') ||
      /line-clamp/.test(el.getAttribute('style') ?? ''))

  // Long posts: press their real "Show more" button, never a link that opens another page.
  for (const button of doc.querySelectorAll(
    'button[data-testid="tweet-text-show-more-link"], article div[dir="auto"][class~="whitespace-pre-wrap"] + button'
  )) {
    if (
      !(button instanceof HTMLButtonElement) ||
      button.hasAttribute('data-forca-x-expanded') ||
      button.closest('a[href]') ||
      inQuote(button) ||
      (button.getAttribute('data-testid') !== 'tweet-text-show-more-link' &&
        !clamped(button.previousElementSibling))
    ) {
      continue
    }
    kit.mark(button, 'data-forca-x-expanded')
    button.click()
  }

  // X's own translation: the post text is in the page's language and a control sits right after
  // it ("Show original"). X offers "Translate" only on text in another language, so that one is
  // never pressed. English words are the fallback when X leaves the lang mark off.
  const pageLang = (doc.documentElement.getAttribute('lang') ?? '').toLowerCase().split('-')[0]
  const controlAfter = (text: Element): HTMLElement | null => {
    const near = [text.nextElementSibling, text.parentElement?.nextElementSibling]
    for (const box of near) {
      // Not the post's media, poll or buttons row: a translation note is a line of words.
      if (
        !box ||
        box.matches(TEXT) ||
        box.querySelector('time, article, img, video, [role="group"], [data-testid="card.wrapper"]')
      ) {
        continue
      }
      const found = box.matches('button, [role="button"]')
        ? box
        : box.querySelector('button, [role="button"]')
      const label = found?.textContent?.trim() ?? ''
      if (
        found instanceof HTMLElement &&
        !found.closest('a[href]') &&
        !found.hasAttribute('data-forca-x-expanded') &&
        found.getAttribute('data-testid') !== 'tweet-text-show-more-link' &&
        label.length > 0 &&
        label.length <= 40
      ) {
        return found
      }
    }
    return null
  }
  for (const text of doc.querySelectorAll(TEXT)) {
    if (inQuote(text) || text.closest('form') || clamped(text)) {
      continue
    }
    const post = text.closest('article')
    const id =
      post?.closest('[data-href]')?.getAttribute('data-href') ??
      post?.querySelector('a[href*="/status/"]:has(time)')?.getAttribute('href') ??
      ''
    if (id === '' || done.has(id)) {
      continue
    }
    const control = controlAfter(text)
    if (!control) {
      continue
    }
    // The text's own language mark (the page's mark on <html> says nothing about the post).
    const langBox = text.closest('[lang]')
    const lang =
      langBox && langBox !== doc.documentElement
        ? (langBox.getAttribute('lang') ?? '').toLowerCase().split('-')[0]
        : ''
    const label = control.textContent?.trim().toLowerCase() ?? ''
    const translated = (lang !== '' && lang === pageLang) || /^(show|see|view) original/.test(label)
    if (translated) {
      done.add(id)
      control.click()
    }
  }
}
