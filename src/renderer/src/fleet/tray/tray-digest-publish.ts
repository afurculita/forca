// Forca fork: keeps the menu bar menu's "Needs you" list current, and does what is picked there.
import { useAppStore } from '@/store/index'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import type { TrayCommand } from '../../../../shared/fleet/tray/tray-digest'
import { navigateForcaUrl } from '../forca-url/navigate-forca-url'
import { openQuickChat } from '../chat-rooms/quick-chat/quick-chat-launch'
import { openChat } from '../spaces/SpaceRows'
import { switchToSpace } from '../spaces/space-actions'
import { spaceOfWorktree } from '../spaces/space-data'
import { useSpaces } from '../spaces/spaces-store'
import { buildTrayDigest, findTrayChat, TRAY_DIGEST_KEYS } from './tray-digest-build'

// Agent status moves often; the menu needs it only to be about right within a moment.
const PUBLISH_DELAY_MS = 500

function runCommand(command: TrayCommand): void {
  if (command.kind === 'tasks') {
    void navigateForcaUrl('forca://tasks')
    return
  }
  if (command.kind === 'new-chat') {
    if (!openQuickChat()) {
      void navigateForcaUrl('forca://newtab')
    }
    return
  }
  const state = useAppStore.getState()
  const row = findTrayChat(state, command.key)
  if (!row) {
    return
  }
  const space = spaceOfWorktree(state, row.tab.worktreeId)
  if (space && useSpaces.getState().on) {
    switchToSpace(space)
  }
  openChat(row, row.tab.id, row.activationPaneKey ?? row.paneKey)
}

/** Starts sending who needs you to main; returns the stop. */
export function publishTrayDigest(): () => void {
  const api = window.api.fleet?.tray
  if (!api) {
    return () => {}
  }
  let timer: ReturnType<typeof setTimeout> | null = null
  let sent = ''
  const publish = (): void => {
    timer = null
    const digest = buildTrayDigest(useAppStore.getState())
    const text = JSON.stringify(digest)
    if (text !== sent) {
      sent = text
      api.publish(digest)
    }
  }
  const schedule = (): void => {
    timer ??= setTimeout(publish, PUBLISH_DELAY_MS)
  }
  // The projection object stays the same while statuses change; its own feed says when.
  let stopProjection = useAppStore
    .getState()
    .agentStatusByPaneKey.projection.subscribeChanges(schedule)
  let projection = useAppStore.getState().agentStatusByPaneKey.projection
  const stopStore = subscribeAppStoreKeys(TRAY_DIGEST_KEYS, () => {
    const next = useAppStore.getState().agentStatusByPaneKey.projection
    if (next !== projection) {
      stopProjection()
      projection = next
      stopProjection = next.subscribeChanges(schedule)
    }
    schedule()
  })
  const stopCommands = api.onCommand(runCommand)
  schedule()
  return () => {
    if (timer) {
      clearTimeout(timer)
    }
    stopProjection()
    stopStore()
    stopCommands()
  }
}
