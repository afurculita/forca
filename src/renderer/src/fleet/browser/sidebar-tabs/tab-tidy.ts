// Forca fork: how the sidebar's Tabs lists are ordered and grouped, and which tabs each "clear"
// closes. Bulk closes take pages and files only: a terminal may be running something, and a
// closed one cannot come back.
import type { TabContentType } from '../../../../../shared/workspace-layout/tab-groups/tab-types'
import type { ChatKey } from '../../chat-rooms/tab-owner-model'
import { LEFT_OPEN_AFTER_MS } from './left-open'

export const TAB_SORTS = ['opened', 'newest', 'lastSeen', 'title', 'site'] as const
export type TabSort = (typeof TAB_SORTS)[number]
export const TAB_GROUPS = ['none', 'kind', 'site'] as const
export type TabGrouping = (typeof TAB_GROUPS)[number]
export const AUTO_CLOSE_AFTER = ['never', '1d', '3d', '1w'] as const
export type AutoCloseAfter = (typeof AUTO_CLOSE_AFTER)[number]

export type TabTidySaved = { sort: TabSort; group: TabGrouping; autoCloseAfter: AutoCloseAfter }

export const TAB_TIDY_DEFAULTS: TabTidySaved = {
  sort: 'opened',
  group: 'none',
  autoCloseAfter: 'never'
}

function oneOf<T extends string>(list: readonly T[], value: unknown, fallback: T): T {
  return list.find((entry) => entry === value) ?? fallback
}

export function parseTabTidy(raw: unknown): TabTidySaved {
  const source = raw !== null && typeof raw === 'object' ? raw : {}
  const field = (key: string): unknown => Reflect.get(source, key)
  return {
    sort: oneOf(TAB_SORTS, field('sort'), TAB_TIDY_DEFAULTS.sort),
    group: oneOf(TAB_GROUPS, field('group'), TAB_TIDY_DEFAULTS.group),
    autoCloseAfter: oneOf(AUTO_CLOSE_AFTER, field('autoCloseAfter'), 'never')
  }
}

const DAY = 24 * 60 * 60_000

export function autoCloseAfterMs(after: AutoCloseAfter): number | null {
  return after === '1d' ? DAY : after === '3d' ? 3 * DAY : after === '1w' ? 7 * DAY : null
}

/** "github.com" for a page; null for anything without a web address. */
export function siteOf(url: string | null | undefined): string | null {
  if (!url) {
    return null
  }
  try {
    const host = new URL(url).hostname
    return host ? host.replace(/^www\./, '') : null
  } catch {
    return null
  }
}

/** A page read from a file on this Mac (file://), not from the web. */
export function isLocalPage(url: string | null | undefined): boolean {
  return Boolean(url?.startsWith('file:'))
}

export const LOCAL_PAGES_LABEL = 'Local pages'

export type SortableRow = {
  title: string
  url: string | null
  kind: string
  openedAt: number
  lastSeen: number
}

/** The rows in the order picked. Ties keep the order they came in. */
export function sortTabRows<T extends SortableRow>(rows: readonly T[], sort: TabSort): T[] {
  const list = [...rows]
  // Tabs with no site (terminals, files) go after the pages.
  const site = (row: T): string | null => siteOf(row.url)
  switch (sort) {
    case 'opened':
      return list.sort((a, b) => a.openedAt - b.openedAt)
    case 'newest':
      return list.sort((a, b) => b.openedAt - a.openedAt)
    case 'lastSeen':
      return list.sort((a, b) => b.lastSeen - a.lastSeen)
    case 'title':
      return list.sort((a, b) => a.title.localeCompare(b.title))
    case 'site':
      return list.sort(
        (a, b) =>
          Number(site(a) === null) - Number(site(b) === null) ||
          (site(a) ?? a.kind).localeCompare(site(b) ?? b.kind) ||
          a.title.localeCompare(b.title)
      )
  }
}

const KIND_LABELS: Record<string, string> = {
  browser: 'Pages',
  terminal: 'Terminals',
  editor: 'Files',
  diff: 'Changes',
  chat: 'Chats',
  file: 'Files'
}

/**
 * The rows in groups, each group in the rows' order. Pages read from this Mac always get their
 * own "Local pages" group; with grouping off, the other rows come first, unnamed.
 */
