import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import TabGroupPanel from './TabGroupPanel'
import {
  ALL_OUTER_EDGES,
  resolveTabGroupEdgesById,
  type TabGroupEdgeTouch
} from './panel/tab-group-frame'
import type { HoveredTabInsertion } from './drag/tab-insertion'
import { setGroupRatioThroughLayoutOwner } from '../../runtime/workspace-layout/commands/tab-group-layout-owner-commands'
import '../browser-pane/host-guest/drag/webview-drag-passthrough'
import { isPersonWorkspaceKey } from '../../../../shared/workspace/identity/person-workspace-key'
import { ResizeHandle } from '../pane-resize/PaneSplitResizeHandle'
import { MIN_SPLIT_RATIO } from '../pane-resize/pane-split-drag-ratio'
import { appStoreActions } from '@/store/actions'
import { fleetChatRoomSplitRatio } from '@/fleet/chat-rooms/chat-room-actions'
import { useChatRoomShownLayout } from '@/fleet/chat-rooms/use-chat-room-view'
import { isCardSplit, realSplitPath } from '@/fleet/chat-rooms/drawn-split-paths'
import { OutsideSplitCards } from '@/fleet/chat-rooms/OutsideSplitCards'
import { useSplitDivider } from '@/fleet/splits/use-split-divider'
import { useZoomedSplitLayout } from '@/fleet/splits/use-zoomed-split'
import { ZoomedSplitFrame } from '@/fleet/splits/ZoomedSplitFrame'

// A tab floor, both scroll buttons, + and pane actions.
const STRIP_FLOOR_WIDTH = 160

function SplitNode({
  node,
  nodePath: drawnPath,
  worktreeId,
  focusedGroupId,
  isWorktreeActive,
  hasSplitGroups,
  edgesByGroupId,
  reservedTopRightWidth,
  touchesTopRight,
  markdownAnnotationsEnabled,
  isTabDragActive,
  hoveredTabInsertion
}: {
  node: TabGroupLayoutNode
  nodePath: string
  worktreeId: string
  focusedGroupId?: string
  isWorktreeActive: boolean
  hasSplitGroups: boolean
  edgesByGroupId: ReadonlyMap<string, TabGroupEdgeTouch>
  reservedTopRightWidth: number | undefined
  touchesTopRight: boolean
  markdownAnnotationsEnabled: boolean
  isTabDragActive: boolean
  hoveredTabInsertion: HoveredTabInsertion | null
}): React.JSX.Element {
  const recordFeatureInteraction = appStoreActions.recordFeatureInteraction
  // Forca fork: a room draws its own panes only, so a split it draws may sit elsewhere in main's layout.
  const nodePath = realSplitPath(node) ?? drawnPath
  // Forca fork: a chat room's divider gets a tooltip and the room's 25–70% range; others even out on double-click.
  const chatRoomDivider = useSplitDivider(worktreeId, nodePath)

  // Forca fork: an outside split draws its parts as cards with a gap, each at its real place.
  if (isCardSplit(node)) {
    return (
      <OutsideSplitCards
        node={node}
        renderCard={(card, path) => (
          <SplitNode
            node={card}
            nodePath={path}
            worktreeId={worktreeId}
            focusedGroupId={focusedGroupId}
            isWorktreeActive={isWorktreeActive}
            hasSplitGroups={hasSplitGroups}
            edgesByGroupId={edgesByGroupId}
            reservedTopRightWidth={reservedTopRightWidth}
            touchesTopRight={touchesTopRight}
            markdownAnnotationsEnabled={markdownAnnotationsEnabled}
            isTabDragActive={isTabDragActive}
            hoveredTabInsertion={hoveredTabInsertion}
          />
        )}
      />
    )
  }

  if (node.type === 'leaf') {
    const edges = edgesByGroupId.get(node.groupId) ?? ALL_OUTER_EDGES
    // A host drawing its own window chrome sits away from the app's sidebars; a teammate's workspace reserves in its viewing row.
    const reserveAppChrome =
      reservedTopRightWidth === undefined && !isPersonWorkspaceKey(worktreeId)
    return (
      <TabGroupPanel
        groupId={node.groupId}
        worktreeId={worktreeId}
        isVisible={isWorktreeActive}
        // Retain hidden PTYs/layouts, but grant global terminal shortcuts only to the visible focused group.
        isFocused={isWorktreeActive && node.groupId === focusedGroupId}
        hasSplitGroups={hasSplitGroups}
        isTopEdge={edges.top}
        isShellTopStrip={edges.top && reserveAppChrome}
        outerEdges={edges}
        markdownAnnotationsEnabled={markdownAnnotationsEnabled}
        reservedRightWidth={edges.top && edges.right ? reservedTopRightWidth : undefined}
        reserveClosedExplorerToggleSpace={edges.top && edges.right && reserveAppChrome}
        reserveCollapsedSidebarHeaderSpace={edges.top && edges.left && reserveAppChrome}
        isTabDragActive={isTabDragActive}
        hoveredTabInsertion={
          hoveredTabInsertion?.groupId === node.groupId ? hoveredTabInsertion : null
        }
      />
    )
  }

  const isHorizontal = node.direction === 'horizontal'
  const ratio = node.ratio ?? 0.5
  // The top-right strip keeps room for its tabs and actions beside the host's chrome; nested splits keep their sibling.
  const secondPaneMinWidth =
    isHorizontal && touchesTopRight && reservedTopRightWidth !== undefined
      ? reservedTopRightWidth + STRIP_FLOOR_WIDTH
      : undefined

  return (
    <div
      className="flex flex-1 min-w-0 min-h-0 overflow-hidden"
      style={{ flexDirection: isHorizontal ? 'row' : 'column' }}
    >
      <div className="flex min-w-0 min-h-0 overflow-hidden" style={{ flex: `${ratio} 1 0%` }}>
        <SplitNode
          node={node.first}
          nodePath={nodePath.length > 0 ? `${nodePath}.first` : 'first'}
          worktreeId={worktreeId}
          focusedGroupId={focusedGroupId}
          isWorktreeActive={isWorktreeActive}
          hasSplitGroups={hasSplitGroups}
          edgesByGroupId={edgesByGroupId}
          reservedTopRightWidth={reservedTopRightWidth}
          touchesTopRight={touchesTopRight && !isHorizontal}
          markdownAnnotationsEnabled={markdownAnnotationsEnabled}
          isTabDragActive={isTabDragActive}
          hoveredTabInsertion={hoveredTabInsertion}
        />
      </div>
      <ResizeHandle
        direction={node.direction}
        ratio={ratio}
        // Groups resize from a 1px seam whose grab area reaches past the line.
        gutter
        // Hidden strips unmount; re-arm tab-row measurement when the workspace reveals.
        avoidTabRows={isHorizontal && isWorktreeActive}
        secondPaneMinWidth={secondPaneMinWidth}
        layoutKey={node.second}
        fleetChatRoom={chatRoomDivider}
        onResizeStart={() => recordFeatureInteraction('terminal-panes')}
        onRatioChange={(nextRatio) =>
          // Forca fork: a chat room's split keeps the chat at 25–70% and saves its width.
          setGroupRatioThroughLayoutOwner(
            worktreeId,
            nodePath,
            fleetChatRoomSplitRatio(worktreeId, nodePath, nextRatio)
          )
        }
      />
      <div
        className="flex min-w-0 min-h-0 overflow-hidden"
        style={{
          flex: `${1 - ratio} 1 0%`,
          minWidth:
            secondPaneMinWidth === undefined
              ? undefined
              : `min(${secondPaneMinWidth}px, ${(1 - MIN_SPLIT_RATIO) * 100}%)`
        }}
      >
        <SplitNode
          node={node.second}
          nodePath={nodePath.length > 0 ? `${nodePath}.second` : 'second'}
          worktreeId={worktreeId}
          focusedGroupId={focusedGroupId}
          isWorktreeActive={isWorktreeActive}
          hasSplitGroups={hasSplitGroups}
          edgesByGroupId={edgesByGroupId}
          reservedTopRightWidth={reservedTopRightWidth}
          touchesTopRight={touchesTopRight && isHorizontal}
          markdownAnnotationsEnabled={markdownAnnotationsEnabled}
          isTabDragActive={isTabDragActive}
          hoveredTabInsertion={hoveredTabInsertion}
        />
      </div>
    </div>
  )
}

