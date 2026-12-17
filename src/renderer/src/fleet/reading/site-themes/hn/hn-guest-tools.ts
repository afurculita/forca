// Forca fork: Hacker News page tools for structure (fleet/plans/hacker-news.md, step 1): folding from
// the depth lines, the [–] link and the toolbar, and the marks on comments (top-level threads, the
// poster, you, new comments, `code`). Each goes to the page as source text: self-contained.
import type { HnCtx } from './hn-guest-types'

/** Folding by hand: a click on a depth line folds that level's comment; toolbar buttons. */
export function hnFoldTools(ctx: HnCtx): void {
  const { comments, doc } = ctx
  if (comments.length === 0) {
    return
  }
  const indexOf = (row: Element | null): number =>
    row ? comments.findIndex((comment) => comment.row === row) : -1
  // Hacker News's [–] folds the Forca way: no server request, remembered with the rest.
  ctx.on(
    doc,
    'click',
    (event) => {
      const target = event.target instanceof Element ? event.target : null
      const togg = target?.closest('a.togg')
      if (togg) {
        const index = indexOf(togg.closest('tr.athing.comtr'))
        if (index >= 0) {
          event.preventDefault()
          event.stopPropagation()
          ctx.toggle(index)
        }
        return
      }
      const indent = ctx.tools.lines ? target?.closest('td.ind') : null
      if (!indent || !(event instanceof MouseEvent)) {
        return
      }
      // The cell is 40px a level: the click's level picks which comment above folds.
      const level = Math.floor((event.clientX - indent.getBoundingClientRect().left) / 40)
      let index = indexOf(indent.closest('tr.athing.comtr'))
      while (index >= 0 && comments[index].depth > level) {
        index = comments[index].parent
      }
      if (index >= 0) {
        ctx.setFold(index, 'all')
        ctx.setCurrent(index, true)
      }
    },
    true
  )
  const fresh = comments.filter((comment) => comment.isNew).length
  if (ctx.bar) {
    const count = ctx.make(
      'div',
      { 'data-forca-hn-count': '' },
      fresh > 0
        ? ctx.say('countNew', { count: comments.length, fresh })
        : ctx.say('count', { count: comments.length })
    )
    ctx.bar.appendChild(count)
  }
  if (fresh > 0) {
    ctx.button(ctx.say('nextNew'), () => ctx.nextNew(), 'n')
  }
  ctx.button(ctx.say('foldAll'), () => {
    const next = new Map<number, 'all' | 'replies'>()
    comments.forEach((comment, index) => {
      if (comment.depth === 0) {
        next.set(index, 'all')
      }
    })
    ctx.setFolds(next)
  })
  ctx.button(ctx.say('topOnly'), () => {
    const next = new Map<number, 'all' | 'replies'>()
    comments.forEach((comment, index) => {
      if (comment.depth === 0 && comment.size > 0) {
        next.set(index, 'replies')
      }
    })
    ctx.setFolds(next)
  })
  ctx.button(ctx.say('unfoldAll'), () => ctx.setFolds(new Map()))
}

/** Marks: top-level threads, the poster, you, new comments, and `code` in backticks. */
export function hnMarks(ctx: HnCtx): void {
  const { comments, doc } = ctx
  const poster = (
    doc.querySelector('.fatitem .hnuser, .fatitem .subline a[href^="user?id="]')?.textContent ?? ''
  ).trim()
  const me = (doc.querySelector('#me')?.textContent ?? '').trim()
  for (const comment of comments) {
    if (comment.depth === 0) {
      ctx.mark(comment.row, 'forca-top')
    }
    if (comment.userLink && ctx.options.markPoster && poster && comment.user === poster) {
      ctx.mark(comment.userLink, 'forca-poster')
    }
    if (comment.userLink && me && comment.user === me) {
      ctx.mark(comment.userLink, 'forca-you')
    }
    if (comment.isNew && ctx.tools.newMarks) {
      ctx.mark(comment.row, 'forca-new')
      const badge = ctx.make('span', { 'data-forca-new': '' }, ctx.say('newBadge'))
      comment.userLink?.after(badge)
    }
    if (!ctx.tools.code || !comment.body || !comment.body.textContent?.includes('`')) {
      continue
    }
    const walker = doc.createTreeWalker(comment.body, 4)
    const texts: Text[] = []
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node instanceof Text && !node.parentElement?.closest('pre, code, a')) {
        texts.push(node)
      }
    }
    for (const text of texts) {
      const value = text.nodeValue ?? ''
      const pattern = /`([^`\n]+)`/g
      if (!pattern.test(value)) {
        continue
      }
      pattern.lastIndex = 0
      const wrap = doc.createElement('span')
      wrap.setAttribute('data-forca-code', '')
      let at = 0
      for (let found = pattern.exec(value); found; found = pattern.exec(value)) {
        wrap.append(value.slice(at, found.index))
        const code = doc.createElement('code')
        code.textContent = found[1]
        wrap.append(code)
        at = found.index + found[0].length
      }
      wrap.append(value.slice(at))
      text.replaceWith(wrap)
      ctx.later(() => wrap.replaceWith(text))
    }
  }
}
