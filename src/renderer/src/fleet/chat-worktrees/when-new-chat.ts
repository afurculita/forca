// Forca fork: wait for the session id of a chat that is about to open in a workspace.
import { useAppStore } from '@/store'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import type { AppState } from '@/store/types'

// A host can take a few seconds to give the new chat its session id.
const NEW_CHAT_WAIT_MS = 20_000

const chatIdsIn = (
  state: Pick<AppState, 'unifiedTabsByWorktree'>,
  worktreeId: string
): Set<string> =>
  new Set(
    (state.unifiedTabsByWorktree[worktreeId] ?? []).flatMap((tab) =>
      tab.contentType === 'agent-session' && tab.entityId ? [tab.entityId] : []
    )
  )

/** Calls `done` with the session id of the first chat that was not in the workspace before. */
export function whenNewChat(worktreeId: string, done: (chatId: string) => void): void {
  const before = chatIdsIn(useAppStore.getState(), worktreeId)
  const find = (state: Pick<AppState, 'unifiedTabsByWorktree'>) =>
    [...chatIdsIn(state, worktreeId)].find((id) => !before.has(id)) ?? null
  const stop = subscribeAppStoreKeys(['unifiedTabsByWorktree'], () => {
    const found = find(useAppStore.getState())
    if (found) {
      finish()
      done(found)
    }
  })
  const timer = setTimeout(() => finish(), NEW_CHAT_WAIT_MS)
  const finish = (): void => {
    stop()
    clearTimeout(timer)
  }
}
