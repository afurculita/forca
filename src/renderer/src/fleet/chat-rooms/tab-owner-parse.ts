import {
  TAB_CONTENT_TRAITS,
  type TabContentType
} from '../../../../shared/workspace-layout/tab-groups/tab-types'
import {
  isChatKey,
  type ClosedOwnedTab,
  type SharedTab,
  type TabOpenedBy,
  type TabOwnerLink,
  type TabOwnersByWorkspace
} from './tab-owner-model'

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : null
}

function isOpenedBy(value: unknown): value is TabOpenedBy {
  return value === 'agent' || value === 'user'
}

function isTabKind(value: unknown): value is TabContentType {
  return typeof value === 'string' && Object.hasOwn(TAB_CONTENT_TRAITS, value)
}

function parseLink(value: unknown): TabOwnerLink | null {
  const record = asRecord(value)
  if (!record || !isChatKey(record.chat) || !isOpenedBy(record.by)) {
    return null
  }
  if (typeof record.at !== 'number') {
    return null
  }
  const link: TabOwnerLink = { chat: record.chat, by: record.by, at: record.at }
  return typeof record.from === 'string' && record.from.length > 0
    ? { ...link, from: record.from }
    : link
}

function parseShared(value: unknown): SharedTab | null {
  const record = asRecord(value)
  if (!record || typeof record.at !== 'number') {
    return null
  }
  const shared: SharedTab = isChatKey(record.from)
    ? { at: record.at, from: record.from }
    : { at: record.at }
  const typed: SharedTab =
    record.agentsCanType === true ? { ...shared, agentsCanType: true } : shared
  return typeof record.home === 'string' && record.home.length > 0
    ? { ...typed, home: record.home }
    : typed
}

function parseClosed(value: unknown): ClosedOwnedTab | null {
  const record = asRecord(value)
  if (
    !record ||
    !isChatKey(record.chat) ||
    !isOpenedBy(record.by) ||
    typeof record.tabId !== 'string' ||
    !isTabKind(record.kind) ||
    typeof record.title !== 'string' ||
    typeof record.closedAt !== 'number'
  ) {
    return null
  }
  return {
    tabId: record.tabId,
    chat: record.chat,
    by: record.by,
    kind: record.kind,
    title: record.title,
    ...(typeof record.url === 'string' ? { url: record.url } : {}),
    ...(typeof record.path === 'string' ? { path: record.path } : {}),
    ...(typeof record.openedAt === 'number' ? { openedAt: record.openedAt } : {}),
    ...(typeof record.from === 'string' && record.from.length > 0 ? { from: record.from } : {}),
    closedAt: record.closedAt
  }
}

/** Reads saved owners, dropping anything broken instead of failing. */
export function parseTabOwners(raw: unknown): TabOwnersByWorkspace {
  const result: TabOwnersByWorkspace = {}
  for (const [worktreeId, value] of Object.entries(asRecord(raw) ?? {})) {
    const record = asRecord(value)
    if (!record) {
      continue
    }
    const links: Record<string, TabOwnerLink> = {}
    for (const [tabId, link] of Object.entries(asRecord(record.links) ?? {})) {
      const parsed = parseLink(link)
      if (parsed) {
        links[tabId] = parsed
      }
    }
    const closed = (Array.isArray(record.closed) ? record.closed : [])
      .map(parseClosed)
      .filter((entry): entry is ClosedOwnedTab => entry !== null)
    const shared: Record<string, SharedTab> = {}
    for (const [tabId, entry] of Object.entries(asRecord(record.shared) ?? {})) {
      const parsed = parseShared(entry)
      // A tab is shared or owned, never both; the link wins, as the newer meaning is unknown.
      if (parsed && !links[tabId]) {
        shared[tabId] = parsed
      }
    }
    result[worktreeId] = { links, closed, shared }
  }
  return result
}
