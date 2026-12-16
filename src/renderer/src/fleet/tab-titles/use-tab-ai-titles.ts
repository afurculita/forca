// Forca fork: short AI names (4 to 5 words) for the sidebar's open tabs. Tabs without a saved name
// are asked for in batches, one call at a time, after the list has settled for a moment.
import { useEffect, useState } from 'react'
import { useAppStore } from '@/store/index'
import { e2eConfig } from '@/app-shell/startup/e2e-config'
import { findWorktreeById } from '@/store/github/refresh/worktree-refresh'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { runtimeTargetForOwnerEnvironment } from '@/runtime/rpc/targets/runtime-client-target'
import {
  TAB_TITLES_BATCH,
  type TabTitleSource,
  type TabTitlesResult
} from '../../../../shared/fleet/tab-titles/tab-titles-prompt'
import { terminalTitleContext } from './terminal-title-context'
import { saveTabTitles, useTabTitles } from './tab-titles-store'
import { tabTitleSource, terminalCommandTitle, type TitleRow } from './tab-title-sources'

const SETTLE_MS = 1500
// An idle terminal with no output yet is looked at again after this long.
const RETRY_MS = 60_000
const TIMEOUT_MS = 90_000
// After a failed call (no sign-in, CLI missing), wait before asking again.
const FAILURE_PAUSE_MS = 5 * 60_000

type Wanted = { key: string; source: TabTitleSource }

// Test runs check tab text, so AI names stay off there unless a test turns them on.
export const TAB_TITLES_E2E_FLAG = 'forca.tabTitles.e2e'

function namesOn(): boolean {
  return !e2eConfig.exposeStore || localStorage.getItem(TAB_TITLES_E2E_FLAG) === 'on'
}

// Keys asked about this run: the model may skip a tab, and it is not asked again until a restart.
const asked = new Set<string>()
const queue: Wanted[] = []
let running = false
let pausedUntil = 0

async function pump(): Promise<void> {
  if (running || queue.length === 0 || Date.now() < pausedUntil) {
    return
  }
  running = true
  const batch = queue.splice(0, TAB_TITLES_BATCH)
  try {
    const result = await callRuntimeRpc<TabTitlesResult>(
      runtimeTargetForOwnerEnvironment(null),
      'fleetTabTitles.name',
      { tabs: batch.map((item) => item.source) },
      { timeoutMs: TIMEOUT_MS }
    )
    const titles: Record<string, string> = {}
    for (const item of batch) {
      const title = result?.titles?.[item.source.id]
      if (title) {
        titles[item.key] = title
      }
    }
    saveTabTitles(titles)
  } catch {
    pausedUntil = Date.now() + FAILURE_PAUSE_MS
    // Let these be asked again after the pause.
    for (const item of batch) {
      asked.delete(item.key)
    }
  } finally {
    running = false
  }
  void pump()
}

/** Each row's key, for rows whose tab can get an AI name. */
function rowKeys(
  worktreeId: string | null,
  rows: readonly TitleRow[]
): Map<string, { key: string; source: Omit<TabTitleSource, 'text'>; entityId: string }> {
  const keys = new Map<
    string,
    { key: string; source: Omit<TabTitleSource, 'text'>; entityId: string }
  >()
  if (!worktreeId) {
    return keys
  }
  const state = useAppStore.getState()
  const tabs = state.unifiedTabsByWorktree[worktreeId] ?? []
  const workspacePath = findWorktreeById(state, worktreeId)?.path ?? ''
  for (const row of rows) {
    const tab = tabs.find((candidate) => candidate.id === row.tabId)
    const found = tab ? tabTitleSource(tab, row, workspacePath) : null
    if (tab && found) {
      keys.set(row.tabId, { ...found, entityId: tab.entityId })
    }
  }
  return keys
}

/**
 * Queues the wanted rows that still lack a name and asks for them. Resolves true when a terminal
 * had nothing to read yet, so the caller looks again later.
 */
async function collect(
  worktreeId: string,
  rows: readonly TitleRow[],
  wanted: string
): Promise<boolean> {
  const current = rowKeys(worktreeId, rows)
  const workspacePath = findWorktreeById(useAppStore.getState(), worktreeId)?.path ?? ''
  let waiting = false
  for (const line of wanted.split('\u0000')) {
    const tabId = line.split('\n')[0] ?? ''
    const entry = current.get(tabId)
    if (!entry || asked.has(entry.key) || useTabTitles.getState().byKey[entry.key]) {
      continue
    }
    let extra: Pick<TabTitleSource, 'text' | 'where'> = {}
    if (entry.source.kind === 'terminal') {
      const { text, where } = await terminalTitleContext(tabId, entry.entityId, workspacePath)
      // An idle shell with no output says nothing yet: wait for output or a command.
      if (!text && !terminalCommandTitle(entry.source.title)) {
        waiting = true
        continue
      }
      extra = { ...(text ? { text } : {}), ...(where ? { where } : {}) }
    }
    if (asked.has(entry.key)) {
      continue
    }
    asked.add(entry.key)
    queue.push({ key: entry.key, source: { ...entry.source, ...extra } })
  }
  void pump()
  return waiting
}

/** The AI name for each row's tab id. A row without one keeps its own label. */
export function useTabAiTitles(
  worktreeId: string | null,
  rows: readonly TitleRow[]
): Record<string, string> {
  const byKey = useTabTitles((state) => state.byKey)
  const keys = namesOn() ? rowKeys(worktreeId, rows) : new Map()
  const titles: Record<string, string> = {}
  const missing: string[] = []
  for (const [tabId, entry] of keys) {
    const title = byKey[entry.key]
    if (title) {
      titles[tabId] = title
    } else if (!asked.has(entry.key)) {
      // The label is in here so a terminal is looked at again when its command changes.
      missing.push(`${tabId}\n${entry.key}\n${entry.source.title}`)
    }
  }
  const wanted = missing.join('\u0000')
  // Bumped to look again at terminals that had nothing to read.
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    if (!wanted || !worktreeId) {
      return
    }
    let cancelled = false
    let retryTimer: ReturnType<typeof setTimeout> | undefined
    const timer = setTimeout(() => {
      void collect(worktreeId, rows, wanted).then((waiting) => {
        if (waiting && !cancelled) {
          retryTimer = setTimeout(() => setRetry((count) => count + 1), RETRY_MS)
        }
      })
    }, SETTLE_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
      clearTimeout(retryTimer)
    }
    // `rows` is read when the timer fires; `wanted` already changes with every row that matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted, worktreeId, retry])
  return titles
}
