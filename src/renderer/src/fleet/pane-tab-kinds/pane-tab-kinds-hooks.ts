import { toast } from 'sonner'
import type {
  Tab,
  TabContentType,
  TabGroup
} from '../../../../shared/workspace-layout/tab-groups/tab-types'
import {
  PANE_TAB_KIND_LABELS,
  paneAllowedKinds,
  paneTabKindOf,
  paneTakesKind,
  pickPaneForKind,
  type PaneTabKind
} from './pane-tab-kinds'

// One-line hooks called from upstream files (see fleet/SEAMS.md).

type GroupState = {
  groupsByWorktree: Record<string, TabGroup[]>
  activeGroupIdByWorktree: Record<string, string>
  unifiedTabsByWorktree: Record<string, Tab[]>
}

/** createUnifiedTab: move a new tab off a pane that does not take its kind. */
export function routeUnifiedTabPlacement<P extends { groupId: string | undefined }>(
  placement: P,
  input: {
    groups: readonly TabGroup[]
    tabs: readonly Tab[]
    activeGroupId: string | undefined
    contentType: TabContentType
    tabId: string
    /** A new split or a reserved chat slot already names the pane. */
    fixed: boolean
  }
): P & { anchorTabId?: string; routed: boolean } {
  // A reserved slot already sits in a group's order; moving the tab would leave the slot behind.
  const reserved = input.groups.some((group) => group.tabOrder.includes(input.tabId))
  const routed =
    input.fixed || reserved
      ? undefined
      : pickPaneForKind({
          groups: input.groups,
          tabs: input.tabs,
          groupId: placement.groupId,
          activeGroupId: input.activeGroupId,
          kind: paneTabKindOf(input.contentType)
        })
  if (routed) {
    return { ...placement, groupId: routed, anchorTabId: undefined, routed: true }
  }
  // A chat slot routed earlier lands away from the focused pane that refuses it; focus follows it.
  const active = input.activeGroupId
  const leftRefusingPane = Boolean(
    !input.fixed &&
    active &&
    placement.groupId &&
    placement.groupId !== active &&
    !paneTakesKind(input.groups, active, paneTabKindOf(input.contentType))
  )
  return { ...placement, routed: leftRefusingPane }
}

/** Terminal createTab: the live group to ask for, routed off a pane that does not take terminals. */
export function routeTerminalTargetGroup(input: {
  groups: readonly TabGroup[] | undefined
  tabs: readonly Tab[] | undefined
  requestedGroupId: string | undefined
  activeGroupId: string | undefined
  viewMode?: Tab['viewMode']
  tabId: string
  /** A new split already names the pane. */
  fixed: boolean
}): string | undefined {
  const groups = input.groups ?? []
  const requested = groups.some((group) => group.id === input.requestedGroupId)
    ? input.requestedGroupId
    : undefined
  const reserved = groups.some((group) => group.tabOrder.includes(input.tabId))
  if (input.fixed || reserved) {
    return requested
  }
  return (
    pickPaneForKind({
      groups,
      tabs: input.tabs ?? [],
      groupId: requested,
      activeGroupId: input.activeGroupId,
      kind: paneTabKindOf('terminal', input.viewMode)
    }) ?? requested
  )
}

/** Editor opens: send files to a pane that takes files. */
export function routeEditorTargetGroup(
  state: Partial<GroupState>,
  worktreeId: string,
  groupId: string | undefined
): string | undefined {
  return (
    pickPaneForKind({
      groups: state.groupsByWorktree?.[worktreeId] ?? [],
      tabs: state.unifiedTabsByWorktree?.[worktreeId] ?? [],
      groupId,
      activeGroupId: state.activeGroupIdByWorktree?.[worktreeId],
      kind: 'file'
    }) ?? groupId
  )
}

export function kindsSentence(kinds: readonly PaneTabKind[]): string {
  const names = kinds.map((kind) => PANE_TAB_KIND_LABELS[kind].many.toLowerCase())
  return names.length <= 1
    ? (names[0] ?? '')
    : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}

/** True when moving the tab into the group breaks the group's limit; tells the user why. */
export function paneRefusesTabMove(
  groups: readonly TabGroup[],
  tab: Pick<Tab, 'contentType' | 'viewMode'>,
  targetGroupId: string
): boolean {
  if (paneTakesKind(groups, targetGroupId, paneTabKindOf(tab.contentType, tab.viewMode))) {
    return false
  }
  toast(`This pane only takes ${kindsSentence(paneAllowedKinds(targetGroupId) ?? [])}.`, {
    description: 'Change it in the pane’s ⋯ menu.'
  })
  return true
}
