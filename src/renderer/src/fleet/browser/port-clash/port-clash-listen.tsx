import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { findKnownWorktreeById } from '@/store/slices/worktrees/listing/detected-worktree-meta'
import type { FleetPortClashEvent } from '../../../../../shared/fleet/dev-server'
import { findTerminalTab } from '../dev-badge/dev-badge-model'
import { agentForTerminal } from '../new-tab/agent-links-model'
import { findPortHolder, nextFreePort } from './port-clash-model'
import { scanLocalPortsNow } from './port-clash-actions'
import { PortClashCard } from './PortClashCard'

// Forca fork (LOCAL-260): main reports a server that failed on a taken port; this window shows
// the card when the terminal is one of its own plain shells.

// Long enough to read and act; short, because Run again recalls the shell's last command.
const CARD_MS = 60_000
// The card on screen for each terminal, so a new failure replaces it.
const cardByPty = new Map<string, string>()

async function offerHelp(event: FleetPortClashEvent): Promise<void> {
  const state = useAppStore.getState()
  const worktree = findKnownWorktreeById(state, event.worktreeId)
  const terminal = findTerminalTab(
    event.ptyId,
    event.worktreeId,
    state.ptyIdsByTabId,
    state.tabsByWorktree
  )
  if (!worktree || !terminal) {
    return
  }
  // An agent reads its own errors; typing into its terminal would talk to the agent.
  const agent = agentForTerminal({
    ptyId: event.ptyId,
    ptyIdsByTabId: state.ptyIdsByTabId,
    statuses: state.agentStatusByPaneKey.values()
  })
  if (agent !== null) {
    return
  }
  const ports = await scanLocalPortsNow()
  // A fresh id per failure: Sonner does not show again an id it is still closing.
  const toastId = `forca-port-clash:${event.ptyId}:${event.at}`
  const previous = cardByPty.get(event.ptyId)
  if (previous) {
    toast.dismiss(previous)
  }
  cardByPty.set(event.ptyId, toastId)
  const dismiss = (): void => {
    toast.dismiss(toastId)
    if (cardByPty.get(event.ptyId) === toastId) {
      cardByPty.delete(event.ptyId)
    }
  }
  toast.custom(
    () => (
      <PortClashCard
        ptyId={event.ptyId}
        port={event.port}
        workspaceName={worktree.displayName}
        holder={findPortHolder(event.port, ports, event.worktreeId)}
        freePort={nextFreePort(event.port, ports)}
        onDismiss={dismiss}
      />
    ),
    { id: toastId, duration: CARD_MS, unstyled: true, closeButton: false, dismissible: true }
  )
}

/** Listens for servers that fail on a taken port. Called once when the window starts. */
export function registerFleetPortClash(): () => void {
  return (
    window.api.fleet?.devServer.onPortClash((event) => {
      void offerHelp(event)
    }) ?? (() => {})
  )
}
