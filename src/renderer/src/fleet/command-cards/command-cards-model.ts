// Forca fork: which background commands get a card above the message box, and their words.
import type { AgentSessionCommandDetailTuple } from '../../../../shared/agent-session/background-tasks/agent-session-command-details'
import { commandDetailTupleOf } from '../../../../shared/agent-session/background-tasks/agent-session-command-details'
import type { AgentSessionBackgroundTaskRunState } from '../../../../shared/agent-session/background-tasks/agent-session-background-task-wire'
import type { AgentChildWorkView } from '../../../../shared/agent-status/child-work/agent-status-child-work-view'
import type { StructuredSessionBackgroundTasksView } from '../../../../shared/agent-session/view/structured-session-background-tasks-view'

/** A command that ended keeps its card this long, so its last output is seen. */
export const COMMAND_CARD_RECENT_MS = 15 * 60_000

export type CommandCardState = 'running' | 'waiting' | 'done' | 'failed' | 'stopped' | 'ended'

export type CommandCardEntry = {
  /** The card's key. */
  id: string
  /** The provider's task id: finds the output file and the Stop. */
  taskId: string | null
  label: string
  state: CommandCardState
  startedAt: number | null
  settledAt: number | null
  /** The provider's sentence about how it ended, when it sent one. */
  message: string | null
  /** Asks the host for the exact command, where it can return it. */
  detail: AgentSessionCommandDetailTuple | null
}

function runState(state: AgentSessionBackgroundTaskRunState | undefined): CommandCardState {
  switch (state) {
    case 'waiting':
    case 'blocked':
    case 'idle':
      return 'waiting'
    case 'done':
      return 'done'
    default:
      return 'running'
  }
}

function viewState(view: AgentChildWorkView): CommandCardState {
  if (view.membership === 'settled' || view.settledAt !== undefined) {
    switch (view.outcome) {
      case 'succeeded':
        return 'done'
      case 'failed':
        return 'failed'
      case 'cancelled':
        return 'stopped'
      default:
        return 'ended'
    }
  }
  return runState(view.state === 'unverifiable' ? undefined : view.state)
}

/** Every background item that is not a subagent gets a command card: commands, monitors,
 *  workflows and unclassified tasks. The chip counts all of them as "commands". */
function hasCommandCard(kind: string): boolean {
  return kind !== 'agent'
}

/** The chat's background commands, from the host's child views or, from an older host, its tasks. */
export function commandCardsFrom(view: StructuredSessionBackgroundTasksView): CommandCardEntry[] {
  if (view.children) {
    return view.children
      .filter((child) => hasCommandCard(child.kind))
      .map((child) => ({
        id: child.id,
        taskId: child.providerId ?? null,
        label: child.description?.trim() || child.name?.trim() || 'Command',
        state: viewState(child),
        startedAt: child.firstObservedAt || null,
        settledAt: child.settledAt ?? null,
        message: child.lastMessage?.trim() || null,
        detail: child.providerId ? commandDetailTupleOf(child) : null
      }))
  }
  return view.tasks
    .filter((task) => hasCommandCard(task.kind))
    .map((task) => ({
      id: task.id,
      taskId: task.id,
      label: task.description?.trim() || task.name?.trim() || 'Command',
      state: runState(task.state),
      startedAt: task.startedAt ?? null,
      settledAt: null,
      message: null,
      detail: null
    }))
}

export function commandCardIsLive(entry: CommandCardEntry): boolean {
  return entry.state === 'running' || entry.state === 'waiting'
}

/** Today's cards: every listed command, plus ones the host stopped listing (they ended) for a while.
 *  `kept` is the last call's answer; a command gone from the list is kept as ended from `now`. */
export function mergeCommandCards(
  kept: readonly CommandCardEntry[],
  current: readonly CommandCardEntry[],
  dismissed: ReadonlySet<string>,
  now: number
): CommandCardEntry[] {
  const listed = new Set(current.map((entry) => entry.id))
  const gone = kept
    .filter((entry) => !listed.has(entry.id))
    .map((entry) =>
      commandCardIsLive(entry) ? { ...entry, state: 'ended' as const, settledAt: now } : entry
    )
  return [...current, ...gone]
    .filter(
      (entry) =>
        !dismissed.has(entry.id) &&
        (commandCardIsLive(entry) || (entry.settledAt ?? now) > now - COMMAND_CARD_RECENT_MS)
    )
    .sort(
      (a, b) =>
        Number(commandCardIsLive(b)) - Number(commandCardIsLive(a)) ||
        (b.startedAt ?? 0) - (a.startedAt ?? 0)
    )
}

