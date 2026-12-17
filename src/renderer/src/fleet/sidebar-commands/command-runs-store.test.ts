import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

// The app store, cut down to what the command runs read: which ptys each tab owns.
const app: { ptyIdsByTabId: Record<string, string[]> } = { ptyIdsByTabId: {} }
const keyListeners: (() => void)[] = []

vi.mock('@/store/index', () => ({ useAppStore: { getState: () => app } }))
vi.mock('@/store/use-app-store-keys', () => ({
  subscribeAppStoreKeys: (_keys: readonly string[], listener: () => void) => {
    keyListeners.push(listener)
    return () => {}
  }
}))

vi.stubGlobal('window', new EventTarget())

const { listenForFinishedCommands, useCommandRuns } = await import('./command-runs-store')
const { noteUnconsumedCommandFinished } = await import('./unconsumed-command-finished')

function linkPty(tabId: string, ptyId: string): void {
  app.ptyIdsByTabId = { ...app.ptyIdsByTabId, [tabId]: [ptyId] }
  for (const listener of keyListeners) {
    listener()
  }
}

function endCommand(ptyId: string, exitCode: number): void {
  noteUnconsumedCommandFinished({ ptyId, facts: [{ kind: 'command-finished', exitCode }] })
}

function startRun(tabId: string): void {
  useCommandRuns
    .getState()
    .start({ tabId, worktreeId: 'w1', commandKey: 'k1', label: 'Break build', command: 'false' })
}

describe('command runs follow a command that ends before its pane listens', () => {
  beforeAll(() => listenForFinishedCommands())
  beforeEach(() => {
    vi.useRealTimers()
    useCommandRuns.setState({ runs: {} })
    app.ptyIdsByTabId = {}
  })

  it('ends the run at once when the tab already owns the pty', () => {
    startRun('t1')
    linkPty('t1', 'p1')
    endCommand('p1', 1)
    expect(useCommandRuns.getState().runs.t1?.exitCode).toBe(1)
  })

  it('ends the run when the tab gets its pty just after the command ended', () => {
    startRun('t2')
    endCommand('p2', 1)
    expect(useCommandRuns.getState().runs.t2?.endedAt).toBeNull()
    linkPty('t2', 'p2')
    expect(useCommandRuns.getState().runs.t2?.exitCode).toBe(1)
    expect(useCommandRuns.getState().runs.t2?.endedAt).not.toBeNull()
  })

  it('does not give an old end to a run that started after it', () => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000)
    endCommand('p3', 1)
    vi.setSystemTime(2_000)
    startRun('t3')
    linkPty('t3', 'p3')
    expect(useCommandRuns.getState().runs.t3?.endedAt).toBeNull()
  })

  it('forgets an end whose tab never shows up', () => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000)
    startRun('t4')
    endCommand('p4', 1)
    vi.setSystemTime(1_000 + 16_000)
    linkPty('t4', 'p4')
    expect(useCommandRuns.getState().runs.t4?.endedAt).toBeNull()
  })
})
