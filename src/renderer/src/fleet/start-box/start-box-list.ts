// Forca fork (fleet/plans/start-box-results.md): which panes draw the Start box's own sidebar list.
import type { Bot } from '../../../../shared/bot-types'
import type { BotGroup } from '../../../../shared/bots/bot-group'
import { isFloatingWorkspaceId } from '../../../../shared/workspace/identity/floating-workspace-worktree'

/**
 * A bot's home, a bot group's home and the floating panel show a different "+" menu. They keep
 * the floating menu until they get their own check (the user's call, 2026-12-18).
 */
export function startBoxListAllowed(
  worktreeId: string,
  bot: Bot | null,
  botGroup: BotGroup | null
): boolean {
  return bot === null && botGroup === null && !isFloatingWorkspaceId(worktreeId)
}

/**
 * The tab bar's close-focus step expects the menu's close event; the own list makes one. A
 * cancelled one (an open in the background) drops the focus the tab bar had queued for it.
 */
export function startBoxCloseEvent(cancelled = false): Event {
  const event = new Event('start-box-close', { cancelable: true })
  if (cancelled) {
    event.preventDefault()
  }
  return event
}
