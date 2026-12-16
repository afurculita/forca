import { ownWorkspaceEntries } from '@/lib/workspace/ownership/own-workspace-entries'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import type { FleetTabOwnerIds } from '../../../../shared/fleet/chat-rooms/tab-owner-ids'
import type { ChatKey, ClosedOwnedTab } from './tab-owner-model'

// Only the parts of the app state read here, so tests can build them by hand.
type BrowserLookupState = {
  unifiedTabsByWorktree: Readonly<Record<string, readonly Tab[]>>
  browserTabsByWorktree: Readonly<
    Record<string, readonly { id: string; url: string; title: string }[]>
  >
  browserPagesByWorkspace: Readonly<Record<string, readonly { id: string }[]>>
}

type TabLookupState = BrowserLookupState & {
  openFiles: readonly { id: string; filePath: string }[]
}

/** The chat a CLI call came from. A native chat's id wins over a terminal tab's. */
export function chatKeyFromOwnerIds(ids: FleetTabOwnerIds): ChatKey | null {
  if (ids.ownerAgentSessionId) {
    return `session:${ids.ownerAgentSessionId}`
  }
  return ids.ownerTabId ? `tab:${ids.ownerTabId}` : null
}

/** The key of the chat shown in a tab: a native chat by its session, a terminal by its tab. */
export function chatKeyForTab(tab: Pick<Tab, 'id' | 'entityId' | 'contentType'>): ChatKey | null {
  if (tab.contentType === 'agent-session') {
    return tab.entityId ? `session:${tab.entityId}` : null
  }
  return tab.contentType === 'terminal' ? `tab:${tab.id}` : null
}

/** Chats and group rooms are never owned by another chat. */
export function canHaveChatOwner(tab: Pick<Tab, 'contentType'>): boolean {
  return tab.contentType !== 'agent-session' && tab.contentType !== 'room'
}

/** The tab-strip entry that shows a browser page, found by the page's id or its tab's id. */
export function findBrowserPageTab(
  state: BrowserLookupState,
  browserPageId: string
): { worktreeId: string; tab: Tab } | null {
  for (const [worktreeId, browserTabs] of ownWorkspaceEntries(state.browserTabsByWorktree)) {
    const browserTab = browserTabs.find(
      (candidate) =>
        candidate.id === browserPageId ||
        (state.browserPagesByWorkspace[candidate.id] ?? []).some(
          (page) => page.id === browserPageId
        )
    )
    if (!browserTab) {
      continue
    }
    const tab = (state.unifiedTabsByWorktree[worktreeId] ?? []).find(
      (candidate) => candidate.contentType === 'browser' && candidate.entityId === browserTab.id
    )
    return tab ? { worktreeId, tab } : null
  }
  return null
}

/** A path with forward slashes, decoded when the tab key is URL-encoded (`%2Fsrc%2Fa.ts`). */
function slashPath(value: string): string {
  let decoded = value
  try {
    decoded = decodeURIComponent(value)
  } catch {
    // Not encoded after all; match it as it is.
  }
  return decoded.replaceAll('\\', '/')
}

/**
 * The tab a chat's `orca file open` or `orca terminal create` just made: a terminal by its tab
 * id; a file or diff by its path in the workspace (the tab's entity is the absolute path), the
 * newest when it is open twice.
 */
export function findOpenedFileOrTerminalTab(
  state: Pick<BrowserLookupState, 'unifiedTabsByWorktree'>,
  opened: { worktreeId?: string; relativePath?: string; terminalTabId?: string }
): { worktreeId: string; tab: Tab } | null {
  const { worktreeId, relativePath, terminalTabId } = opened
  if (!worktreeId) {
    return null
  }
  const tabs = state.unifiedTabsByWorktree[worktreeId] ?? []
  let tab: Tab | undefined
  if (terminalTabId) {
    tab = tabs.find(
      (candidate) =>
        candidate.contentType === 'terminal' &&
        (candidate.entityId === terminalTabId || candidate.id === terminalTabId)
    )
  } else if (relativePath) {
    const tail = `/${slashPath(relativePath)}`
    tab = tabs
      .filter(
        (candidate) =>
          (candidate.contentType === 'editor' || candidate.contentType === 'diff') &&
          slashPath(candidate.entityId).includes(tail)
      )
      .sort((a, b) => b.createdAt - a.createdAt)[0]
  }
  return tab ? { worktreeId, tab } : null
}

/** What to keep of a tab that just closed, read from the state before it closed. */
export function closedTabSnapshot(
  state: TabLookupState,
  tab: Tab,
  closedAt: number
): Omit<ClosedOwnedTab, 'chat' | 'by'> {
  const title = tab.customLabel ?? tab.generatedLabel ?? tab.label
  const base = { tabId: tab.id, kind: tab.contentType, title, closedAt }
  if (tab.contentType === 'browser') {
    const browserTab = (state.browserTabsByWorktree[tab.worktreeId] ?? []).find(
      (candidate) => candidate.id === tab.entityId
    )
    return browserTab ? { ...base, title: browserTab.title || title, url: browserTab.url } : base
  }
  const file = state.openFiles.find((candidate) => candidate.id === tab.entityId)
  return file ? { ...base, path: file.filePath } : base
}

/** Tabs added to and removed from one workspace's strip between two states. */
export function diffWorkspaceTabs(
  previous: readonly Tab[] | undefined,
  next: readonly Tab[] | undefined
): { added: Tab[]; removed: Tab[] } {
  const before = new Map((previous ?? []).map((tab) => [tab.id, tab]))
  const after = new Map((next ?? []).map((tab) => [tab.id, tab]))
  return {
    added: [...after.values()].filter((tab) => !before.has(tab.id)),
    removed: [...before.values()].filter((tab) => !after.has(tab.id))
  }
}

// Upstream DOM markers: a native chat's pane, and a chat drawn over a terminal pane.
const NATIVE_CHAT_PANE = '[data-structured-agent-session-overlay-tab-id]'
const TERMINAL_CHAT_COVER = '.native-chat-pane-shell'
const TERMINAL_PANE = '[data-terminal-tab-id]'
const ACTIONABLE = 'a[href], button, [role="button"], [role="link"], [role="menuitem"]'
// The chip list at a chat's end (ChatTabChips.tsx) links the tabs it opens itself.
const CHAT_TAB_CHIPS = '[data-fleet-chat-tab-chips]'

/** The tab of the chat a click landed in, when it hit a link or button there. */
export function chatTabIdAtClick(target: Element): string | null {
  if (!target.closest(ACTIONABLE) || target.closest(CHAT_TAB_CHIPS)) {
    return null
  }
  const nativePane = target.closest(NATIVE_CHAT_PANE)
  if (nativePane) {
    return nativePane.getAttribute('data-structured-agent-session-overlay-tab-id')
  }
  const cover = target.closest(TERMINAL_CHAT_COVER)
  return cover?.closest(TERMINAL_PANE)?.getAttribute('data-terminal-tab-id') ?? null
}

/** Whether a click landed in a menu or popover, such as a link's "Open in..." choices. */
export function isInPopup(target: Element): boolean {
  return Boolean(
    target.closest(
      '[data-radix-popper-content-wrapper], [role="menu"], [role="dialog"], [role="listbox"]'
    )
  )
}
