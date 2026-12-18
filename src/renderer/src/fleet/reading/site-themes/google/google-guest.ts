// Forca fork: the Google Search tools in the page (fleet/plans/essential-sites.md, step 3,
// LOCAL-397). Keys move between results (j/k, arrows once a result is picked), Enter opens,
// Cmd+Enter opens in a background tab, x hides the result's site, space peeks at it in a split.
// A × on each result hides its site, with Undo in place. The page stays as Google serves it.
// Goes to the page as source text: self-contained, no imports or outside names. The results
// come from findGoogleResults (google-results.ts), handed in as `find`.
import type { GoogleOptions, GoogleResult } from './google-guest-types'

type GoogleWindow = Window & {
  __forcaGoogleUndo?: () => void
  __forcaGoogleRecent?: string[]
}

export function googleInGuest(
  doc: Document,
  options: GoogleOptions,
  find: (root: HTMLElement, base: string) => GoogleResult[]
): number {
  const win: GoogleWindow | null = doc.defaultView
  if (!win) {
    return 0
  }
  win.__forcaGoogleUndo?.()
  win.__forcaGoogleUndo = undefined
  const root = doc.getElementById('search')
  if (options.off || !win.location.pathname.startsWith('/search') || !root) {
    return 0
  }
  const send = (message: Record<string, string>): void => {
    console.log(`forca-google:${JSON.stringify(message)}`)
  }
  const fill = (text: string, values: Record<string, string>): string =>
    text.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => values[key] ?? '')

  const hidden = new Set(options.hidden)
  const isHidden = (site: string): boolean => {
    for (const entry of hidden) {
      if (site === entry || site.endsWith(`.${entry}`)) {
        return true
      }
    }
    return false
  }

  const results = find(root, win.location.href)
  if (results.length === 0) {
    return 0
  }

  const added: Element[] = []
  const marked: Element[] = []
  const mark = (el: Element, name: string): void => {
    el.setAttribute(name, '')
    marked.push(el)
  }
  const make = (tag: string, attr: string, text = ''): HTMLElement => {
    const el = doc.createElement(tag)
    el.setAttribute(attr, '')
    el.textContent = text
    return el
  }
  const recent = win.__forcaGoogleRecent ?? []
  win.__forcaGoogleRecent = recent
  let focused = -1
  let peeking = false

  const visible = (): GoogleResult[] =>
    results.filter((r) => !r.box.hasAttribute('data-forca-g-hidden'))
  const clearView = (): void => {
    for (const el of added.splice(0)) {
      el.remove()
    }
    for (const el of marked.splice(0)) {
      for (const name of ['data-forca-g-result', 'data-forca-g-hidden', 'data-forca-g-focus']) {
        el.removeAttribute(name)
      }
    }
    root.removeAttribute('data-forca-g-show-hidden')
  }
  const hide = (site: string): void => {
    hidden.add(site)
    if (!recent.includes(site)) {
      recent.push(site)
    }
    send({ type: 'hide', site })
    render()
  }
  const unhide = (site: string): void => {
    hidden.delete(site)
    if (recent.includes(site)) {
      recent.splice(recent.indexOf(site), 1)
    }
    send({ type: 'unhide', site })
    render()
  }
  const render = (): void => {
    const keep = focused >= 0 ? visible()[focused]?.box : undefined
    clearView()
    let hiddenCount = 0
    const undoShown = new Set<string>()
    for (const result of results) {
      mark(result.box, 'data-forca-g-result')
      if (!isHidden(result.site)) {
        if (options.tools.hideSites && result.site) {
          const x = make('button', 'data-forca-g-x', '×')
          x.setAttribute('type', 'button')
          x.setAttribute('title', fill(options.words.hideSite, { site: result.site }))
          x.setAttribute('aria-label', fill(options.words.hideSite, { site: result.site }))
          x.addEventListener('click', (event) => {
            event.preventDefault()
            event.stopPropagation()
            hide(result.site)
          })
          result.box.append(x)
          added.push(x)
        }
        continue
      }
      mark(result.box, 'data-forca-g-hidden')
      const entry = [...hidden].find((h) => result.site === h || result.site.endsWith(`.${h}`))
      if (entry && recent.includes(entry) && !undoShown.has(entry)) {
        // Just hidden: one line in its place, with Undo.
        undoShown.add(entry)
        const line = make(
          'div',
          'data-forca-g-line',
          `${fill(options.words.hid, { site: entry })} · `
        )
        const undo = make('button', 'data-forca-g-undo', options.words.undo)
        undo.setAttribute('type', 'button')
        undo.addEventListener('click', () => unhide(entry))
        line.append(undo)
        result.box.before(line)
        added.push(line)
      } else {
        hiddenCount++
      }
    }
    if (hiddenCount > 0) {
      const line = make(
        'div',
        'data-forca-g-line',
        `${fill(options.words.hiddenCount, { count: String(hiddenCount) })} · `
      )
      const show = make('button', 'data-forca-g-show', options.words.show)
      show.setAttribute('type', 'button')
      show.addEventListener('click', () => {
        root.setAttribute('data-forca-g-show-hidden', '')
        line.remove()
      })
      line.append(show)
      root.append(line)
      added.push(line)
    }
    const list = visible()
    focused = keep ? list.findIndex((r) => r.box === keep) : -1
    if (focused >= 0) {
      mark(list[focused].box, 'data-forca-g-focus')
    }
  }

  const focus = (index: number): void => {
    const list = visible()
    if (list.length === 0) {
      return
    }
    for (const r of results) {
      r.box.removeAttribute('data-forca-g-focus')
    }
    focused = Math.max(0, Math.min(list.length - 1, index))
    const box = list[focused].box
    mark(box, 'data-forca-g-focus')
    box.scrollIntoView({ block: 'nearest' })
    if (peeking) {
      send({ type: 'peek', url: list[focused].url })
    }
  }
  const typing = (target: EventTarget | null): boolean => {
    const el = target instanceof HTMLElement ? target : null
    return Boolean(
      el &&
      (el.isContentEditable ||
        /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) ||
        el.closest('[contenteditable=""], [contenteditable="true"], [role="combobox"]'))
    )
  }
  const onKey = (event: KeyboardEvent): void => {
    if (!options.tools.keys || event.defaultPrevented || event.altKey || event.ctrlKey) {
      return
    }
    if (typing(event.target)) {
      return
    }
    const list = visible()
    const current = focused >= 0 ? list[focused] : undefined
    const key = event.key
    let handled = true
    if (event.metaKey) {
      handled = key === 'Enter' && current !== undefined
      if (handled && current) {
        send({ type: 'background', url: current.url })
      }
    } else if (key === 'j' || (key === 'ArrowDown' && current)) {
      focus(focused + 1)
    } else if (key === 'k' || (key === 'ArrowUp' && current)) {
      focus(focused < 0 ? 0 : focused - 1)
    } else if (key === 'Enter' && current) {
      if (peeking) {
        peeking = false
        send({ type: 'peek-keep' })
      } else {
        current.link.click()
      }
    } else if (key === 'x' && current?.site && options.tools.hideSites) {
      hide(current.site)
    } else if (key === ' ' && current && options.tools.peek) {
      peeking = true
      send({ type: 'peek', url: current.url })
    } else if (key === 'Escape' && (peeking || current)) {
      if (peeking) {
        peeking = false
        send({ type: 'peek-close' })
      } else {
        current?.box.removeAttribute('data-forca-g-focus')
        focused = -1
      }
    } else {
      handled = false
    }
    if (handled) {
      event.preventDefault()
      event.stopPropagation()
    }
  }
  // ⌥-click peeks too (Chromium would download the link otherwise).
  const onClick = (event: MouseEvent): void => {
    if (!options.tools.peek || !event.altKey || event.button !== 0) {
      return
    }
    const target = event.target
    const result = target instanceof Node ? results.find((r) => r.box.contains(target)) : undefined
    if (!result || isHidden(result.site)) {
      return
    }
    event.preventDefault()
    event.stopPropagation()
    // Focus sends the peek while peeking.
    peeking = true
    focus(visible().indexOf(result))
  }

  render()
  doc.addEventListener('keydown', onKey, true)
  doc.addEventListener('click', onClick, true)
  win.__forcaGoogleUndo = () => {
    doc.removeEventListener('keydown', onKey, true)
    doc.removeEventListener('click', onClick, true)
    clearView()
    for (const el of marked.splice(0)) {
      el.removeAttribute('data-forca-g-focus')
    }
  }
  return results.length
}
