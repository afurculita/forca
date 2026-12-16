// Forca fork: each terminal tab's live pane manager, so the floating tab chat can read what the
// terminal shows. Upstream only keeps this map in e2e runs (window.__paneManagers).
import type { Terminal } from '@xterm/xterm'

type TerminalPaneSource = { getActivePane(): { terminal: Terminal } | null }

const managers = new Map<string, TerminalPaneSource>()

export function noteTabChatTerminalManager(tabId: string, manager: TerminalPaneSource): void {
  managers.set(tabId, manager)
}

export function forgetTabChatTerminalManager(tabId: string, manager: TerminalPaneSource): void {
  if (managers.get(tabId) === manager) {
    managers.delete(tabId)
  }
}

export function getTabChatTerminal(tabId: string): Terminal | null {
  return managers.get(tabId)?.getActivePane()?.terminal ?? null
}
