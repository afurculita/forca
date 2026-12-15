import { useLayoutEffect } from 'react'
import { terminalViewMountTabIds } from '../workspace-mounting/terminal-provider-probe-holds'
import { useAnyBrowserGuestNeedsPaint } from '../../browser-pane/host-guest/retention/browser-guest-paint-retention'
import { NativeChatSurfaceHost } from '../../native-chat/pane/routing/NativeChatSurfaceHost'
import { WorktreeSplitSurface } from './TerminalWorktreeSplitSurface'
import { selectParkedEquivalentMountTabIds } from '../workspace-mounting/startup-terminal-tab-hold'
import { hasPendingBackgroundMounts } from '@/store/terminals/mounting/activation-deferred-tab-admission'
import type { TerminalController } from './use-terminal-controller'
// Forca fork: space tabs in a side pane beside the workspace in use (fleet/browser/space-tabs).
import {
  sidePaneLayout,
  sidePanePlacement,
  useSpaceSidePane
} from '@/fleet/browser/space-tabs/use-space-side-pane'
import {
  SpaceSidePaneChrome,
  SpaceSidePaneReopen
} from '@/fleet/browser/space-tabs/SpaceSidePaneChrome'

export function TerminalSplitWorkspaceSurfaces({
  controller
}: {
  controller: TerminalController
}): React.JSX.Element | null {
  const {
    activationDeferredMountTabIdsByWorktreeRef,
    activeGroupIdByWorktree,
    activeView,
    activityTerminalPortals,
    anyMountedWorktreeHasLayout,
    backgroundMountTabIdsByWorktreeRef,
    probeHoldsByWorktreeRef,
    effectiveActiveLayout,
    effectiveParkedTerminalWorktreeIds,
    forceParkedTerminalWorktreeIds,
    getEffectiveLayoutForWorktree,
    prewarmLeasesRef,
    measurableBackgroundWorktreeIdsRef,
    mountedWorktreeIdsRef,
    renderedActiveWorktreeId,
    startupTerminalTabHold,
    workspaceSurfaces
  } = controller
  // Every browser guest has this and TerminalSurface as ancestors; both must allow compositing for remote control to receive frames.
  const retainBrowserGuestPaint = useAnyBrowserGuestNeedsPaint(!effectiveActiveLayout)
  const spaceSidePane = useSpaceSidePane() // Forca fork
  const sidePane = activeView === 'terminal' ? spaceSidePane : null
  // Forca fork: once shown in the side pane, the workspace stays loaded like any visited one, so
  // closing the pane or moving on does not drop its pages; the usual parking rules then apply.
  const sidePaneWorktreeId = sidePane?.worktreeId ?? null
  useLayoutEffect(() => {
    if (sidePaneWorktreeId) {
      mountedWorktreeIdsRef.current.add(sidePaneWorktreeId)
    }
  }, [sidePaneWorktreeId, mountedWorktreeIdsRef])
  if (!anyMountedWorktreeHasLayout) {
    return null
  }
  const activeChatWorktreeId =
    activeView === 'terminal' && Boolean(effectiveActiveLayout) ? renderedActiveWorktreeId : null
  return (
    <div
      className={`relative flex flex-1 min-w-0 min-h-0 overflow-hidden${
        effectiveActiveLayout
          ? ''
          : retainBrowserGuestPaint
            ? ' opacity-0 pointer-events-none'
            : ' hidden'
      }`}
    >
      {workspaceSurfaces
        .filter(
          (workspace) =>
            // Forca fork: the side pane's workspace shows even before it was ever opened.
            workspace.id === sidePane?.worktreeId || mountedWorktreeIdsRef.current.has(workspace.id)
        )
        .map((workspace) => {
          const fullLayout = getEffectiveLayoutForWorktree(workspace.id)
          if (!fullLayout) {
            return null
          }
          // Forca fork: a pinned space tab's workspace shows only that tab's group in the pane.
          const layout = sidePaneLayout(workspace.id, sidePane, fullLayout)
          const inSidePane = sidePane?.worktreeId === workspace.id // Forca fork
          const isVisible =
            (activeView === 'terminal' && workspace.id === renderedActiveWorktreeId) || inSidePane // Forca fork: the side pane's surface shows too
          const shouldMeasureHiddenWorktree =
            !isVisible && measurableBackgroundWorktreeIdsRef.current.has(workspace.id)
          const shouldColdParkTerminalPanes =
            !isVisible &&
            !shouldMeasureHiddenWorktree &&
            effectiveParkedTerminalWorktreeIds.has(workspace.id)
          return (
            <WorktreeSplitSurface
              key={`tab-groups-${workspace.id}`}
              worktreeId={workspace.id}
              worktreePath={workspace.path}
              layout={layout}
              focusedGroupId={activeGroupIdByWorktree[workspace.id]}
              isVisible={isVisible}
              placement={sidePanePlacement(workspace.id, renderedActiveWorktreeId, sidePane)}
              windowChatSurface={!inSidePane}
              shouldMeasureHiddenWorktree={shouldMeasureHiddenWorktree}
              prewarmStage={
                shouldMeasureHiddenWorktree
                  ? (prewarmLeasesRef.current.get(workspace.id) ?? null)
                  : null
              }
              shouldColdParkTerminalPanes={shouldColdParkTerminalPanes}
              isForceParked={forceParkedTerminalWorktreeIds.has(workspace.id)}
              activityTerminalPortals={activityTerminalPortals}
              backgroundMountTabIds={terminalViewMountTabIds(
                probeHoldsByWorktreeRef.current,
                backgroundMountTabIdsByWorktreeRef.current,
                workspace.id
              )}
              hasPendingBackgroundMounts={hasPendingBackgroundMounts(
                backgroundMountTabIdsByWorktreeRef.current.get(workspace.id) ?? null
              )}
              activationDeferredMountTabIds={selectParkedEquivalentMountTabIds(
                activationDeferredMountTabIdsByWorktreeRef.current.get(workspace.id),
                startupTerminalTabHold,
                workspace.id
              )}
            />
          )
        })}
      {sidePane ? <SpaceSidePaneChrome pane={sidePane} /> : <SpaceSidePaneReopen />}
      <NativeChatSurfaceHost
        activeWorktreeId={activeChatWorktreeId}
        isTerminalViewActive={activeView === 'terminal'}
      />
    </div>
  )
}
