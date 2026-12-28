// Forca fork: what the sidebar's run bar and command cards do (fleet/plans/sidebar-commands.md).
import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { translate } from '@/i18n/i18n'
import { runQuickCommandInNewTab } from '@/lib/terminal/quick-commands/run-quick-command-in-new-tab'
import type { HostedTerminalQuickCommand } from '@/lib/terminal/quick-commands/use-terminal-quick-command-hosts'
import { writePtyOrHoldDuringRelease } from '@/runtime/window-ownership/pty-ownership-release-hold'
import { readTerminalContextText } from '@/lib/agent-session/context/terminal-context-text'
import {
  flattenTerminalQuickCommand,
  isTerminalAgentQuickCommand
} from '../../../../shared/terminal/quick-commands/terminal-quick-commands'
import { openUrlInSplit } from '../browser/new-tab/new-tab-open'
import { showTab } from '../chat-rooms/room-show'
import { useChatTabOwners } from '../chat-rooms/tab-owner-store'
import { getTabChatTerminal } from '../tab-chat/tab-chat-terminal-registry'
import { sendToTabRoomAgent } from '../tab-chat/hand-to-agent'
import { fixRequestPrompt, type CommandRun } from './command-runs-model'
import { useCommandRuns } from './command-runs-store'

const CTRL_C = '\x03'
const RESTART_WAIT_MS = 3000

/** Runs a quick command in a new terminal tab and, for shell commands, follows the run. */
export function runSidebarCommand(
  entry: HostedTerminalQuickCommand,
  worktreeId: string,
  groupId: string | null
): string | null {
  const tabIdsBefore = terminalTabIds(worktreeId)
  const launched = runQuickCommandInNewTab({
    command: entry.command,
    worktreeId,
    groupId,
    historyId: entry.key
  })
  // Agent prompts open a chat, which the sidebar already lists; only shell commands get a card.
  if (!launched || isTerminalAgentQuickCommand(entry.command)) {
    return null
  }
  // Upstream returns only whether a tab opened, so the new tab is the one that was not there before.
  const tabId = terminalTabIds(worktreeId).find((id) => !tabIdsBefore.includes(id))
  if (!tabId) {
    return null
  }
  useCommandRuns.getState().start({
    tabId,
    worktreeId,
    commandKey: entry.key,
    label: entry.command.label,
    command: flattenTerminalQuickCommand(entry.command).command
  })
  return tabId
}

function terminalTabIds(worktreeId: string): string[] {
  return (useAppStore.getState().tabsByWorktree[worktreeId] ?? []).map((tab) => tab.id)
}

/**
 * Starts the project's dev apps that are not running yet, each in its own terminal, and shares
 * every terminal with all rooms so no single chat owns them.
 */
export function startDevApps(
  entries: readonly HostedTerminalQuickCommand[],
  worktreeId: string,
  groupId: string | null
): void {
  for (const entry of entries) {
    if (isTerminalAgentQuickCommand(entry.command)) {
      continue
    }
    const tabId = runSidebarCommand(entry, worktreeId, groupId)
    const run = tabId ? useCommandRuns.getState().runs[tabId] : undefined
    const tab = run ? unifiedTabOf(run) : undefined
    if (tab) {
      useChatTabOwners.getState().share(worktreeId, tab.id)
    }
  }
}

/** Sends Ctrl+C to every run that is still going. */
export function stopAllRuns(runs: readonly CommandRun[]): void {
  for (const run of runs) {
    if (run.endedAt === null) {
      stopRun(run)
    }
  }
}

function ptyIdOf(tabId: string): string | null {
  return useAppStore.getState().ptyIdsByTabId[tabId]?.[0] ?? null
}

/** Sends Ctrl+C to the run's terminal. */
export function stopRun(run: CommandRun): void {
  const ptyId = ptyIdOf(run.tabId)
  if (!ptyId) {
    return
  }
  useCommandRuns.getState().markStopped(run.tabId)
  writePtyOrHoldDuringRelease(ptyId, CTRL_C, 'driving')
}

/** Runs the same command again in the same tab, stopping it first when it still runs. */
export async function restartRun(run: CommandRun): Promise<void> {
  const ptyId = ptyIdOf(run.tabId)
  if (!ptyId) {
    return
  }
  if (run.endedAt === null) {
    writePtyOrHoldDuringRelease(ptyId, CTRL_C, 'driving')
    const deadline = Date.now() + RESTART_WAIT_MS
    while (useCommandRuns.getState().runs[run.tabId]?.endedAt === null && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
  }
  useCommandRuns.getState().start(run)
  writePtyOrHoldDuringRelease(ptyId, `${run.command}\r`, 'driving')
}

function unifiedTabOf(run: CommandRun) {
  return (useAppStore.getState().unifiedTabsByWorktree[run.worktreeId] ?? []).find(
    (tab) => tab.contentType === 'terminal' && (tab.entityId === run.tabId || tab.id === run.tabId)
  )
}

/** Brings the run's terminal tab to the front. */
export function showRunTab(run: CommandRun): void {
  const tab = unifiedTabOf(run)
  if (tab) {
    showTab(run.worktreeId, tab.id)
  }
}

/** Opens the address a dev server printed in a browser split, in the workspace on screen. */
export function openRunUrl(run: CommandRun, worktreeId: string): void {
  if (run.localUrl) {
    openUrlInSplit(worktreeId || run.worktreeId, run.localUrl)
  }
}

/** The full text the run's terminal shows, or '' when it is not on screen. */
export function readRunOutput(tabId: string): string {
  const terminal = getTabChatTerminal(tabId)
  return terminal ? readTerminalContextText(terminal) : ''
}

/** Gives the failure and the end of its output to the room's agent. */
export async function askAgentToFix(run: CommandRun): Promise<void> {
  const tab = unifiedTabOf(run)
  if (!tab) {
    return
  }
  try {
    await sendToTabRoomAgent(tab, fixRequestPrompt(run, readRunOutput(run.tabId)))
    useCommandRuns.getState().dismiss(run.tabId)
  } catch (error) {
    toast.error(
      error instanceof Error
        ? error.message
        : translate('fleet.sidebarCommands.askFailed', 'The agent could not take this.')
    )
  }
}
