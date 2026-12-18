// Forca fork: each child workspace's commits and uncommitted files, read in one main-process call
// (fleet/plans/child-workspaces.md, step 2). The child rows refresh it when an agent's turn ends,
// after a merge and when the window gets focus.
import { create } from 'zustand'
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { findKnownWorktreeById } from '@/store/slices/worktrees/listing/detected-worktree-meta'
import { resolveOwner } from '@/lib/workspace/ownership/resolve-owner'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { runtimeTargetForOwnerEnvironment } from '@/runtime/rpc/targets/runtime-client-target'
import type {
  ChildGitState,
  ChildStateRequest
} from '../../../../shared/fleet/chat-worktrees/worktree-merge-types'

const STATE_TIMEOUT_MS = 20_000
// The main call takes at most this many children at once.
const BATCH = 40

export const useChildStates = create<{ states: Record<string, ChildGitState> }>(() => ({
  states: {}
}))

/** A workspace on this computer that git can read here; null for another window's or server's. */
function localPath(state: AppState, worktreeId: string): string | null {
  const worktree = findKnownWorktreeById(state, worktreeId)
  if (!worktree?.path || worktree.isArchived) {
    return null
  }
  const owner = resolveOwner(state, { workspaceId: worktreeId })
  if (owner.kind !== 'resolved' || owner.owner.endpoint.kind === 'environment') {
    return null
  }
  const host = owner.owner.at
  return !host || host === 'local' ? worktree.path : null
}

function requestFor(state: AppState, childId: string): ChildStateRequest | null {
  const path = localPath(state, childId)
  if (!path) {
    return null
  }
  const parentId = state.worktreeLineageById[childId]?.parentWorktreeId
  const parentPath = parentId ? localPath(state, parentId) : null
  const baseRef = findKnownWorktreeById(state, childId)?.baseRef
  return {
    id: childId,
    path,
    ...(parentPath ? { parentPath } : {}),
    ...(baseRef ? { baseRef } : {})
  }
}

let running: Promise<void> | null = null
let queued = new Set<string>()

async function readStates(ids: readonly string[]): Promise<void> {
  const state = useAppStore.getState()
  const children = ids.flatMap((id) => requestFor(state, id) ?? [])
  for (let start = 0; start < children.length; start += BATCH) {
    const { states } = await callRuntimeRpc<{ states: Record<string, ChildGitState> }>(
      runtimeTargetForOwnerEnvironment(null),
      'fleetWorktreeMerge.childState',
      { children: children.slice(start, start + BATCH) },
      { timeoutMs: STATE_TIMEOUT_MS }
    )
    useChildStates.setState((current) => ({ states: { ...current.states, ...states } }))
  }
}

/** Reads these children's state again. Calls made while one runs are joined into one more read. */
export function refreshChildStates(ids: readonly string[]): Promise<void> {
  for (const id of ids) {
    queued.add(id)
  }
  if (running) {
    return running
  }
  running = (async () => {
    while (queued.size > 0) {
      const batch = [...queued]
      queued = new Set()
      // A failed read leaves the last known state; the next trigger tries again.
      await readStates(batch).catch(() => undefined)
    }
  })().finally(() => {
    running = null
  })
  return running
}

/** How many files are not committed in one workspace, or null when it can't be read here. */
export async function uncommittedFiles(worktreeId: string): Promise<number | null> {
  const path = localPath(useAppStore.getState(), worktreeId)
  if (!path) {
    return null
  }
  try {
    const { states } = await callRuntimeRpc<{ states: Record<string, ChildGitState> }>(
      runtimeTargetForOwnerEnvironment(null),
      'fleetWorktreeMerge.childState',
      { children: [{ id: worktreeId, path }] },
      { timeoutMs: STATE_TIMEOUT_MS }
    )
    const read = states[worktreeId]
    return read?.git ? read.edits : null
  } catch {
    return null
  }
}
