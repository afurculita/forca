// Forca fork: keys on a Hacker News thread (fleet/plans/hacker-news.md, step 3). j/k move through the
// comments shown, Shift moves by top-level thread, and ? lists the keys. They stay off while you
// type in a box or hold a modifier. Goes to the page as source text: self-contained.
import type { HnCtx } from './hn-guest-types'

export function hnKeys(ctx: HnCtx): void {
  const { comments, doc, win } = ctx
  if (!ctx.tools.keys || comments.length === 0) {
    return
  }
  const KEYS: [string, string][] = [
    ['j / k', 'keyNext'],
    ['J / K', 'keyThread'],
    ['p', 'keyParent'],
    ['Space', 'keyFold'],
    ['n', 'keyNew'],
    ['u', 'keyVote'],
    ['r', 'keyReply'],
    ['o', 'keyOpen'],
    ['a', 'keyBeside'],
    ['/', 'keySearch'],
    ['?', 'keyHelp']
  ]
  let help: HTMLElement | null = null
  const closeHelp = (): void => {
    help?.remove()
    help = null
  }
  const openHelp = (): void => {
    if (help) {
      closeHelp()
      return
    }
    help = ctx.make('div', { 'data-forca-hn-help': '' })
    help.appendChild(ctx.make('strong', {}, ctx.say('keysTitle')))
    for (const [key, word] of KEYS) {
      const line = ctx.make('div')
      line.appendChild(ctx.make('kbd', {}, key))
      line.append(` ${ctx.say(word)}`)
      help.appendChild(line)
    }
    help.addEventListener('click', closeHelp)
    doc.body.appendChild(help)
  }
  ctx.button('?', openHelp, ctx.say('keysTitle'))
  const step = (from: number, by: 1 | -1, top: boolean): number => {
    for (let index = from + by; index >= 0 && index < comments.length; index += by) {
      if (ctx.visible(index) && (!top || comments[index].depth === 0)) {
        return index
      }
    }
    return -1
  }
  // With nothing picked yet, start from the first comment on screen.
  const start = (): number => {
    if (ctx.current() >= 0) {
      return ctx.current()
    }
    const first = comments.findIndex(
      (comment, index) => ctx.visible(index) && comment.row.getBoundingClientRect().bottom > 0
    )
    // Nothing measured on screen (or a page not laid out yet): start at the top.
    return first !== -1 ? first - 1 : -1
  }
  const storyLink = (): string => {
    const href = doc.querySelector<HTMLAnchorElement>('.fatitem .titleline > a')?.href ?? ''
    return href && !href.includes('item?id=') ? href : ''
  }
  ctx.on(doc, 'keydown', (event) => {
    if (!(event instanceof KeyboardEvent) || event.metaKey || event.ctrlKey || event.altKey) {
      return
    }
    const target = event.target instanceof Element ? event.target : null
    if (
      target?.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')
    ) {
      return
    }
    const at = ctx.current()
    const row = comments[at]?.row
    let next = -1
    switch (event.key) {
      case 'j':
      case 'J':
        next = step(start(), 1, event.key === 'J')
        break
      case 'k':
      case 'K':
        next = step(at < 0 ? comments.length : at, -1, event.key === 'K')
        break
      case 'p':
        next = comments[at]?.parent ?? -1
        break
      case ' ':
      case 'Enter':
        if (at < 0) {
          return
        }
        ctx.toggle(at)
        break
      case 'n':
        ctx.nextNew()
        break
      case 'u':
        row?.querySelector<HTMLElement>('a[id^="up_"]:not(.nosee)')?.click()
        break
      case 'r':
        row?.querySelector<HTMLElement>('.reply a[href^="reply"]')?.click()
        break
      case 'o':
        if (storyLink()) {
          win.location.assign(storyLink())
        }
        break
      case 'a':
        if (storyLink() && ctx.tools.beside) {
          ctx.send('beside', { url: storyLink() })
        }
        break
      case '/':
        if (!ctx.openSearch) {
          return
        }
        ctx.openSearch()
        break
      case '?':
        openHelp()
        break
      case 'Escape':
        if (!help) {
          return
        }
        closeHelp()
        break
      default:
        return
    }
    event.preventDefault()
    if (next >= 0) {
      ctx.setCurrent(next, true)
    }
  })
  ctx.on(doc, 'click', (event) => {
    const target = event.target instanceof Element ? event.target : null
    const clicked = target?.closest('tr.athing.comtr')
    const index = clicked ? comments.findIndex((comment) => comment.row === clicked) : -1
    if (index >= 0) {
      ctx.setCurrent(index, false)
    }
  })
}