export function groupTabRows<T extends SortableRow>(
  rows: readonly T[],
  group: TabGrouping
): { label: string | null; rows: T[] }[] {
  if (group === 'none') {
    const web = rows.filter((row) => !isLocalPage(row.url))
    const local = rows.filter((row) => isLocalPage(row.url))
    return [
      ...(web.length > 0 ? [{ label: null, rows: web }] : []),
      ...(local.length > 0 ? [{ label: LOCAL_PAGES_LABEL, rows: local }] : [])
    ]
  }
  const groups = new Map<string, T[]>()
  for (const row of rows) {
    const label = isLocalPage(row.url)
      ? LOCAL_PAGES_LABEL
      : group === 'kind'
        ? (KIND_LABELS[row.kind] ?? 'Other')
        : (siteOf(row.url) ?? KIND_LABELS[row.kind] ?? 'Other')
    groups.set(label, [...(groups.get(label) ?? []), row])
  }
  return [...groups.entries()].map(([label, list]) => ({ label, rows: list }))
}

export type TidyCandidate = {
  worktreeId: string
  tabId: string
  contentType: TabContentType
  /** A page's address with no #fragment, or a file's path: what makes two tabs the same. */
  address: string | null
  lastSeen: number
  /** On screen now. */
  shown: boolean
  /** Pinned in the tab strip or kept loaded. */
  kept: boolean
  /** The chat that opened it, if any. */
  owner: ChatKey | null
}

export type TidyPlan = {
  duplicates: TidyCandidate[]
  leftOpen: TidyCandidate[]
  fromFinishedChats: TidyCandidate[]
  allButKept: TidyCandidate[]
  /** Tabs left open that no busy chat is still using: what auto-tidy closes. */
  idle: TidyCandidate[]
  /** Tidy up: duplicates, plus the idle tabs. */
  tidy: TidyCandidate[]
}

function closable(tab: TidyCandidate): boolean {
  return (
    !tab.kept &&
    (tab.contentType === 'browser' || tab.contentType === 'editor' || tab.contentType === 'diff')
  )
}

/** For each set of same tabs in a workspace, all but the one looked at last (or kept). */
export function duplicateTabs(candidates: readonly TidyCandidate[]): TidyCandidate[] {
  const sets = new Map<string, TidyCandidate[]>()
  for (const tab of candidates) {
    if (tab.address) {
      const key = `${tab.worktreeId}\n${tab.contentType}\n${tab.address}`
      sets.set(key, [...(sets.get(key) ?? []), tab])
    }
  }
  const extra: TidyCandidate[] = []
  for (const set of sets.values()) {
    if (set.length < 2) {
      continue
    }
    const keep = [...set].sort(
      (a, b) =>
        Number(b.kept) - Number(a.kept) ||
        Number(b.shown) - Number(a.shown) ||
        b.lastSeen - a.lastSeen
    )[0]
    extra.push(...set.filter((tab) => tab !== keep && closable(tab)))
  }
  return extra
}

/**
 * What each clear would close. `busyChats` are open chats still working or waiting on you; a tab
 * they opened is theirs to use. A finished or closed chat's tabs are free to go.
 */
export function planTidy(
  candidates: readonly TidyCandidate[],
  now: number,
  busyChats: ReadonlySet<ChatKey>,
  leftOpenAfterMs = LEFT_OPEN_AFTER_MS
): TidyPlan {
  const free = candidates.filter((tab) => closable(tab) && !tab.shown)
  const duplicates = duplicateTabs(candidates)
  const leftOpen = free.filter((tab) => now - tab.lastSeen >= leftOpenAfterMs)
  const fromFinishedChats = free.filter((tab) => tab.owner !== null && !busyChats.has(tab.owner))
  const idle = leftOpen.filter((tab) => tab.owner === null || !busyChats.has(tab.owner))
  const seen = new Set<string>()
  const tidy = [...duplicates, ...idle].filter((tab) => {
    const key = `${tab.worktreeId}\n${tab.tabId}`
    if (seen.has(key)) {
      return false
    }
    seen.add(key)
    return true
  })
  return { duplicates, leftOpen, fromFinishedChats, allButKept: free, idle, tidy }
}
