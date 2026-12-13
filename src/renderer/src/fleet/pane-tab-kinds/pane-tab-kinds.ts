import { create } from 'zustand'
import type {
  Tab,
  TabContentType,
  TabGroup
} from '../../../../shared/workspace-layout/tab-groups/tab-types'

/** The tab kinds a split pane can be limited to. */
export type PaneTabKind = 'terminal' | 'chat' | 'browser' | 'file'

export const PANE_TAB_KINDS: readonly PaneTabKind[] = ['terminal', 'chat', 'browser', 'file']

export const PANE_TAB_KIND_LABELS: Record<PaneTabKind, { one: string; many: string }> = {
  terminal: { one: 'Terminal', many: 'Terminals' },
  chat: { one: 'Chat', many: 'Chats' },
  browser: { one: 'Browser', many: 'Browsers' },
  file: { one: 'File', many: 'Files' }
}

export function paneTabKindOf(
  contentType: TabContentType,
  viewMode?: Tab['viewMode']
): PaneTabKind {
  switch (contentType) {
    case 'terminal':
      // An agent terminal shown as a chat is a chat to the user.
      return viewMode === 'chat' ? 'chat' : 'terminal'
    case 'agent-session':
    case 'room':
      return 'chat'
    case 'browser':
    case 'simulator':
      return 'browser'
    case 'editor':
    case 'diff':
    case 'conflict-review':
    case 'check-details':
    case 'git-graph':
    case 'pull-request':
      return 'file'
  }
}

const STORAGE_KEY = 'forca.paneTabKinds.v1'

type PaneTabKindsState = {
  /** Group id -> the kinds it takes. A missing group takes every kind. */
  allowedByGroupId: Record<string, PaneTabKind[]>
  setAllowed: (groupId: string, kinds: readonly PaneTabKind[] | null) => void
}

function load(): Record<string, PaneTabKind[]> {
  try {
    const parsed: unknown = JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY) ?? 'null')
    if (!parsed || typeof parsed !== 'object') {
      return {}
    }
    const result: Record<string, PaneTabKind[]> = {}
    for (const [groupId, kinds] of Object.entries(parsed)) {
      const valid = Array.isArray(kinds)
        ? PANE_TAB_KINDS.filter((kind) => kinds.includes(kind))
        : []
      if (valid.length > 0) {
        result[groupId] = valid
      }
    }
    return result
  } catch {
    return {}
  }
}

export const usePaneTabKinds = create<PaneTabKindsState>((set) => ({
  allowedByGroupId: load(),
  setAllowed: (groupId, kinds) =>
    set((state) => {
      const next = { ...state.allowedByGroupId }
      const valid = PANE_TAB_KINDS.filter((kind) => kinds?.includes(kind))
      // Every kind ticked is the same as no limit.
      if (valid.length === 0 || valid.length === PANE_TAB_KINDS.length) {
        delete next[groupId]
      } else {
        next[groupId] = valid
      }
      try {
        globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(next))
      } catch {
        // Storage full or blocked: the limit still holds for this session.
      }
      return { allowedByGroupId: next }
    })
}))

export function paneAllowedKinds(groupId: string): readonly PaneTabKind[] | null {
  return usePaneTabKinds.getState().allowedByGroupId[groupId] ?? null
}

/** Limits apply only while the workspace is split; a lone pane takes everything. */
export function paneTakesKind(
  groups: readonly Pick<TabGroup, 'id'>[],
  groupId: string,
  kind: PaneTabKind
): boolean {
  if (groups.length < 2) {
    return true
  }
  const allowed = paneAllowedKinds(groupId)
  return !allowed || allowed.includes(kind)
}

/**
 * When the pane a new tab would land in does not take its kind, the pane it should go to instead:
 * a pane made for that kind first, then any pane without a limit, the most recently used first.
 * Undefined means keep the original placement (no limit, or no pane takes this kind).
 */
export function pickPaneForKind(input: {
  groups: readonly TabGroup[]
  tabs: readonly Tab[]
  /** Where the tab would land; undefined means the active group, then the first group. */
  groupId: string | undefined
  activeGroupId: string | undefined
  kind: PaneTabKind
}): string | undefined {
  const { groups, kind } = input
  if (groups.length < 2) {
    return undefined
  }
  const isLive = (id: string | undefined): id is string =>
    Boolean(id && groups.some((group) => group.id === id))
  const landing = isLive(input.groupId)
    ? input.groupId
    : isLive(input.activeGroupId)
      ? input.activeGroupId
      : groups[0]?.id
  if (!landing || paneTakesKind(groups, landing, kind)) {
    return undefined
  }
  const lastUsed = (group: TabGroup): number =>
    input.tabs.reduce(
      (latest, tab) =>
        tab.groupId === group.id ? Math.max(latest, tab.lastFocusedAt ?? 0) : latest,
      0
    )
  const rank = (group: TabGroup): number => (paneAllowedKinds(group.id) ? 0 : 1)
  const candidates = groups
    .filter((group) => group.id !== landing && paneTakesKind(groups, group.id, kind))
    .sort((a, b) => rank(a) - rank(b) || lastUsed(b) - lastUsed(a))
  return candidates[0]?.id
}
