import { useAppStore } from '@/store/index'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { runtimeRpcTargetForAuthorityKey } from '@/runtime/rpc/targets/runtime-client-target'
import { getExecutionHostIdForWorktree } from '@/lib/workspace/ownership/worktree-runtime-owner'
import { useChatTabOwners } from './tab-owner-store'
import { readOnlySharedPtyIds } from './shared-tabs-model'

// What each workspace's runtime last heard, so an unchanged list is not sent again.
const sent = new Map<string, string>()
let queued = false

function sync(): void {
  queued = false
  const app = useAppStore.getState()
  const next = readOnlySharedPtyIds(
    useChatTabOwners.getState().byWorkspace,
    app.unifiedTabsByWorktree,
    app.ptyIdsByTabId
  )
  for (const worktreeId of new Set([...sent.keys(), ...next.keys()])) {
    const ptyIds = next.get(worktreeId) ?? []
    const key = ptyIds.join('\n')
    if (sent.get(worktreeId) === key || (!sent.has(worktreeId) && ptyIds.length === 0)) {
      continue
    }
    sent.set(worktreeId, key)
    const target = runtimeRpcTargetForAuthorityKey(
      getExecutionHostIdForWorktree(app, worktreeId)
    ) ?? { kind: 'local' as const }
    callRuntimeRpc(target, 'fleetSharedTabs.setReadOnlyTerminals', { worktreeId, ptyIds }).catch(
      (error: unknown) => {
        // Try again on the next change (a host still starting, or one without this method yet).
        sent.delete(worktreeId)
        console.warn('[forca] shared terminals: could not tell the runtime', error)
      }
    )
  }
}

function queueSync(): void {
  if (!queued) {
    queued = true
    queueMicrotask(sync)
  }
}

/**
 * Forca fork: keeps each workspace's runtime told which shared terminals agents may only read
 * (fleet/plans/shared-tabs.md, step 4). Main refuses `orca terminal send` to those.
 */
export function registerFleetSharedTerminalGuard(): () => void {
  const unsubs = [
    subscribeAppStoreKeys(['unifiedTabsByWorktree', 'ptyIdsByTabId'], queueSync),
    useChatTabOwners.subscribe(queueSync)
  ]
  queueSync()
  return () => unsubs.forEach((unsub) => unsub())
}
