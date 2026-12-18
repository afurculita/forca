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
/** The project a call's calendar event names, and its workspace; Try a link shows it too. */
export async function meetingSpaceFor(
  url: string
): Promise<{
  title: string
  notesUrl: string | null
  spaceName: string
  worktreeId: string
} | null> {
  const api = window.api.fleet?.linkRouting
  if (!api || !useLinkRouting.getState().smart.meetings) {
    return null
  }
  const event = await api.meetingEvent(url)
  if (!event) {
    return null
  }
  const state = useAppStore.getState()
  const space = spaceNamedIn(event, namedSpaces(state))
  const worktreeId = space ? spaceWorkspace(state, space.id) : null
  return space && worktreeId
    ? { title: event.title, notesUrl: event.notesUrl ?? null, spaceName: space.name, worktreeId }
    : null
}

export async function openMeetingSpace(url: string): Promise<void> {
  const found = await meetingSpaceFor(url)
  if (!found) {
    return
  }
  const { worktreeId } = found
  const event = { title: found.title, notesUrl: found.notesUrl }
  const space = { name: found.spaceName }
  const before = useAppStore.getState().activeWorktreeId
  if (event.notesUrl) {
    const reason = { clue: 'meeting-event' as const, title: event.title, space: space.name }
    landIn(event.notesUrl, worktreeId, null, reason, before, null)
    return
  }
  if (worktreeId !== before && useLinkRouting.getState().landing !== 'quiet') {
    activateAndRevealWorkspace(worktreeId)
  }
}
