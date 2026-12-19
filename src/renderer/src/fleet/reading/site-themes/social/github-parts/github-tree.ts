// Forca fork: a file tree on a repo's home page (fleet/plans/essential-sites.md, step 7, FOR-401),
// like Octotree. GitHub shows its own tree on file and folder pages but not on the home page; there
// Forca adds the same kind of tree on the left, filled from GitHub's own page data with the
// person's sign-in (`/<owner>/<repo>/tree/HEAD/<path>` answers JSON, read live on 2026-12-19).
// Folders open as they are clicked; the width and open folders are kept per repo in the page's own
// storage. Goes to the page as source text: self-contained.
import type { SocialPart } from '../social-types'

type TreeItem = { name: string; path: string; contentType: string }
type TreeWindow = Window & { __forcaGithubTree?: string }

export const githubTree: SocialPart = (doc, kit) => {
  const win: TreeWindow | null = doc.defaultView
  if (!win) {
    return
  }
  const root = doc.documentElement
  const old = doc.querySelector('[data-forca-gh-tree]')
  const parts = win.location.pathname.split('/').filter(Boolean)
  const home =
    parts.length === 2 &&
    !!doc.querySelector('[data-testid="repo-header-actions"]') &&
    !!doc.querySelector('#folders-and-files, [data-testid="directory-content"]')
  if (!kit.options.tools.fileTree || !home) {
    old?.remove()
    root.removeAttribute('data-forca-gh-tree')
    win.__forcaGithubTree = undefined
    return
  }
  const [owner, repo] = parts
  const key = `${owner}/${repo}`
  if (old && win.__forcaGithubTree === key) {
    return
  }
  old?.remove()
  win.__forcaGithubTree = key
  const storeKey = `forca-gh-tree:${key.toLowerCase()}`
  type Saved = { width: number; open: string[] }
  const load = (): Saved => {
    try {
      const value: unknown = JSON.parse(win.localStorage.getItem(storeKey) ?? 'null')
      if (value && typeof value === 'object' && 'width' in value && 'open' in value) {
        const width = typeof value.width === 'number' ? value.width : 260
        const open = Array.isArray(value.open)
          ? value.open.filter((p): p is string => typeof p === 'string')
          : []
        return { width: Math.min(560, Math.max(180, width)), open }
      }
    } catch {
      // Nothing kept yet.
    }
    return { width: 260, open: [] }
  }
  const saved = load()
  const save = (): void => {
    try {
      win.localStorage.setItem(storeKey, JSON.stringify(saved))
    } catch {
      // Storage full or blocked: the tree still works.
    }
  }
  const nav = doc.createElement('nav')
  nav.setAttribute('data-forca-gh-tree', key)
  nav.setAttribute('aria-label', key)
  const head = doc.createElement('a')
  head.className = 'forca-gh-tree-head'
  head.href = `/${owner}/${repo}`
  head.textContent = repo
  const list = doc.createElement('ul')
  const grip = doc.createElement('div')
  grip.className = 'forca-gh-tree-grip'
  nav.append(head, list, grip)
  const setWidth = (width: number): void => {
    root.style.setProperty('--forca-gh-tree-w', `${width}px`)
  }
  setWidth(saved.width)
  root.setAttribute('data-forca-gh-tree', '')
  doc.body.append(nav)
  kit.onUndo(() => {
    nav.remove()
    root.removeAttribute('data-forca-gh-tree')
    root.style.removeProperty('--forca-gh-tree-w')
    win.__forcaGithubTree = undefined
  })

  // The tree starts under GitHub's header and stays in view as the page scrolls.
  const place = (): void => {
    const content = doc.querySelector('#repos-split-pane-content') ?? doc.querySelector('main')
    const top = content ? content.getBoundingClientRect().top : 0
    nav.style.top = `${Math.max(0, top)}px`
  }
  place()
  kit.listen(win, 'scroll', place)
  kit.listen(win, 'resize', place)

  const enc = (path: string): string => path.split('/').map(encodeURIComponent).join('/')
  const fetchDir = async (path: string): Promise<TreeItem[]> => {
    const url = `/${owner}/${repo}/tree/HEAD${path ? `/${enc(path)}` : ''}`
    const response = await win.fetch(url, { headers: { Accept: 'application/json' } })
    const data: unknown = await response.json()
    const field = (value: unknown, name: string): unknown =>
      value && typeof value === 'object' && name in value ? Reflect.get(value, name) : undefined
    const items = field(field(field(field(data, 'payload'), 'codeViewTreeRoute'), 'tree'), 'items')
    return Array.isArray(items)
      ? items.filter(
          (item): item is TreeItem =>
            !!item &&
            typeof item === 'object' &&
            typeof item.name === 'string' &&
            typeof item.path === 'string' &&
            typeof item.contentType === 'string'
        )
      : []
  }
  const fill = async (into: HTMLUListElement, path: string): Promise<void> => {
    let items: TreeItem[]
    try {
      items = await fetchDir(path)
    } catch {
      return
    }
    into.replaceChildren()
    for (const item of items) {
      const li = doc.createElement('li')
      const folder = item.contentType === 'directory'
      const row = doc.createElement(folder ? 'button' : 'a')
      row.className = 'forca-gh-tree-row'
      row.textContent = `${folder ? '▸ ' : ''}${item.name}`
      row.title = item.path
      li.append(row)
      if (row instanceof HTMLAnchorElement) {
        row.href = `/${owner}/${repo}/blob/HEAD/${enc(item.path)}`
      } else {
        row.type = 'button'
        const sub = doc.createElement('ul')
        li.append(sub)
        const toggle = (open: boolean): void => {
          row.textContent = `${open ? '▾ ' : '▸ '}${item.name}`
          sub.hidden = !open
          if (open && sub.childElementCount === 0) {
            void fill(sub, item.path)
          }
        }
        toggle(saved.open.includes(item.path))
        row.addEventListener('click', () => {
          const open = sub.hidden !== false
          toggle(open)
          saved.open = open
            ? [...saved.open, item.path].slice(-60)
            : saved.open.filter((p) => p !== item.path && !p.startsWith(`${item.path}/`))
          save()
        })
      }
      into.append(li)
    }
  }
  void fill(list, '')

  // Drag the right edge to change the width.
  grip.addEventListener('pointerdown', (event) => {
    event.preventDefault()
    grip.setPointerCapture(event.pointerId)
    const move = (e: PointerEvent): void => {
      saved.width = Math.min(560, Math.max(180, Math.round(e.clientX)))
      setWidth(saved.width)
    }
    const up = (): void => {
      grip.removeEventListener('pointermove', move)
      grip.removeEventListener('pointerup', up)
      save()
    }
    grip.addEventListener('pointermove', move)
    grip.addEventListener('pointerup', up)
  })
}
