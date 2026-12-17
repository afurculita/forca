// Forca fork: Hacker News page tools that reach past one page (fleet/plans/hacker-news.md, steps 5
// to 7): the "More" pages of a long thread load into the one page; story lists show new comments
// since your visit and dim the stories you read; the article opens beside the comments; reply and
// edit boxes open under the comment. Each goes to the page as source text: self-contained.
import type { HnCtx } from './hn-guest-types'

type HnLoadState = { busy: boolean; done: boolean; rows: Element[]; hidden: HTMLElement | null }

export function hnLoadAll(ctx: HnCtx): void {
  const { doc } = ctx
  if (!ctx.tools.loadAll || !ctx.item) {
    return
  }
  const isLoadState = (value: unknown): value is HnLoadState =>
    typeof value === 'object' && value !== null && 'rows' in value && 'busy' in value
  const known: unknown = Reflect.get(ctx.win, '__forcaHnLoad')
  const state: HnLoadState = isLoadState(known)
    ? known
    : { busy: false, done: false, rows: [], hidden: null }
  Reflect.set(ctx.win, '__forcaHnLoad', state)
  const more = doc.querySelector<HTMLAnchorElement>('a.morelink')
  const tbody = doc.querySelector('table.comment-tree > tbody')
  if (state.busy || state.done || !more || !tbody) {
    return
  }
  state.busy = true
  // Only the link: the row around it can be the whole page's layout table.
  state.hidden = more
  state.hidden.style.display = 'none'
  const note = ctx.make('div', { 'data-forca-hn-count': '' }, ctx.say('loadingMore'))
  ctx.bar?.appendChild(note)
  // The core calls this when loading all pages turns off, or the theme comes out.
  const core: unknown = Reflect.get(ctx.win, '__forcaHn')
  if (typeof core === 'object' && core !== null) {
    Reflect.set(core, 'unload', () => {
      for (const row of state.rows.splice(0)) {
        row.remove()
      }
      if (state.hidden) {
        state.hidden.style.display = ''
      }
      Reflect.set(ctx.win, '__forcaHnLoad', undefined)
    })
  }
  const load = (href: string, pages: number): Promise<void> =>
    ctx.win
      .fetch(href, { credentials: 'same-origin' })
      .then((response) => response.text())
      .then((html) => {
        const page = new DOMParser().parseFromString(html, 'text/html')
        for (const row of Array.from(page.querySelectorAll('tr.athing.comtr'))) {
          if (row.id && !doc.getElementById(row.id)) {
            const copy = doc.importNode(row, true)
            tbody.appendChild(copy)
            state.rows.push(copy)
          }
        }
        const next = page.querySelector('a.morelink')?.getAttribute('href')
        return next && pages < 20 ? load(next, pages + 1) : undefined
      })
  void load(more.href, 1)
    .catch(() => undefined)
    .then(() => {
      state.busy = false
      state.done = true
      ctx.again()
    })
}

export function hnLists(ctx: HnCtx): void {
  const { doc } = ctx
  if (ctx.item) {
    const href = doc.querySelector<HTMLAnchorElement>('.fatitem .titleline > a')?.href ?? ''
    if (ctx.tools.beside && href && !href.includes('item?id=')) {
      ctx.button(ctx.say('beside'), () => ctx.send('beside', { url: href }), 'a')
    }
    return
  }
  if (!ctx.tools.lists) {
    return
  }
  for (const row of Array.from(doc.querySelectorAll<HTMLElement>('tr.athing.submission'))) {
    const seen = ctx.load(`seen:${row.id}`)
    if (seen === null || typeof seen !== 'object') {
      continue
    }
    const seenCount = 'count' in seen && typeof seen.count === 'number' ? seen.count : null
    ctx.mark(row, 'forca-visited')
    const links = Array.from(
      row.nextElementSibling?.querySelectorAll(`a[href="item?id=${row.id}"]`) ?? []
    )
    const link = links.at(-1)
    const count = Number(
      /(\d[\d,]*)\s*comment/.exec(link?.textContent ?? '')?.[1]?.replace(/,/g, '') ?? 0
    )
    const fresh = count - (seenCount ?? count)
    if (link && fresh > 0) {
      link.after(
        ctx.make(
          'span',
          { 'data-forca-newcount': '' },
          ` · ${ctx.say('newCount', { count: fresh })}`
        )
      )
    }
  }
}

export function hnReply(ctx: HnCtx): void {
  const { doc, win } = ctx
  if (!ctx.tools.reply || !ctx.item) {
    return
  }
  ctx.on(
    doc,
    'click',
    (event) => {
      const target = event.target instanceof Element ? event.target : null
      const link = target?.closest<HTMLAnchorElement>('a[href^="reply?id="], a[href^="edit?id="]')
      const row = link?.closest('tr.athing.comtr')
      if (
        !link ||
        !row ||
        !(event instanceof MouseEvent) ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey
      ) {
        return
      }
      event.preventDefault()
      event.stopPropagation()
      const open = row.querySelector('[data-forca-hn-reply]')
      if (open) {
        open.remove()
        return
      }
      void win
        .fetch(link.href, { credentials: 'same-origin' })
        .then((response) => response.text())
        .then((html) => {
          const page = new DOMParser().parseFromString(html, 'text/html')
          const form = page.querySelector('form[action="comment"], form[action="xedit"]')
          if (!form) {
            // Signed out, or a page we do not know: Hacker News's own page takes over.
            win.location.assign(link.href)
            return
          }
          const box = ctx.make('div', { 'data-forca-hn-reply': '' })
          box.appendChild(doc.importNode(form, true))
          const cancel = doc.createElement('button')
          cancel.type = 'button'
          cancel.textContent = ctx.say('cancel')
          cancel.addEventListener('click', () => box.remove())
          box.querySelector('form')?.appendChild(cancel)
          ;(row.querySelector('td.default') ?? row).appendChild(box)
          box.querySelector('textarea')?.focus()
        })
        .catch(() => win.location.assign(link.href))
    },
    true
  )
}
