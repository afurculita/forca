// Forca fork: the Hacker News theme's page part (fleet/plans/site-themes.md): folds replies deeper
// than a level behind a "N more replies" button, and marks the post's author in the comments. It
// goes to the page as source text with Function.prototype.toString, so it must stay
// self-contained: no imports, no classes, no named inner functions. Each run first undoes the last
// one, so running it again with new options, or with nothing on, leaves the page clean.

export type HackerNewsExtras = {
  /** Replies deeper than this fold; 0 folds nothing. */
  fold: number
  markPoster: boolean
  /** "{{count}} more replies", already translated. */
  more: string
  /** "Hide replies", already translated. */
  less: string
}

/** Returns how many reply groups it folded. */
export function hackerNewsExtrasInGuest(doc: Document, options: HackerNewsExtras): number {
  for (const button of Array.from(doc.querySelectorAll('button[data-forca-fold]'))) {
    button.remove()
  }
  for (const row of Array.from(doc.querySelectorAll('.forca-folded'))) {
    row.classList.remove('forca-folded')
  }
  for (const user of Array.from(doc.querySelectorAll('.forca-poster'))) {
    user.classList.remove('forca-poster')
  }
  const rows = Array.from(doc.querySelectorAll('tr.athing.comtr'))
  const depths = rows.map((row) => {
    const value = Number(row.querySelector('td.ind')?.getAttribute('indent') ?? '0')
    return Number.isFinite(value) && value > 0 ? value : 0
  })
  if (options.markPoster) {
    const poster = (doc.querySelector('.fatitem .hnuser')?.textContent ?? '').trim()
    if (poster) {
      for (const row of rows) {
        const user = row.querySelector('a.hnuser')
        if (user && (user.textContent ?? '').trim() === poster) {
          user.classList.add('forca-poster')
        }
      }
    }
  }
  if (options.fold <= 0) {
    return 0
  }
  let groups = 0
  for (let index = 0; index < rows.length; index++) {
    // A comment just above the fold line whose next row is below it starts a folded group.
    if (depths[index] !== options.fold - 1 || (depths[index + 1] ?? -1) < options.fold) {
      continue
    }
    const hidden: Element[] = []
    for (let next = index + 1; next < rows.length && depths[next] > depths[index]; next++) {
      hidden.push(rows[next])
    }
    for (const row of hidden) {
      row.classList.add('forca-folded')
    }
    const button = doc.createElement('button')
    button.type = 'button'
    button.setAttribute('data-forca-fold', '')
    button.textContent = `▸ ${options.more.replace('{{count}}', String(hidden.length))}`
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') === 'true'
      for (const row of hidden) {
        row.classList.toggle('forca-folded', open)
      }
      button.setAttribute('aria-expanded', open ? 'false' : 'true')
      button.textContent = open
        ? `▸ ${options.more.replace('{{count}}', String(hidden.length))}`
        : `▾ ${options.less}`
    })
    button.setAttribute('aria-expanded', 'false')
    const place = rows[index].querySelector('td.default') ?? rows[index].lastElementChild
    place?.appendChild(button)
    groups++
  }
  return groups
}
