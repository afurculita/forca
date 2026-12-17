import { useAppStore } from '@/store/index'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { landIn } from './land-in'
import { useLinkRouting } from './link-routing-store'
import { namedSpaces, spaceNamedIn, spaceWorkspace } from './link-spaces'

/**
 * Forca fork (fleet/plans/link-routing.md, step 7, "meetings"): a Zoom or Meet link already went to
 * its app. If its calendar event names a project, that project's space opens too, with the notes
 * doc attached to the event. Quiet landing keeps the notes in the background.
 */
export async function openMeetingSpace(url: string): Promise<void> {
  const api = window.api.fleet?.linkRouting
  if (!api || !useLinkRouting.getState().smart.meetings) {
    return
  }
  const event = await api.meetingEvent(url)
  if (!event) {
    return
  }
  const state = useAppStore.getState()
  const space = spaceNamedIn(event, namedSpaces(state))
  const worktreeId = space ? spaceWorkspace(state, space.id) : null
  if (!space || !worktreeId) {
    return
  }
  const before = state.activeWorktreeId
  if (event.notesUrl) {
    const reason = { clue: 'meeting-event' as const, title: event.title, space: space.name }
    landIn(event.notesUrl, worktreeId, null, reason, before, null)
    return
  }
  if (worktreeId !== before && useLinkRouting.getState().landing !== 'quiet') {
    activateAndRevealWorkspace(worktreeId)
  }
}
