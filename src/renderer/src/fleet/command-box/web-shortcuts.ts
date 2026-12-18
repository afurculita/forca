// Forca fork (fleet/plans/command-box.md, step 1): the web keywords the command box knows.
// Typing a keyword and a space ("gh react") searches that site. Built-in shortcuts can be edited
// and hidden but not deleted; the user's own can be deleted. A shortcut can belong to one space.

/** Where a search result opens: a normal page, the video panel, or reading mode. */
export type WebShortcutOpensIn = 'page' | 'video' | 'reading'

export const WEB_SHORTCUT_OPENS_IN: readonly WebShortcutOpensIn[] = ['page', 'video', 'reading']

export type WebShortcut = {
  id: string
  /** What you type before the space. Lowercase, no spaces, never starts with a sigil. */
  keyword: string
  name: string
  /** The search address. `%s` is replaced by the typed words. */
  url: string
  opensIn: WebShortcutOpensIn
  builtIn: boolean
  hidden: boolean
  /** Only in this space; null means every space. */
  spaceId: string | null
}

export const QUERY_SLOT = '%s'

/** Characters that start a command box mode, so a keyword may not begin with them. */
export const COMMAND_BOX_SIGILS = ['/', '@', '#', '!', '='] as const

const builtIn = (
  id: string,
  keyword: string,
  name: string,
  url: string,
  opensIn: WebShortcutOpensIn = 'page'
): WebShortcut => ({ id, keyword, name, url, opensIn, builtIn: true, hidden: false, spaceId: null })

export const DEFAULT_WEB_SHORTCUTS: readonly WebShortcut[] = [
  builtIn('google', 'g', 'Google', 'https://www.google.com/search?q=%s'),
  builtIn('github', 'gh', 'GitHub', 'https://github.com/search?q=%s'),
  builtIn('youtube', 'yt', 'YouTube', 'https://www.youtube.com/results?search_query=%s', 'video'),
  builtIn(
    'wikipedia',
    'w',
    'Wikipedia',
    'https://en.wikipedia.org/w/index.php?search=%s',
    'reading'
  ),
  builtIn('npm', 'npm', 'npm', 'https://www.npmjs.com/search?q=%s'),
  builtIn('mdn', 'mdn', 'MDN', 'https://developer.mozilla.org/en-US/search?q=%s')
]

export function normalizeKeyword(keyword: string): string {
  return keyword.trim().toLowerCase()
}

export type WebShortcutProblem =
  | 'keyword-empty'
  | 'keyword-space'
  | 'keyword-sigil'
  | 'keyword-taken'
  | 'name-empty'
  | 'url-invalid'
  | 'url-no-slot'

/** What is wrong with a shortcut before it is saved, or null when it can be saved. */
export function webShortcutProblem(
  draft: Pick<WebShortcut, 'id' | 'keyword' | 'name' | 'url' | 'spaceId'>,
  all: readonly WebShortcut[]
): WebShortcutProblem | null {
  const keyword = normalizeKeyword(draft.keyword)
  if (!keyword) {
    return 'keyword-empty'
  }
  if (/\s/.test(keyword)) {
    return 'keyword-space'
  }
  if (COMMAND_BOX_SIGILS.some((sigil) => keyword.startsWith(sigil))) {
    return 'keyword-sigil'
  }
  // Why: the same keyword may exist once for every space and once per space (the space one wins
  // there), but twice in the same scope would make one of them unreachable.
  const taken = all.some(
    (other) =>
      other.id !== draft.id &&
      normalizeKeyword(other.keyword) === keyword &&
      other.spaceId === draft.spaceId
  )
  if (taken) {
    return 'keyword-taken'
  }
  if (!draft.name.trim()) {
    return 'name-empty'
  }
  let url: URL
  try {
    url = new URL(draft.url.trim().replace(QUERY_SLOT, 'x'))
  } catch {
    return 'url-invalid'
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return 'url-invalid'
  }
  if (!draft.url.includes(QUERY_SLOT)) {
    return 'url-no-slot'
  }
  return null
}

/** The address to open for `query`; the words are encoded so `&` or `#` stay part of the search. */
export function webShortcutUrl(shortcut: Pick<WebShortcut, 'url'>, query: string): string {
  return shortcut.url.split(QUERY_SLOT).join(encodeURIComponent(query.trim()))
}

/**
 * The shortcuts the box uses in `spaceId`: shown ones for every space, plus that space's own.
 * A space's shortcut wins over an every-space one with the same keyword.
 */
export function shortcutsForSpace(
  all: readonly WebShortcut[],
  spaceId: string | null
): WebShortcut[] {
  const byKeyword = new Map<string, WebShortcut>()
  for (const shortcut of all) {
    if (shortcut.hidden || shortcut.spaceId !== null) {
      continue
    }
    byKeyword.set(normalizeKeyword(shortcut.keyword), shortcut)
  }
  if (spaceId !== null) {
    for (const shortcut of all) {
      if (!shortcut.hidden && shortcut.spaceId === spaceId) {
        byKeyword.set(normalizeKeyword(shortcut.keyword), shortcut)
      }
    }
  }
  return [...byKeyword.values()]
}

function text(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

/** One saved shortcut, or null when the saved value is broken. */
function toWebShortcut(raw: unknown): WebShortcut | null {
  if (!raw || typeof raw !== 'object') {
    return null
  }
  const saved = raw as Record<string, unknown>
  const id = text(saved.id)
  const keyword = text(saved.keyword)
  const name = text(saved.name)
  const url = text(saved.url)
  if (!id || !keyword || !name || !url) {
    return null
  }
  return {
    id,
    keyword: normalizeKeyword(keyword),
    name,
    url,
    opensIn: WEB_SHORTCUT_OPENS_IN.find((place) => place === saved.opensIn) ?? 'page',
    builtIn: DEFAULT_WEB_SHORTCUTS.some((shortcut) => shortcut.id === id),
    hidden: saved.hidden === true,
    spaceId: text(saved.spaceId)
  }
}

/**
 * The list from storage. Broken entries are dropped, and built-ins added in a later version show
 * up at their default place, so an old saved list never hides a new default.
 */
export function toWebShortcuts(raw: unknown): WebShortcut[] {
  if (!Array.isArray(raw)) {
    return DEFAULT_WEB_SHORTCUTS.map((shortcut) => ({ ...shortcut }))
  }
  const saved: WebShortcut[] = []
  const ids = new Set<string>()
  for (const entry of raw) {
    const shortcut = toWebShortcut(entry)
    if (shortcut && !ids.has(shortcut.id)) {
      ids.add(shortcut.id)
      saved.push(shortcut)
    }
  }
  const missing = DEFAULT_WEB_SHORTCUTS.filter((shortcut) => !ids.has(shortcut.id))
  return [...saved, ...missing.map((shortcut) => ({ ...shortcut }))]
}
