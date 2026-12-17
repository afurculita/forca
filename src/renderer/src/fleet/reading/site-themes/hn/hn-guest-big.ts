// Forca fork: big Hacker News threads (fleet/plans/hacker-news.md, step 5). A thread map beside the
// page shows each top-level thread's size and new replies, and goes there on a click. Search inside
// the thread marks every match with the CSS Custom Highlight API (no change to the page's text) and
// steps through them. Each goes to the page as source text: self-contained.
import type { HnCtx } from './hn-guest-types'

export function hnMap(ctx: HnCtx): void {
  const { comments, doc, win } = ctx
  const tops = comments.flatMap((comment, index) => (comment.depth === 0 ? [index] : []))
  if (!ctx.tools.map || !ctx.rail || tops.length < 4) {
    return
  }
  const map = ctx.make('div', { 'data-forca-hn-map': '' })
  ctx.rail.appendChild(map)
  const total = comments.length
  const blocks = tops.map((index) => {
    const comment = comments[index]
    const block = doc.createElement('button')
    block.type = 'button'
    block.setAttribute('data-forca-map-block', '')
    // Share of the map's height by share of the comments, never thinner than a line.
    block.style.flexGrow = String((comment.size + 1) / total)
    block.title = ctx.say(comment.fresh > 0 ? 'mapBlockNew' : 'mapBlock', {
      user: comment.user,
      count: comment.size,
      fresh: comment.fresh
    })
    if (comment.fresh > 0 || comment.isNew) {
      block.setAttribute('data-fresh', '')
    }
    block.addEventListener('click', () => {
      ctx.reveal(index)
      ctx.setCurrent(index, false)
      comment.row.scrollIntoView({ block: 'start' })
    })
    map.appendChild(block)
    return block
  })
  let frame = 0
  const update = (): void => {
    frame = 0
    // The thread whose rows cross the top quarter of the window is the one being read.
    const line = win.innerHeight / 4
    let at = 0
    tops.forEach((index, order) => {
      if (comments[index].row.getBoundingClientRect().top <= line) {
        at = order
      }
    })
    blocks.forEach((block, order) => block.toggleAttribute('data-here', order === at))
  }
  ctx.on(win, 'scroll', () => {
    if (!frame) {
      frame = win.requestAnimationFrame(update)
    }
  })
  ctx.later(() => win.cancelAnimationFrame(frame))
  update()
}

export function hnSearch(ctx: HnCtx): void {
  const { comments, doc, win } = ctx
  const highlights = typeof CSS !== 'undefined' && 'highlights' in CSS ? CSS.highlights : null
  if (
    !ctx.tools.search ||
    !ctx.bar ||
    comments.length === 0 ||
    !highlights ||
    typeof Highlight === 'undefined'
  ) {
    return
  }
  const box = ctx.make('div', { 'data-forca-hn-search': '' })
  box.hidden = true
  const input = ctx.make('input', { type: 'search', placeholder: ctx.say('searchPlaceholder') })
  const count = ctx.make('span', { 'data-forca-search-count': '' })
  box.append(input, count)
  ctx.bar.appendChild(box)
  let hits: { index: number; range: Range }[] = []
  let at = -1
  const clear = (): void => {
    highlights.delete('forca-hn')
    highlights.delete('forca-hn-at')
  }
  ctx.later(clear)
  const show = (): void => {
    count.textContent =
      hits.length === 0 && input instanceof HTMLInputElement && input.value.trim()
        ? ctx.say('searchNone')
        : hits.length > 0
          ? ctx.say('searchCount', { at: Math.max(at, 0) + 1, count: hits.length })
          : ''
    highlights.set('forca-hn', new Highlight(...hits.map((hit) => hit.range)))
    const hit = hits[at]
    if (hit) {
      highlights.set('forca-hn-at', new Highlight(hit.range))
    } else {
      highlights.delete('forca-hn-at')
    }
  }
  const find = (): void => {
    const query = input instanceof HTMLInputElement ? input.value.trim().toLowerCase() : ''
    hits = []
    at = -1
    if (query.length >= 2) {
      comments.forEach((comment, index) => {
        if (!comment.body) {
          return
        }
        const walker = doc.createTreeWalker(comment.body, 4)
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const text = (node.nodeValue ?? '').toLowerCase()
          for (
            let from = text.indexOf(query);
            from >= 0;
            from = text.indexOf(query, from + query.length)
          ) {
            const range = doc.createRange()
            range.setStart(node, from)
            range.setEnd(node, from + query.length)
            hits.push({ index, range })
          }
        }
      })
    }
    show()
  }
  const go = (by: 1 | -1): void => {
    if (hits.length === 0) {
      return
    }
    at = (at + by + hits.length) % hits.length
    const hit = hits[at]
    ctx.reveal(hit.index)
    ctx.setCurrent(hit.index, false)
    hit.range.startContainer.parentElement?.scrollIntoView({ block: 'center' })
    show()
  }
  let timer = 0
  input.addEventListener('input', () => {
    win.clearTimeout(timer)
    timer = win.setTimeout(find, 150)
  })
  ctx.later(() => win.clearTimeout(timer))
  input.addEventListener('keydown', (event) => {
    // A word still being composed (Chinese, Japanese, Korean input) is not a search step.
    if (!(event instanceof KeyboardEvent) || event.isComposing || event.keyCode === 229) {
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      go(event.shiftKey ? -1 : 1)
    } else if (event.key === 'Escape') {
      box.hidden = true
      if (input instanceof HTMLInputElement) {
        input.value = ''
      }
      hits = []
      clear()
      count.textContent = ''
    }
  })
  ctx.openSearch = () => {
    box.hidden = false
    input.focus()
  }
  ctx.button(ctx.say('search'), () => ctx.openSearch?.(), '/')
}
