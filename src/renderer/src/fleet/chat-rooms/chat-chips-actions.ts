import { useAppStore } from '@/store/index'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import type { AppState } from '@/store/types'
import { findWorktreeById } from '@/store/github/refresh/worktree-refresh'
import { sideGroupPlacement } from '@/lib/browser/documents/side-group-placement'
import { dispatchWorkspaceTabCommand } from '@/lib/workspace/tabs/workspace-tab-commands'
import { detectLanguage } from '../../../../shared/editor-language/editor-language-detect'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import type { ChatKey, ClosedOwnedTab } from './tab-owner-model'
import { canReopen } from './chat-chips-model'
import { useChatTabOwners } from './tab-owner-store'
import { dropTabLikeDrag, findTab, whenTabsLand } from './workspace-tabs'

// An opened tab can reach the strip a moment later, for example from a remote host.
const NEW_TAB_WAIT_MS = 10_000

/** The pane beside the chat: an existing neighbour pane, or none yet. */
function sidePane(state: AppState, chatTab: Tab): string | null {
  return sideGroupPlacement(state, chatTab.worktreeId, chatTab.groupId)?.existingSibling ?? null
}

/**
 * Moves a tab out of the chat's pane into the pane beside it, making a split when there is none,
 * then brings it to the front there. Goes through main, which owns the layout.
 */
function moveBesideChat(chatTab: Tab, tabId: string): void {
  const worktreeId = chatTab.worktreeId
  const split = (): void =>
    dropTabLikeDrag(worktreeId, {
      kind: 'split',
      tabId,
      groupId: chatTab.groupId,
      direction: 'right'
    })
  const side = sidePane(useAppStore.getState(), chatTab)
  if (!side) {
    split()
    return
  }
  // A neighbour pane limited to other tab kinds refuses the move; a new split takes it instead.
  dropTabLikeDrag(worktreeId, { kind: 'move', tabId, groupId: side }, split)
  whenTabsLand(
    (state) => findTab(state, worktreeId, tabId)?.groupId !== chatTab.groupId,
    () => {
      const tab = findTab(useAppStore.getState(), worktreeId, tabId)
      if (tab && tab.groupId !== chatTab.groupId) {
        useAppStore.getState().activateTab(tabId, { worktreeId })
        useAppStore.getState().focusGroup(worktreeId, tab.groupId)
      }
    }
  )
}

/**
 * Shows an open tab beside the chat. A tab already in another pane is brought to the front
 * there. A tab in the chat's own pane moves to the pane beside it, so the chat stays in view.
 */
export function showTabBesideChat(worktreeId: string, chatTabId: string, tabId: string): void {
  const state = useAppStore.getState()
  const tab = findTab(state, worktreeId, tabId)
  const chatTab = findTab(state, worktreeId, chatTabId)
  if (!tab) {
    return
  }
  if (!chatTab || tab.groupId !== chatTab.groupId) {
    state.activateTab(tabId, { worktreeId })
    state.focusGroup(worktreeId, tab.groupId)
    return
  }
  moveBesideChat(chatTab, tabId)
}

/** Closes an open tab the same way its strip's × does. */
export function closeChipTab(worktreeId: string, tabId: string): void {
  dispatchWorkspaceTabCommand({ type: 'close', target: { kind: 'tab', worktreeId, tabId } })
}

/** Waits for the first new tab of a kind in a workspace, then calls back with it. */
function onNextNewTab(
  worktreeId: string,
  kind: Tab['contentType'],
  before: ReadonlySet<string>,
  found: (tab: Tab) => void
): void {
  const pick = (state: Pick<AppState, 'unifiedTabsByWorktree'>): Tab | undefined =>
    (state.unifiedTabsByWorktree[worktreeId] ?? []).find(
      (tab) => tab.contentType === kind && !before.has(tab.id)
    )
  const now = pick(useAppStore.getState())
  if (now) {
    found(now)
    return
  }
  let timer: ReturnType<typeof setTimeout> | null = null
  const stop = subscribeAppStoreKeys(['unifiedTabsByWorktree'], () => {
    const tab = pick(useAppStore.getState())
    if (tab) {
      stop()
      if (timer !== null) {
        clearTimeout(timer)
      }
      found(tab)
    }
  })
  timer = setTimeout(stop, NEW_TAB_WAIT_MS)
}

export function relativeToWorkspace(state: AppState, worktreeId: string, filePath: string): string {
  const root = findWorktreeById(state, worktreeId)?.path.replace(/[\\/]+$/, '')
  if (root && (filePath.startsWith(`${root}/`) || filePath.startsWith(`${root}\\`))) {
    return filePath.slice(root.length + 1)
  }
  return filePath
}

/**
 * Opens a closed tab again beside the chat, from its record: a page from its URL, a file or a
 * diff from its path. The new tab belongs to the same chat, in its old place in the list.
 * Returns false when the record has nothing to open (a terminal's process is gone).
 */
export function reopenClosedChip(
  worktreeId: string,
  chatTabId: string,
  chat: ChatKey,
  record: ClosedOwnedTab
): boolean {
  const state = useAppStore.getState()
  const chatTab = findTab(state, worktreeId, chatTabId)
  if (!chatTab || !canReopen(record)) {
    return false
  }
  const before = new Set((state.unifiedTabsByWorktree[worktreeId] ?? []).map((tab) => tab.id))
  const owners = useChatTabOwners.getState()
  onNextNewTab(worktreeId, record.kind, before, (tab) => {
    owners.link(worktreeId, tab.id, chat, record.by, {
      at: record.openedAt ?? record.closedAt,
      from: record.from ?? null
    })
    owners.dropClosed(worktreeId, record.tabId)
    if (tab.groupId === chatTab.groupId) {
      moveBesideChat(chatTab, tab.id)
    }
  })
  const side = sidePane(state, chatTab)
  if (record.kind === 'browser' && record.url) {
    const placement = side
      ? { targetGroupId: side }
      : { split: { sourceGroupId: chatTab.groupId, splitDirection: 'right' as const } }
    state.createBrowserTab(worktreeId, record.url, {
      title: record.title,
      activate: true,
      ...placement
    })
    return true
  }
  const filePath = record.path ?? ''
  const relativePath = relativeToWorkspace(state, worktreeId, filePath)
  const language = detectLanguage(relativePath)
  const targetGroupId = side ?? chatTab.groupId
  if (record.kind === 'diff') {
    state.openDiff(worktreeId, filePath, relativePath, language, false, { targetGroupId })
  } else {
    state.openFile(
      { filePath, relativePath, worktreeId, language, mode: 'edit' },
      { targetGroupId }
    )
  }
  return true
}
