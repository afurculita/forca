// Forca fork: the quick-command runs started from the sidebar, kept for this window only. A run is
// keyed by its terminal tab; it ends when the shell reports the command finished (OSC 133;D).
import { create } from 'zustand'
import {
  ORCA_TERMINAL_COMMAND_FINISHED_EVENT,
  type TerminalCommandFinishedEventDetail
} from '@/lib/terminal/output/terminal-command-finished-event'
import type { CommandRun } from './command-runs-model'
import { useAppStore } from '@/store/index'
import { setUnconsumedCommandFinishedListener } from './unconsumed-command-finished'

type CommandRunsState = {
  runs: Record<string, CommandRun>
  start: (
    run: Pick<CommandRun, 'tabId' | 'worktreeId' | 'commandKey' | 'label' | 'command'>
  ) => void
  finish: (tabId: string, exitCode: number | null) => void
  markStopped: (tabId: string) => void
  setOutput: (tabId: string, output: { lastLine: string; localUrl: string | null }) => void
  dismiss: (tabId: string) => void
  /** Drops runs whose tab is gone. */
  keepOnly: (liveTabIds: ReadonlySet<string>) => void
}

function patch(
  runs: Record<string, CommandRun>,
  tabId: string,
  change: (run: CommandRun) => Partial<CommandRun>
): Record<string, CommandRun> {
  const run = runs[tabId]
  return run ? { ...runs, [tabId]: { ...run, ...change(run) } } : runs
}

export const useCommandRuns = create<CommandRunsState>((set) => ({
  runs: {},
  start: (run) =>
    set((state) => ({
      runs: {
        ...state.runs,
        [run.tabId]: {
          ...run,
          startedAt: Date.now(),
          endedAt: null,
          exitCode: null,
          stopped: false,
          lastLine: '',
          localUrl: null,
          dismissed: false
        }
      }
    })),
  finish: (tabId, exitCode) =>
    set((state) => ({
      runs: patch(state.runs, tabId, (run) =>
        run.endedAt === null ? { endedAt: Date.now(), exitCode } : {}
      )
    })),
  markStopped: (tabId) =>
    set((state) => ({ runs: patch(state.runs, tabId, () => ({ stopped: true })) })),
  setOutput: (tabId, output) =>
    set((state) => {
      const run = state.runs[tabId]
      if (!run || (run.lastLine === output.lastLine && run.localUrl === output.localUrl)) {
        return state
      }
      return { runs: patch(state.runs, tabId, () => output) }
    }),
  dismiss: (tabId) =>
    set((state) => ({ runs: patch(state.runs, tabId, () => ({ dismissed: true })) })),
  keepOnly: (liveTabIds) =>
    set((state) => {
      const kept = Object.values(state.runs).filter((run) => liveTabIds.has(run.tabId))
      if (kept.length === Object.keys(state.runs).length) {
        return state
      }
      return { runs: Object.fromEntries(kept.map((run) => [run.tabId, run])) }
    })
}))

let listening = false

/** Starts following finished commands once; the sidebar calls it when it first draws. */
export function listenForFinishedCommands(): void {
  if (listening || typeof window.addEventListener !== 'function') {
    return
  }
  listening = true
  setUnconsumedCommandFinishedListener((ptyId, exitCode) => {
    const ptyIdsByTabId = useAppStore.getState().ptyIdsByTabId
    const { runs, finish } = useCommandRuns.getState()
    for (const tabId of Object.keys(runs)) {
      if (ptyIdsByTabId[tabId]?.includes(ptyId)) {
        finish(tabId, exitCode)
      }
    }
  })
  window.addEventListener(ORCA_TERMINAL_COMMAND_FINISHED_EVENT, (event) => {
    const detail = (event as CustomEvent<TerminalCommandFinishedEventDetail>).detail
    if (detail?.tabId && useCommandRuns.getState().runs[detail.tabId]) {
      useCommandRuns.getState().finish(detail.tabId, detail.exitCode)
    }
  })
}
