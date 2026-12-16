import {
  TAB_CONTENT_TRAITS,
  type TabContentType
} from '../../../../shared/workspace-layout/tab-groups/tab-types'

/**
 * Which chat owns which tab, per workspace. A chat is named by a key that survives a restart:
 * `session:<id>` for a native chat, `tab:<id>` for a chat run in a terminal tab.
 */
export type ChatKey = `session:${string}` | `tab:${string}`

/** Who opened the tab: the chat's agent, or the person from inside the chat. */
export type TabOpenedBy = 'agent' | 'user'

export type TabOwnerLink = { chat: ChatKey; by: TabOpenedBy; at: number }

/** What is left of an owned tab after it closes, so it can open again later. */
export type ClosedOwnedTab = {
  tabId: string
  chat: ChatKey
  by: TabOpenedBy
  kind: TabContentType
  title: string
  url?: string
  path?: string
  /** When the chat first got the tab, so chips keep the order the tabs were opened in. */
  openedAt?: number
  closedAt: number
}

/**
 * A tab shown in every room of the workspace. It has no chat owner. `from` is the chat that owned it
 * before it was shared, so Undo can give it back.
 */
/**
 * A shared tab. `agentsCanType`: a shared terminal takes agent input (it is read-only to agents by
 * default). `home`: the pane it left for a room without that pane; it goes back there after.
 */
export type SharedTab = { at: number; from?: ChatKey; agentsCanType?: true; home?: string }

export type WorkspaceTabOwners = {
  links: Record<string, TabOwnerLink>
  closed: ClosedOwnedTab[]
  shared: Record<string, SharedTab>
}

export type TabOwnersByWorkspace = Record<string, WorkspaceTabOwners>

/** Oldest closed records go first past this, per workspace. */
export const MAX_CLOSED_TABS_PER_WORKSPACE = 200

const EMPTY: WorkspaceTabOwners = { links: {}, closed: [], shared: {} }

export function isChatKey(value: unknown): value is ChatKey {
  return (
    typeof value === 'string' &&
    ((value.startsWith('session:') && value.length > 8) ||
      (value.startsWith('tab:') && value.length > 4))
  )
}

export function workspaceOwners(state: TabOwnersByWorkspace, worktreeId: string) {
  return state[worktreeId] ?? EMPTY
}

/** Records the owner of an open tab. A newer link replaces an older one, and ends any sharing. */
export function linkTabOwner(
  state: TabOwnersByWorkspace,
  worktreeId: string,
  tabId: string,
  link: TabOwnerLink
): TabOwnersByWorkspace {
  const current = workspaceOwners(state, worktreeId)
  return {
    ...state,
    [worktreeId]: {
      ...current,
      links: { ...current.links, [tabId]: link },
      shared: withoutKey(current.shared, tabId)
    }
  }
}

/** Takes a tab out of its chat: it stays open, with no owner. */
export function releaseTabOwner(
  state: TabOwnersByWorkspace,
  worktreeId: string,
  tabId: string
): TabOwnersByWorkspace {
  const current = state[worktreeId]
  if (!current?.links[tabId]) {
    return state
  }
  return { ...state, [worktreeId]: { ...current, links: withoutKey(current.links, tabId) } }
}

/** Shows a tab in every room of the workspace. Its chat link goes; `from` remembers it. */
export function shareTab(
  state: TabOwnersByWorkspace,
  worktreeId: string,
  tabId: string,
  at: number
): TabOwnersByWorkspace {
  const current = workspaceOwners(state, worktreeId)
  if (current.shared[tabId]) {
    return state
  }
  const from = current.links[tabId]?.chat
  return {
    ...state,
    [worktreeId]: {
      ...current,
      links: withoutKey(current.links, tabId),
      shared: { ...current.shared, [tabId]: from ? { at, from } : { at } }
    }
  }
}

/** Stops sharing a tab without giving it an owner. */
export function unshareTab(
  state: TabOwnersByWorkspace,
  worktreeId: string,
  tabId: string
): TabOwnersByWorkspace {
  const current = state[worktreeId]
  if (!current?.shared[tabId]) {
    return state
  }
  return { ...state, [worktreeId]: { ...current, shared: withoutKey(current.shared, tabId) } }
}

/** Lets agents type into a shared terminal, or makes it read-only to them again. */
export function setSharedAgentsCanType(
  state: TabOwnersByWorkspace,
  worktreeId: string,
  tabId: string,
  on: boolean
): TabOwnersByWorkspace {
  const current = state[worktreeId]
  const entry = current?.shared[tabId]
  if (!current || !entry || (entry.agentsCanType === true) === on) {
    return state
  }
  const { agentsCanType: _was, ...rest } = entry
  const next: SharedTab = on ? { ...rest, agentsCanType: true } : rest
  return { ...state, [worktreeId]: { ...current, shared: { ...current.shared, [tabId]: next } } }
}

