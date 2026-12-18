import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useTranslate } from '@/i18n/use-translate'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { TabWindowMenuItems } from '@/components/tab-bar/pane-actions/TabWindowMenuItems'
import { useTabWindowMenuModel } from '@/components/tab-bar/pane-actions/tab-window-menu-model'
import { dispatchWorkspaceTabCommand } from '@/lib/workspace/tabs/workspace-tab-commands'
import { captureWorkspaceEmptiedReaction } from '@/lib/workspace/tabs/close/workspace-emptied-reaction'
import { PaneAllowedTabsSubmenu } from '../pane-tab-kinds/PaneAllowedTabsMenu'
import { TabRowMenuItems } from '../browser/sidebar-tabs/TabRowMenuItems'
import type { TabRowMenuAt } from '../browser/sidebar-tabs/TabRowMenu'

/** Closes a split pane and its tabs, as the strip's "Close split pane" does. */
export function closeSplitPane(worktreeId: string, groupId: string): void {
  const whenEmptied = captureWorkspaceEmptiedReaction(worktreeId)
  const state = useAppStore.getState()
  for (const item of (state.unifiedTabsByWorktree[worktreeId] ?? []).filter(
    (entry) => entry.groupId === groupId
  )) {
    dispatchWorkspaceTabCommand({
      type: 'close',
      target: { kind: 'tab', worktreeId, tabId: item.id },
      skipEmptyCheck: true
    })
  }
  state.closeEmptyGroup(worktreeId, groupId)
  whenEmptied()
}

/**
 * The pane head's menu (no-tab-strip.md, step 2), opened by ⋯ or a right-click on the head: the
 * tab's own items (the same as its sidebar row's), then the pane's (window moves, which tabs it
 * takes, close split pane).
 */
export function PaneHeadMenu({
  worktreeId,
  groupId,
  tabId,
  inChat,
  split,
  at,
  onAtChange,
  onRename
}: {
  worktreeId: string
  groupId: string
  tabId: string | null
  inChat: boolean
  split: boolean
  at: TabRowMenuAt
  onAtChange: (at: TabRowMenuAt | null) => void
  onRename: () => void
}): React.JSX.Element {
  const close = (): void => onAtChange(null)
  return (
    <DropdownMenu modal={false} open onOpenChange={(open) => !open && close()}>
      {createPortal(
        <DropdownMenuTrigger asChild>
          <span
            aria-hidden
            className="pointer-events-none fixed size-0"
            style={{ left: at.x, top: at.y }}
          />
        </DropdownMenuTrigger>,
        document.body
      )}
      <DropdownMenuContent
        data-pane-head-menu={groupId}
        align="start"
        sideOffset={2}
        className="scrollbar-sleek max-h-[70vh] min-w-56 overflow-y-auto"
        onContextMenu={(event) => event.stopPropagation()}
      >
        {tabId ? (
          <TabRowMenuItems
            worktreeId={worktreeId}
            tabId={tabId}
            inChat={inChat}
            onDone={close}
            onRename={onRename}
          />
        ) : null}
        <PaneItems worktreeId={worktreeId} groupId={groupId} split={split} hasTab={!!tabId} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function PaneItems({
  worktreeId,
  groupId,
  split,
  hasTab
}: {
  worktreeId: string
  groupId: string
  split: boolean
  hasTab: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const windowModel = useTabWindowMenuModel({ worktreeId, tabId: null, groupId, scope: 'group' })
  const hasWindowItems =
    windowModel !== null && (windowModel.canMoveToNewWindow || windowModel.destinations.length > 0)
  return (
    <>
      {hasTab ? <DropdownMenuSeparator /> : null}
      <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
        {t('fleet.noTabStrip.thisPane', 'This pane')}
      </DropdownMenuLabel>
      {windowModel && hasWindowItems ? (
        <TabWindowMenuItems model={windowModel} menuKind="dropdown" />
      ) : null}
      {split ? (
        <>
          <PaneAllowedTabsSubmenu worktreeId={worktreeId} groupId={groupId} />
          <DropdownMenuItem
            data-pane-head-close-pane=""
            variant="destructive"
            onSelect={() => closeSplitPane(worktreeId, groupId)}
          >
            <X className="size-4" />
            {t('auto.components.tab.group.TabGroupPanel.closePaneColumn', 'Close split pane')}
          </DropdownMenuItem>
        </>
      ) : null}
    </>
  )
}
