// Forca fork: reads a Hacker News thread page for the page script (fleet/plans/hacker-news.md): the
// comment tree with depth, parent, size and what is new since the last visit, which comments start
// folded, and it remembers what was seen. Goes to the page as source text: self-contained.
import type { HnComment, HnFold, HnOptions, HnSeen } from './hn-guest-types'

export function readHackerNewsThread(
  doc: Document,
  seenByItem: Record<string, HnSeen>,
  options: HnOptions,
  load: (key: string) => unknown,
  save: (key: string, value: unknown) => void
): { item: string; comments: HnComment[]; folds: Map<number, HnFold>; visited: boolean } {
  const win = doc.defaultView ?? window
  const item = new URLSearchParams(win.location.search).get('id') ?? ''
  const isItem = win.location.pathname === '/item' && doc.querySelector('table.fatitem') !== null
  const rows = isItem ? Array.from(doc.querySelectorAll<HTMLElement>('tr.athing.comtr')) : []
  let seen = seenByItem[item]
  if (isItem && item && !seen) {
    const stored = load(`seen:${item}`)
    const ids = stored !== null && typeof stored === 'object' && 'ids' in stored ? stored.ids : null
    const prev = Array.isArray(ids) ? ids.map(String) : []
    seen = { prev, had: stored !== null }
    seenByItem[item] = seen
  }
  const before = new Set(seen?.prev ?? [])
  const comments: HnComment[] = []
  const lastAt: number[] = []
  for (const row of rows) {
    const raw = Number(row.querySelector('td.ind')?.getAttribute('indent') ?? '0')
    const depth = Number.isFinite(raw) && raw > 0 ? raw : 0
    // Hacker News dropped the hnuser class (2026): a name is the link to the user's page.
    const userLink = row.querySelector<HTMLElement>(
      '.comhead a.hnuser, .comhead a[href^="user?id="]'
    )
    const parent = depth > 0 ? (lastAt[depth - 1] ?? -1) : -1
    lastAt[depth] = comments.length
    lastAt.length = depth + 1
    comments.push({
      row,
      id: row.id,
      depth,
      user: (userLink?.textContent ?? '').trim(),
      userLink,
      body: row.querySelector<HTMLElement>('.commtext'),
      parent,
      size: 0,
      fresh: 0,
      isNew: seen?.had === true && !before.has(row.id)
    })
  }
  for (let index = comments.length - 1; index >= 0; index--) {
    const comment = comments[index]
    const up = comments[comment.parent]
    if (up) {
      up.size += comment.size + 1
      up.fresh += comment.fresh + (comment.isNew ? 1 : 0)
    }
  }
  if (isItem && item) {
    // Remember every comment shown now, and the count the lists compare against.
    const total = /(\d[\d,]*)\s+comment/.exec(
      doc.querySelector('.fatitem .subline, .fatitem .subtext')?.textContent ?? ''
    )
    const ids = Array.from(new Set([...before, ...comments.map((comment) => comment.id)]))
    save(`seen:${item}`, {
      at: Date.now(),
      count: total ? Number(total[1].replace(/,/g, '')) : comments.length,
      ids
    })
    const known = load('index')
    const index = (Array.isArray(known) ? known.map(String) : []).filter((id) => id !== item)
    index.push(item)
    for (const old of index.splice(0, Math.max(0, index.length - 400))) {
      win.localStorage.removeItem(`forca-hn:seen:${old}`)
      win.localStorage.removeItem(`forca-hn:fold:${old}`)
    }
    save('index', index)
  }

  // Folds: remembered per thread for the same fold setting, else from the page and the settings.
  const folds = new Map<number, HnFold>()
  const byId = new Map(comments.map((comment, index) => [comment.id, index]))
  const stored = load(`fold:${item}`)
  const savedFold =
    stored !== null && typeof stored === 'object' && 'fold' in stored ? stored.fold : null
  const savedIds =
    stored !== null && typeof stored === 'object' && 'ids' in stored ? stored.ids : null
  if (savedFold === options.fold && savedIds !== null && typeof savedIds === 'object') {
    for (const [id, fold] of Object.entries(savedIds)) {
      const index = byId.get(id)
      if (index !== undefined && (fold === 'all' || fold === 'replies')) {
        folds.set(index, fold)
      }
    }
  } else {
    comments.forEach((comment, index) => {
      if (comment.row.classList.contains('coll')) {
        folds.set(index, 'all')
      } else if (options.fold > 0 && comment.depth === options.fold - 1 && comment.size > 0) {
        folds.set(index, 'replies')
      } else if (
        options.tools.foldOld &&
        seen?.had &&
        comment.depth === 0 &&
        !comment.isNew &&
        comment.fresh === 0
      ) {
        folds.set(index, 'all')
      }
    })
  }
  return { item: isItem ? item : '', comments, folds, visited: seen?.had === true }
}