/** Host this chrome-free tree in a sized flex container or panes collapse; the host owns drag scope and outer seams. */
export function TabGroupSplitNodeTree({
  layout: givenLayout,
  worktreeId,
  focusedGroupId,
  isWorktreeActive,
  isTabDragActive,
  hoveredTabInsertion,
  reservedTopRightWidth,
  markdownAnnotationsEnabled = true
}: {
  layout: TabGroupLayoutNode
  worktreeId: string
  focusedGroupId?: string
  isWorktreeActive: boolean
  isTabDragActive: boolean
  hoveredTabInsertion: HoveredTabInsertion | null
  /** Px width of chrome the host draws over the top-right strip, in place of the app's sidebar and window controls. */
  reservedTopRightWidth?: number
  /** Off for scratch workspaces (the floating panel) whose markdown is not a review surface. */
  markdownAnnotationsEnabled?: boolean
}): React.JSX.Element {
  // Forca fork: a room that fills the window draws as its split alone; a chat with nothing of its
  // own open draws as its chat pane alone. `rootPath` is the drawn root's place in givenLayout.
  // A zoomed split draws alone (fleet/plans/split-layouts.md).
  const {
    layout,
    path: rootPath,
    hiddenCount
  } = useZoomedSplitLayout(
    worktreeId,
    useChatRoomShownLayout(worktreeId, givenLayout),
    focusedGroupId
  )
  const hasSplitGroups = layout.type === 'split'
  const edgesByGroupId = resolveTabGroupEdgesById(layout)
  const tree = (
    <SplitNode
      node={layout}
      nodePath={rootPath}
      worktreeId={worktreeId}
      focusedGroupId={focusedGroupId}
      isWorktreeActive={isWorktreeActive}
      hasSplitGroups={hasSplitGroups}
      edgesByGroupId={edgesByGroupId}
      reservedTopRightWidth={reservedTopRightWidth}
      touchesTopRight
      markdownAnnotationsEnabled={markdownAnnotationsEnabled}
      isTabDragActive={isTabDragActive}
      hoveredTabInsertion={hoveredTabInsertion}
    />
  )
  return hiddenCount > 0 ? (
    <ZoomedSplitFrame worktreeId={worktreeId} hiddenCount={hiddenCount}>
      {tree}
    </ZoomedSplitFrame>
  ) : (
    tree
  )
}
