// Forca fork: reads each running command's terminal once a second for its latest line and any
// local address it printed. A terminal that is not on screen keeps the last line it had.
import { useEffect } from 'react'
import { installWindowVisibilityInterval } from '@/lib/window-activity/window-visibility-interval'
import { findLocalUrl, lastOutputLine } from './command-runs-model'
import { useCommandRuns } from './command-runs-store'
import { readRunOutput } from './command-run-actions'

const READ_EVERY_MS = 1000

export function readRunsOutputOnce(): void {
  const { runs, setOutput } = useCommandRuns.getState()
  for (const run of Object.values(runs)) {
    if (run.endedAt !== null && run.lastLine) {
      continue
    }
    const text = readRunOutput(run.tabId)
    if (!text) {
      continue
    }
    setOutput(run.tabId, {
      lastLine: lastOutputLine(text, run.command),
      localUrl: run.localUrl ?? findLocalUrl(text)
    })
  }
}

export function useCommandRunOutput(active: boolean): void {
  useEffect(() => {
    if (!active) {
      return
    }
    readRunsOutputOnce()
    return installWindowVisibilityInterval({ run: readRunsOutputOnce, intervalMs: READ_EVERY_MS })
  }, [active])
}
