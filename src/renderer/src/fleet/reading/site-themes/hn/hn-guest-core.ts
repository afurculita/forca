// Forca fork: the core of the Hacker News page script (fleet/plans/hacker-news.md). It reads the
// comment tree, remembers what was seen and what was folded, owns folding and the toolbar, and runs
// each tool script with that shared context. It goes to the page as source text, so it must stay
// self-contained: no imports, no classes. Each run first undoes the last one.
import type { HnCtx, HnFeature, HnFold, HnOptions, HnSeen } from './hn-guest-types'
import type { readHackerNewsThread } from './hn-guest-read'

type HnState = {
  undo: () => void
  /** Per thread: the ids seen before this page loaded, and whether there was a visit at all. */
  seen: Record<string, HnSeen>
  unload?: () => void
}

/** Returns how many comments it found. */
export function hackerNewsInGuest(
  doc: Document,
  options: HnOptions,
  features: HnFeature[],
  again: () => void,
  read: typeof readHackerNewsThread
): number {
  const win = doc.defaultView
  if (!win) {
    return 0
  }
  // The last run's state lives on the page's window, where the next run finds it.
  const isState = (value: unknown): value is HnState =>
    typeof value === 'object' && value !== null && 'undo' in value && 'seen' in value
  const existing: unknown = Reflect.get(win, '__forcaHn')
  const state: HnState = isState(existing) ? existing : { undo: () => undefined, seen: {} }
  Reflect.set(win, '__forcaHn', state)
  state.undo()
  const undos: (() => void)[] = []
  state.undo = () => {
    for (const undo of undos.splice(0).toReversed()) {
      try {
        undo()
      } catch {
        // The page changed under it; nothing left to undo.
      }
    }
  }
  if (options.off || !options.tools.loadAll) {
    state.unload?.()
  }
  if (options.off) {
    return 0
  }
  const later = (undo: () => void): void => {
    undos.push(undo)
  }
  const on: HnCtx['on'] = (target, type, listener, capture = false) => {
    target.addEventListener(type, listener, capture)
    later(() => target.removeEventListener(type, listener, capture))
  }
  const make: HnCtx['make'] = (tag, attrs = {}, text = '') => {
    const node = doc.createElement(tag)
    for (const [name, value] of Object.entries(attrs)) {
      node.setAttribute(name, value)
    }
    if (text) {
      node.textContent = text
    }
    later(() => node.remove())
    return node
  }
  const mark: HnCtx['mark'] = (node, name) => {
    if (!node.classList.contains(name)) {
      node.classList.add(name)
      later(() => node.classList.remove(name))
    }
  }
  const load: HnCtx['load'] = (key) => {
    try {
      const raw = win.localStorage.getItem(`forca-hn:${key}`)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  }
  const save: HnCtx['save'] = (key, value) => {
    try {
      win.localStorage.setItem(`forca-hn:${key}`, JSON.stringify(value))
    } catch {
      // Storage full or blocked: the page works without memory.
    }
  }
  const say: HnCtx['say'] = (key, vars = {}) =>
    Object.entries(vars).reduce(
      (text, [name, value]) => text.split(`{{${name}}}`).join(String(value)),
      options.words[key] ?? key
    )

  const thread = read(doc, state.seen, options, load, save)
  const { item, comments, folds } = thread
  // Hacker News's own folding steps aside: one way to fold, and no request to the server per fold.
  for (const comment of comments) {
    for (const name of ['coll', 'noshow']) {
      if (comment.row.classList.contains(name)) {
        comment.row.classList.remove(name)
        later(() => comment.row.classList.add(name))
      }
    }
  }
  const sums: HTMLElement[] = []
  later(() => {
    for (const comment of comments) {
      comment.row.classList.remove('forca-hide', 'forca-shut', 'forca-current')
    }
  })
  later(() => {
    for (const sum of sums.splice(0)) {
      sum.remove()
    }
  })
  const afterRefresh: (() => void)[] = []
  const refresh = (): void => {
    for (const sum of sums.splice(0)) {
      sum.remove()
    }
    let hideDeeper = Number.POSITIVE_INFINITY
    comments.forEach((comment, index) => {
      const hidden = comment.depth > hideDeeper
      if (!hidden) {
        hideDeeper = Number.POSITIVE_INFINITY
      }
      const fold = hidden ? undefined : folds.get(index)
      comment.row.classList.toggle('forca-hide', hidden)
      comment.row.classList.toggle('forca-shut', fold === 'all')
      if (!fold) {
        return
      }
      hideDeeper = comment.depth
      const words =
        comment.size === 0
          ? say('foldedSelf')
          : comment.fresh > 0
            ? say('foldedNew', { count: comment.size, fresh: comment.fresh })
            : say('folded', { count: comment.size })
      const sum = doc.createElement(fold === 'all' ? 'span' : 'button')
      sum.setAttribute('data-forca-sum', fold)
      sum.textContent = fold === 'all' ? ` · ${words}` : `▸ ${words}`
      if (fold === 'replies') {
        sum.setAttribute('type', 'button')
        sum.addEventListener('click', () => setFold(index, null))
        ;(comment.row.querySelector('td.default') ?? comment.row).appendChild(sum)
      } else {
        comment.row.querySelector('.comhead')?.appendChild(sum)
      }
      sums.push(sum)
    })
    for (const run of afterRefresh) {
      run()
    }
  }
  const persist = (): void => {
    const ids: Record<string, HnFold> = {}
    for (const [index, fold] of folds) {
      ids[comments[index].id] = fold
    }
    save(`fold:${item}`, { fold: options.fold, ids })
  }
  const setFolds = (next: Map<number, HnFold>): void => {
    folds.clear()
    for (const [index, fold] of next) {
      folds.set(index, fold)
    }
    persist()
    refresh()
  }
  const setFold = (index: number, fold: HnFold | null): void => {
    if (fold) {
      folds.set(index, fold)
    } else {
      folds.delete(index)
    }
    persist()
    refresh()
  }
  let current = -1
  const visible = (index: number): boolean =>
    !!comments[index] && !comments[index].row.classList.contains('forca-hide')
  const setCurrent = (index: number, scroll: boolean): void => {
    comments[current]?.row.classList.remove('forca-current')
    current = index
    const row = comments[index]?.row
    if (!row) {
      return
    }
    row.classList.add('forca-current')
    if (scroll) {
      const box = row.getBoundingClientRect()
      const inView = box.top >= 48 && box.bottom <= win.innerHeight - 24
      if (!inView) {
        row.scrollIntoView({ block: box.height > win.innerHeight * 0.6 ? 'start' : 'center' })
      }
    }
  }
  const reveal = (index: number): void => {
    let changed = false
    for (let up = comments[index]?.parent ?? -1; up >= 0; up = comments[up].parent) {
      changed = folds.delete(up) || changed
    }
    if (folds.get(index) === 'all') {
      changed = folds.delete(index) || changed
    }
    if (changed) {
      persist()
      refresh()
    }
  }

  let rail: HTMLElement | null = null
  let bar: HTMLElement | null = null
  if (comments.length > 0 && doc.body) {
    rail = make('div', { 'data-forca-hn-rail': '' })
    bar = make('div', { 'data-forca-hn-bar': '' })
    rail.appendChild(bar)
    doc.body.appendChild(rail)
  }
  const button: HnCtx['button'] = (label, onClick, title) => {
    if (!bar) {
      return null
    }
    const node = make('button', { type: 'button', 'data-forca-hn-button': '' }, label)
    if (title) {
      node.title = title
    }
    node.addEventListener('click', onClick)
    bar.appendChild(node)
    return node
  }
  const ctx: HnCtx = {
    doc,
    win,
    options,
    tools: options.tools,
    item,
    comments,
    visited: thread.visited,
    again,
    later,
    on,
    make,
    mark,
    load,
    save,
    say,
    send: (type, data) => console.info(`forca-hn:${JSON.stringify({ ...data, type })}`),
    bar,
    rail,
    button,
    folds,
    setFold,
    setFolds,
    toggle: (index) => setFold(index, folds.has(index) ? null : 'all'),
    reveal,
    visible,
    current: () => current,
    setCurrent,
    nextNew: () => {
      const start = current
      for (let step = 1; step <= comments.length; step++) {
        const index = (start + step) % comments.length
        if (comments[index].isNew) {
          reveal(index)
          setCurrent(index, true)
          return
        }
      }
    },
    afterRefresh,
    openSearch: null
  }
  for (const feature of features) {
    try {
      feature(ctx)
    } catch {
      // One tool failing on odd markup leaves the others working.
    }
  }
  refresh()
  return comments.length
}
