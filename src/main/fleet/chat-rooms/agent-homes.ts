import {
  fleetOwnerChatKeys,
  type FleetAgentHomes,
  type FleetTabOwnerIds
} from '../../../shared/fleet/chat-rooms/tab-owner-ids'
import type { TerminalCreateOptions } from '../../runtime/terminal/launch/terminal-create-options'
import { allocateTerminalPaneIdentity } from '../../runtime/terminal/identity/runtime-terminal-pane-identity'
import { inCallerTabGroup } from '../../runtime/terminal/launch/caller-pane-placement'
import { getActiveRpcFleetOwner } from '../../runtime/rpc/callers/active-call'
import type { WorkspaceSessionState } from '../../../shared/workspace-session/workspace-session-state-types'
import { noteFleetComingTab } from './tab-owner-notify'

// Forca fork (FOR-448, fleet/plans/simple-screens.md "Rules for agents"): an agent's new terminal
// is made in its own chat's room, never where focus is. The window sends where each chat's room
// is (`FleetAgentHomes`); main reads it here when the agent's create comes in. No Electron import:
// upstream's headless runtime reaches this file too.

let homes: FleetAgentHomes = {}

export function setFleetAgentHomes(next: FleetAgentHomes): void {
  homes = next
}

/** The pane in `worktreeId` where the owner's agent views go, or null (placement as upstream). */
export function fleetAgentHomeGroup(
  worktreeId: string,
  owner: FleetTabOwnerIds | null | undefined
): string | null {
  const byChat = homes[worktreeId]
  if (!byChat) {
    return null
  }
  for (const key of fleetOwnerChatKeys(owner)) {
    const groupId = byChat[key]
    if (groupId) {
      return groupId
    }
  }
  return null
}

/**
 * Seam in `createTerminal`, in place of `inCallerTabGroup`. A terminal an agent makes with
 * `orca terminal create` (its chat named by the CLI), when its chat's room is known, is made at the
 * end of the room's first right-side pane, in the background, so what the person sees does not
 * change; the caller's pane no longer places it. Any other create is placed as upstream does.
 */
export function inAgentRoom<O extends TerminalCreateOptions>(
  session: WorkspaceSessionState | null,
  worktreeId: string,
  opts: O
): O {
  const call = getActiveRpcFleetOwner()
  const owner = call.method === 'terminal.create' ? call.owner : undefined
  const groupId = owner ? fleetAgentHomeGroup(worktreeId, owner) : null
  if (!owner || !groupId) {
    return inCallerTabGroup(session, worktreeId, opts)
  }
  return {
    ...opts,
    fleetOwner: owner,
    targetGroupId: groupId,
    presentation: 'background',
    focus: false,
    activate: false
  }
}

/**
 * Seam in `createTerminal`, in place of `allocateTerminalPaneIdentity`: an agent's terminal is
 * announced to the window before it is made, so it is never unowned for a moment.
 */
export function fleetOwnedPaneIdentity(
  worktreeId: string,
  opts: Pick<TerminalCreateOptions, 'fleetOwner' | 'tabId' | 'leafId'>
): ReturnType<typeof allocateTerminalPaneIdentity> {
  const identity = allocateTerminalPaneIdentity(opts)
  if (opts.fleetOwner) {
    noteFleetComingTab(opts.fleetOwner, { worktreeId, terminalTabId: identity.tabId })
  }
  return identity
}

/** Seam in the window's page create request: the chat whose agent ran `orca tab create`. */
export function fleetPageOwner(): { fleetOwner?: FleetTabOwnerIds } {
  const call = getActiveRpcFleetOwner()
  return call.method === 'browser.tabCreate' && call.owner ? { fleetOwner: call.owner } : {}
}