/** Ended cards drawn before the rest fold into one "N more" row, so a long run of finished
 *  commands cannot push the chat off screen. */
export const COMMAND_CARD_ENDED_SHOWN = 2

/** The cards to draw: every live one, then the newest ended ones unless `showAll`.
 *  `ended` counts every ended card, `hidden` the ones folded away. */
export function foldEndedCommandCards(
  entries: readonly CommandCardEntry[],
  showAll: boolean
): { shown: CommandCardEntry[]; ended: number; hidden: number } {
  const live = entries.filter(commandCardIsLive)
  const ended = entries.filter((entry) => !commandCardIsLive(entry))
  const keep = showAll ? ended.length : Math.min(ended.length, COMMAND_CARD_ENDED_SHOWN)
  return {
    shown: [...live, ...ended.slice(0, keep)],
    ended: ended.length,
    hidden: ended.length - keep
  }
}

/** "45s", "17m 3s", "1h 5m". */
export function commandCardElapsed(entry: CommandCardEntry, now: number): string | null {
  if (entry.startedAt === null) {
    return null
  }
  const end = commandCardIsLive(entry) ? now : (entry.settledAt ?? now)
  const seconds = Math.max(0, Math.round((end - entry.startedAt) / 1000))
  if (seconds < 60) {
    return `${seconds}s`
  }
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) {
    return `${minutes}m ${seconds % 60}s`
  }
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

/** True when the "N running" chip can hide: every live item has a card showing (subagents on
 *  subagent cards, everything else on command cards), the host's list is complete and the
 *  dock tray is closed. */
export function commandCardsCoverDock(
  view: StructuredSessionBackgroundTasksView,
  subagentCardsShown: boolean,
  commandCardsShown: boolean
): boolean {
  if (view.workerDock?.open || view.incomplete) {
    return false
  }
  // The cards are the whole view. The chip comes back only for live work with no card.
  // Finished work whose card has timed out or was closed is not worth a chip.
  const live = view.children
    ? view.children
        .filter((child) => child.membership !== 'settled' && child.settledAt === undefined)
        .map((child) => child.kind)
    : view.tasks.filter((task) => task.state !== 'done').map((task) => task.kind)
  return live.every((kind) => (kind === 'agent' ? subagentCardsShown : commandCardsShown))
}

// "[exited with code 0]", "Exited with code 3.", "exit code 1": the end marker some agents print.
const EXIT_MARKER =
  /^\[?\s*(?:process\s+)?exit(?:ed)?\s+(?:with\s+)?(?:exit\s+)?code\s+(-?\d+)\s*\]?\.?$/i

/** The exit code in an end-marker line, or null when the line is ordinary output. */
export function commandExitCode(line: string | null | undefined): number | null {
  const match = line?.trim().match(EXIT_MARKER)
  return match ? Number(match[1]) : null
}

export type CommandCardSummary = {
  /** The card's state, made definite by the exit code when the host could not say. */
  state: CommandCardState
  /** The exit code the command printed, when it printed one. */
  exitCode: number | null
  /** The last real output line (never the end marker), for the card's one-line view. */
  line: string | null
  /** The provider's sentence about how it ended, unless that was only the end marker. */
  message: string | null
}

/** What the card says about a command: a known exit code turns "ended, result unknown" into
 *  done or failed, and the raw "[exited with code N]" marker never shows as output. */
export function commandCardSummary(
  entry: CommandCardEntry,
  outputText: string | null
): CommandCardSummary {
  const lines = (outputText ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  let exitCode = commandExitCode(lines.at(-1))
  if (exitCode !== null) {
    lines.pop()
  } else {
    exitCode = commandExitCode(entry.message)
  }
  const message = commandExitCode(entry.message) === null ? entry.message : null
  const live = commandCardIsLive(entry)
  const state =
    !live && exitCode !== null && (entry.state === 'ended' || entry.state === 'done')
      ? exitCode === 0
        ? 'done'
        : 'failed'
      : entry.state
  return { state, exitCode: live ? null : exitCode, line: lines.at(-1) ?? message, message }
}
