import { useAppStore } from '@/store/index'
import { setGroupRatioThroughLayoutOwner } from '@/runtime/workspace-layout/commands/tab-group-layout-owner-commands'
import {
  moveTabToGroup,
  moveTabToNewPaneColumn
} from '@/components/tab-bar/pane-actions/tab-move-to-pane-column'
import { focusTerminalTabSurface } from '@/components/terminal-pane/input/focus/focus-terminal-tab-surface'
import { requestNativeChatComposerFocus } from '@/components/native-chat/composer/focus/native-chat-composer-focus-intent'
import type { AppState } from '@/store/types'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { isPaneHiddenByScreen } from '../chat-rooms/screen-state'
import { fleetChatRoomSplitRatio } from '../chat-rooms/chat-room-actions'
import {
  evenSplitRatios,
  nodeAtPath,
  splitGroupIds,
  splitOnSide,
  type SplitSide
} from './split-geometry'
import { paneSetKey, useSplitZoom } from './split-zoom-store'

/** Forca fork: what the split keys do (fleet/plans/split-layouts.md). */

type ActiveSplits = {
  state: AppState
  worktreeId: string
  layout: TabGroupLayoutNode
  groupId: string
}

/** The workspace on screen, its layout and its focused split, or null off the workspace view. */
function activeSplits(): ActiveSplits | null {
  const state = useAppStore.getState()
  const worktreeId = state.activeWorktreeId
  if (state.activeView !== 'terminal' || !worktreeId) {
    return null
  }
  const layout = state.layoutByWorktree[worktreeId]
  const groupId = state.activeGroupIdByWorktree[worktreeId]
  return layout && groupId ? { state, worktreeId, layout, groupId } : null
}

const FOCUSABLE_IN_SPLIT =
  'textarea, [contenteditable="true"], webview, input, [tabindex]:not([tabindex="-1"])'

/** Puts the keyboard in a split's current tab once it has drawn (two frames, as terminals need). */
export function focusSplitContent(worktreeId: string, groupId: string): void {
  const state = useAppStore.getState()
  const group = state.groupsByWorktree[worktreeId]?.find((candidate) => candidate.id === groupId)
  const tab = group?.activeTabId
    ? state.unifiedTabsByWorktree[worktreeId]?.find(
        (candidate) => candidate.id === group.activeTabId
      )
    : undefined
  if (tab?.contentType === 'terminal') {
    focusTerminalTabSurface(tab.entityId)
    return
  }
  if (tab?.contentType === 'agent-session') {
    requestNativeChatComposerFocus(tab.id)
    return
  }
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const body = document.querySelector(`[data-tab-group-body-id="${CSS.escape(groupId)}"]`)
      if (!body || body.contains(document.activeElement)) {
        return
      }
      body.querySelector<HTMLElement>(FOCUSABLE_IN_SPLIT)?.focus()
    })
  )
}

function focusSplit(worktreeId: string, groupId: string): void {
  useAppStore.getState().focusGroup(worktreeId, groupId)
  focusSplitContent(worktreeId, groupId)
}

function isShownIn(active: ActiveSplits): (groupId: string) => boolean {
  return (groupId) => !isPaneHiddenByScreen(active.state, active.worktreeId, groupId)
}

/** Focuses the split on `side`. Always true on the workspace view, so the key never types. */
export function focusSplitOnSide(side: SplitSide): boolean {
  const active = activeSplits()
  if (!active) {
    return false
  }
  const target = splitOnSide(active.layout, active.groupId, side, isShownIn(active))
  if (target) {
    useSplitZoom.getState().clear(active.worktreeId)
    focusSplit(active.worktreeId, target)
  }
  return true
}

/**
 * Moves the current tab into the split on `side`, or into a new split there when there is none.
 * A new split needs a second tab left behind, as the tab menu's "Move Tab to Split" does.
 */
export function moveTabToSplitOnSide(side: SplitSide): boolean {
  const active = activeSplits()
  if (!active) {
    return false
  }
  const { worktreeId, groupId } = active
  const tabId = active.state.groupsByWorktree[worktreeId]?.find(
    (group) => group.id === groupId
  )?.activeTabId
  if (!tabId) {
    return true
  }
  useSplitZoom.getState().clear(worktreeId)
  const target = splitOnSide(active.layout, groupId, side, isShownIn(active))
  if (target) {
    if (moveTabToGroup({ worktreeId, unifiedTabId: tabId, groupId: target })) {
      focusSplit(worktreeId, target)
    }
    return true
  }
  moveTabToNewPaneColumn({ worktreeId, unifiedTabId: tabId, groupId, direction: side })
  return true
}

/** Gives every split under the divider at `path` the same room ('' = the whole workspace). */
export function evenOutSplits(worktreeId: string, path = ''): void {
  const layout = useAppStore.getState().layoutByWorktree[worktreeId]
  const node = layout ? nodeAtPath(layout, path) : null
  if (!layout || !node) {
    return
  }
  for (const even of evenSplitRatios(node, path)) {
    const current = nodeAtPath(layout, even.path)
    const ratio = current?.type === 'split' ? (current.ratio ?? 0.5) : null
    if (ratio !== null && Math.abs(ratio - even.ratio) > 0.001) {
      // A chat room's divider keeps its own range and saves its width.
      setGroupRatioThroughLayoutOwner(
        worktreeId,
        even.path,
        fleetChatRoomSplitRatio(worktreeId, even.path, even.ratio)
      )
    }
  }
}

/** ⌃⌘=: evens out every split in the workspace on screen. */
export function evenOutActiveSplits(): boolean {
  const active = activeSplits()
  if (!active) {
    return false
  }
  evenOutSplits(active.worktreeId)
  return true
}

/** ⌃⌘↩: shows the focused split alone, or brings the others back. */
export function toggleSplitZoom(): boolean {
  const active = activeSplits()
  if (!active) {
    return false
  }
  const { worktreeId, layout, groupId } = active
  const zooms = useSplitZoom.getState()
  if (zooms.byWorktree[worktreeId]) {
    zooms.clear(worktreeId)
  } else if (layout.type === 'split') {
    zooms.zoom(worktreeId, { groupId, panes: paneSetKey(splitGroupIds(layout)) })
  } else {
    return true
  }
  // The split draws again in its new place; give the keyboard back to it.
  focusSplitContent(worktreeId, groupId)
  return true
}
