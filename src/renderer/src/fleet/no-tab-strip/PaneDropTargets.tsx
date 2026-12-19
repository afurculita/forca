import { useMemo, useState } from 'react'
import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { tabGroupBodyAnchorName } from '@/components/tab-group/retained-pane/tab-group-body-anchor'
import { moveTabToGroup } from '@/components/tab-bar/pane-actions/tab-move-to-pane-column'
import { dropTabThroughLayoutOwner } from '@/runtime/workspace-layout/commands/tab-group-layout-owner-commands'
import { mirrorWebRuntimeTabMove } from '@/runtime/web-session-tabs-sync/placement/web-runtime-tab-move-mirror'
import { roomRowDropProps, useRoomRowDrag } from '../chat-rooms/room-row-drag-store'
import { paneTakesView } from '../chat-rooms/room-panes'
import { useChatRoomView } from '../chat-rooms/use-chat-room-view'
import { useScreens } from '../chat-rooms/screen-store'
import { paneDropOffer, zoneAt, type PaneDropZone } from './pane-drop-model'
import { useSidebarOnlyTabs } from './use-sidebar-only-tabs'

const INSET = 6

/** Drops a tab into a pane, or into a new split on one of its sides, as a strip drag did. */
export function dropTabOnPane(
  worktreeId: string,
  tabId: string,
  groupId: string,
  zone: PaneDropZone
): void {
  const state = useAppStore.getState()
  if (zone === 'center') {
    if (moveTabToGroup({ worktreeId, unifiedTabId: tabId, groupId }) === 'moved') {
      state.activateTab(tabId, { worktreeId })
      state.focusGroup(worktreeId, groupId)
    }
    return
  }
  if (dropTabThroughLayoutOwner(worktreeId, { kind: 'split', tabId, groupId, direction: zone })) {
    return
  }
  if (state.dropUnifiedTab(tabId, { groupId, splitDirection: zone })) {
    mirrorWebRuntimeTabMove({
      kind: 'split',
      worktreeId,
      tabId,
      targetGroupId: groupId,
      splitDirection: zone
    })
  }
}

/**
 * Overlay part (no-tab-strip.md, step 3): with tabs switched from the sidebar only, a sidebar row
 * (or a pane head's title) being dragged shows a target over each pane. Its middle moves the tab
 * into that pane; its edges split the pane on that side. Web views swallow drags, so the targets
 * sit over them only while a drag is on.
 */
export function PaneDropTargets({ worktreeId }: { worktreeId: string }): React.JSX.Element | null {
  const on = useSidebarOnlyTabs(worktreeId)
  const room = useChatRoomView(worktreeId)
  const drag = useRoomRowDrag((s) => (s.drag?.worktreeId === worktreeId ? s.drag : null))
  const groups = useAppStoreKey('groupsByWorktree', (all) => all[worktreeId])
  const tabs = useAppStoreKey('unifiedTabsByWorktree', (all) => all[worktreeId])
  const tab = drag ? tabs?.find((entry) => entry.id === drag.tabId) : undefined
  // An outside split on screen takes rows at the screen's edges only (ScreenEdgeDrops); a chat's
  // row never moves into a pane.
  const split = useScreens((s) => s.screens[worktreeId]?.kind === 'split')
  if (!on || room || split || !drag || !tab || !groups || tab.contentType === 'agent-session') {
    return null
  }
  const tabsInTabPane = (tabs ?? []).filter((entry) => entry.groupId === tab.groupId).length
  return (
    <>
      {groups.map((group) => {
        const offer = paneDropOffer({
          paneId: group.id,
          tabPaneId: tab.groupId,
          tabsInTabPane,
          paneTakesTab: paneTakesView(groups, group.id, tab)
        })
        return offer.center || offer.edges ? (
          <PaneTarget
            key={group.id}
            worktreeId={worktreeId}
            groupId={group.id}
            centerAllowed={offer.center}
          />
        ) : null
      })}
    </>
  )
}

function PaneTarget({
  worktreeId,
  groupId,
  centerAllowed
}: {
  worktreeId: string
  groupId: string
  centerAllowed: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const [zone, setZone] = useState<PaneDropZone | null>(null)
  const style = useMemo((): React.CSSProperties => {
    const anchor = tabGroupBodyAnchorName(groupId)
    return {
      position: 'absolute',
      top: `calc(anchor(${anchor} top) + ${INSET}px)`,
      bottom: `calc(anchor(${anchor} bottom) + ${INSET}px)`,
      left: `calc(anchor(${anchor} left) + ${INSET}px)`,
      right: `calc(anchor(${anchor} right) + ${INSET}px)`,
      zIndex: 55
    }
  }, [groupId])
  const drop = roomRowDropProps(
    () => true,
    (dragged) => {
      if (zone) {
        dropTabOnPane(worktreeId, dragged.tabId, groupId, zone)
      }
    }
  )
  const labels: Record<PaneDropZone, string> = {
    center: t('fleet.noTabStrip.dropHere', 'Move here'),
    left: t('fleet.noTabStrip.splitLeft', 'Split left'),
    right: t('fleet.noTabStrip.splitRight', 'Split right'),
    up: t('fleet.noTabStrip.splitUp', 'Split up'),
    down: t('fleet.noTabStrip.splitDown', 'Split down')
  }
  return (
    <div
      data-pane-drop={groupId}
      data-pane-drop-zone={zone ?? undefined}
      style={style}
      onDragOver={(event) => {
        const box = event.currentTarget.getBoundingClientRect()
        setZone(
          zoneAt(
            (event.clientX - box.left) / box.width,
            (event.clientY - box.top) / box.height,
            centerAllowed
          )
        )
        drop.onDragOver(event)
      }}
      onDragLeave={() => setZone(null)}
      onDrop={(event) => {
        drop.onDrop(event)
        setZone(null)
      }}
      className="rounded-lg border-2 border-dashed border-primary/40 bg-background/30"
    >
      {zone ? (
        <div
          className={cn(
            'pointer-events-none absolute grid place-items-center rounded-md border-2 border-primary bg-primary/15 text-sm text-foreground',
            zone === 'center' && 'inset-0',
            zone === 'left' && 'inset-y-0 start-0 w-1/2',
            zone === 'right' && 'inset-y-0 end-0 w-1/2',
            zone === 'up' && 'inset-x-0 top-0 h-1/2',
            zone === 'down' && 'inset-x-0 bottom-0 h-1/2'
          )}
        >
          {labels[zone]}
        </div>
      ) : null}
    </div>
  )
}