export function isSharedTab(owners: WorkspaceTabOwners, tabId: string): boolean {
  return Object.hasOwn(owners.shared, tabId)
}

function withoutKey<T>(record: Record<string, T>, key: string): Record<string, T> {
  if (!Object.hasOwn(record, key)) {
    return record
  }
  const next = { ...record }
  delete next[key]
  return next
}

/**
 * The chat a tab from `orca tab create` belongs to. Every terminal names itself (`ORCA_TAB_ID`),
 * so a terminal a chat owns hands the new tab to that chat, unless the terminal is a chat itself.
 */
export function ownerThroughTerminal(
  owners: WorkspaceTabOwners,
  chat: ChatKey,
  terminalIsChat: boolean
): ChatKey {
  if (terminalIsChat || !chat.startsWith('tab:')) {
    return chat
  }
  return owners.links[chat.slice('tab:'.length)]?.chat ?? chat
}

/**
 * Turns an owned tab's link into a closed record. A shared tab just stops being shared: it is
 * closed in every room. Tabs with no owner are left alone.
 */
export function closeOwnedTab(
  state: TabOwnersByWorkspace,
  worktreeId: string,
  closed: Omit<ClosedOwnedTab, 'chat' | 'by'>
): TabOwnersByWorkspace {
  const current = state[worktreeId]
  const link = current?.links[closed.tabId]
  if (current?.shared[closed.tabId]) {
    return unshareTab(state, worktreeId, closed.tabId)
  }
  if (!current || !link) {
    return state
  }
  const links = { ...current.links }
  delete links[closed.tabId]
  const record: ClosedOwnedTab = { ...closed, chat: link.chat, by: link.by, openedAt: link.at }
  const others = current.closed.filter((entry) => entry.tabId !== closed.tabId)
  return {
    ...state,
    [worktreeId]: {
      ...current,
      links,
      closed: [...others, record].slice(-MAX_CLOSED_TABS_PER_WORKSPACE)
    }
  }
}

/** Removes a closed record, for example when its tab opens again. */
export function dropClosedTab(
  state: TabOwnersByWorkspace,
  worktreeId: string,
  tabId: string
): TabOwnersByWorkspace {
  const current = state[worktreeId]
  if (!current?.closed.some((entry) => entry.tabId === tabId)) {
    return state
  }
  return {
    ...state,
    [worktreeId]: { ...current, closed: current.closed.filter((entry) => entry.tabId !== tabId) }
  }
}

/**
 * A deleted chat loses every link and closed record. Its tabs stay open with no owner. Shared tabs
 * stay shared; only their memory of that chat goes.
 */
export function forgetChat(state: TabOwnersByWorkspace, chat: ChatKey): TabOwnersByWorkspace {
  let next = state
  for (const [worktreeId, owners] of Object.entries(state)) {
    const links = Object.entries(owners.links).filter(([, link]) => link.chat !== chat)
    const closed = owners.closed.filter((entry) => entry.chat !== chat)
    const sharedFrom = Object.values(owners.shared).some((entry) => entry.from === chat)
    if (
      links.length === Object.keys(owners.links).length &&
      closed.length === owners.closed.length &&
      !sharedFrom
    ) {
      continue
    }
    const shared = sharedFrom
      ? Object.fromEntries(
          Object.entries(owners.shared).map(([tabId, entry]) => [
            tabId,
            entry.from === chat ? { at: entry.at } : entry
          ])
        )
      : owners.shared
    next = { ...next, [worktreeId]: { links: Object.fromEntries(links), closed, shared } }
  }
  return next
}

/** Whether a chat owns anything in this workspace, open or closed. */
export function chatHasTabs(state: TabOwnersByWorkspace, worktreeId: string, chat: ChatKey) {
  const owners = workspaceOwners(state, worktreeId)
  return (
    Object.values(owners.links).some((link) => link.chat === chat) ||
    owners.closed.some((entry) => entry.chat === chat)
  )
}

/** The open tabs a chat owns, oldest first. */
export function chatOpenTabIds(owners: WorkspaceTabOwners, chat: ChatKey): string[] {
  return Object.entries(owners.links)
    .filter(([, link]) => link.chat === chat)
    .sort(([, a], [, b]) => a.at - b.at)
    .map(([tabId]) => tabId)
}

export function chatClosedTabs(owners: WorkspaceTabOwners, chat: ChatKey): ClosedOwnedTab[] {
  return owners.closed.filter((entry) => entry.chat === chat)
}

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
  return typeof record.at === 'number' ? { chat: record.chat, by: record.by, at: record.at } : null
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
