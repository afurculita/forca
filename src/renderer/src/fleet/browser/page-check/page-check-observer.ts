import { workspacePortScanKeyForTarget } from '@/lib/workspace-ports/workspace-port-scan-requests'
import { useAppStore } from '@/store/index'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import type { AppState } from '@/store/types'
import { findKnownWorktreeById } from '@/store/slices/worktrees/listing/detected-worktree-meta'
import type { AgentStatusState } from '../../../../../shared/agent-status/contracts/agent-status-types'
import type { FleetPageShot } from '../../../../../shared/fleet/page-check'
import { localPageToCheck, paneTarget, paneWorktreeId, turnEdge } from './page-check-model'
import { pageCheckEnabled } from './page-check-setting'
import { pageCheckOf, setPageCheck, type PageCheckEntry } from './page-check-store'
import { toastPageCheck } from './page-check-send'

// Forca fork (LOCAL-268): watches agents' turns. When a turn starts in a workspace with an open
// local page that this workspace serves, it notes the worktree's files and a "before" screenshot.
// When that turn ends and files changed, main reloads the page and checks it; the result shows in
// the agent's chat. One check per turn, none when nothing changed, and nothing is sent to the
// agent unless the person asks, so an agent fixing errors never sets off a loop of checks.

const LOCAL_SCAN_KEY = workspacePortScanKeyForTarget({ kind: 'local' })

type Turn = {
  base: Omit<PageCheckEntry, 'phase'>
  worktreePath: string
  fingerprint: Promise<string | null>
  before: Promise<FleetPageShot | null>
}

const lastStates = new Map<string, AgentStatusState>()
const turns = new Map<string, Turn>()

function api() {
  return window.api.fleet?.pageErrors.check ?? null
}

function startTurn(state: AppState, paneKey: string, entry: { worktreeId?: string }): void {
  const check = api()
  const target = paneTarget(paneKey)
  const worktreeId = target ? paneWorktreeId(entry, target, state.unifiedTabsByWorktree) : null
  if (!check || !target || !worktreeId) {
    return
  }
  const page = localPageToCheck(
    state.browserTabsByWorktree[worktreeId],
    state.workspacePortScansByKey[LOCAL_SCAN_KEY]?.ports,
    worktreeId
  )
  const worktreePath = findKnownWorktreeById(state, worktreeId)?.path
  if (!page || !worktreePath) {
    return
  }
  // A new turn makes the last check old news.
  setPageCheck(paneKey, null)
  turns.set(paneKey, {
    base: { worktreeId, target, ...page },
    worktreePath,
    fingerprint: check.fingerprint(worktreePath).catch(() => null),
    before: check.shot(page.browserPageId, 'before').catch(() => null)
  })
}

async function endTurn(paneKey: string, turn: Turn): Promise<void> {
  const check = api()
  if (!check) {
    return
  }
  const [was, now] = await Promise.all([
    turn.fingerprint,
    check.fingerprint(turn.worktreePath).catch(() => null)
  ])
  if (!was || !now || was === now) {
    return
  }
  const checking: PageCheckEntry = { ...turn.base, phase: 'checking' }
  setPageCheck(paneKey, checking)
  const [result, before] = await Promise.all([
    check.check(turn.base.browserPageId).catch(() => null),
    turn.before
  ])
  // A new turn that started meanwhile owns the card now.
  if (pageCheckOf(paneKey) !== checking) {
    return
  }
  setPageCheck(paneKey, result ? { ...turn.base, phase: 'ready', result, before } : null)
  if (result && turn.base.target.kind === 'terminal') {
    toastPageCheck(paneKey)
  }
}

function onStatuses(state: AppState): void {
  const enabled = pageCheckEnabled()
  const seen = new Set<string>()
  for (const entry of state.agentStatusByPaneKey.values()) {
    const { paneKey } = entry
    seen.add(paneKey)
    const previous = lastStates.get(paneKey)
    lastStates.set(paneKey, entry.state)
    const edge = enabled ? turnEdge(previous, entry) : null
    if (edge === 'start' && !turns.has(paneKey)) {
      startTurn(state, paneKey, entry)
    } else if (edge === 'end' || edge === 'cancel') {
      const turn = turns.get(paneKey)
      turns.delete(paneKey)
      if (turn && edge === 'end') {
        void endTurn(paneKey, turn)
      }
    }
  }
  for (const paneKey of lastStates.keys()) {
    if (!seen.has(paneKey)) {
      lastStates.delete(paneKey)
      turns.delete(paneKey)
    }
  }
  if (!enabled) {
    turns.clear()
  }
}

/** Starts watching agents' turns. Called once when the window starts; returns its stop. */
export function installPageCheckObserver(): () => void {
  return subscribeAppStoreKeys(['agentStatusByPaneKey'], () => onStatuses(useAppStore.getState()))
}
