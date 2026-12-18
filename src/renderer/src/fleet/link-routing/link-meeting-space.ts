import { useAppStore } from '@/store/index'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { spaceLooks } from '../spaces/space-home'
import { landIn } from './land-in'
import { showLinkSuggestion } from './LinkSuggestionChip'
import { useLinkRouting } from './link-routing-store'
import { namedSpaces, spaceNamedIn, spaceWorkspace } from './link-spaces'

/**
 * Forca fork (fleet/plans/link-routing.md, step 7, "meetings"): a Zoom or Meet link already went to
 * its app. If its calendar event names a project, that project's space opens too, with the notes
 * doc attached to the event. Quiet landing keeps the notes in the background. A name that is short
 * or names more than one project only asks first (link-routing-next.md, step 7).
 */
/** The project a call's calendar event names, and its workspace; Try a link shows it too. */
export type MeetingSpace = {
  title: string
  notesUrl: string | null
  spaceId: string
  spaceName: string
  /** False when the name is short or names more than one project: then Forca only asks. */
  clear: boolean
  worktreeId: string
}

export async function meetingSpaceFor(url: string): Promise<MeetingSpace | null> {
  const api = window.api.fleet?.linkRouting
  if (!api || !useLinkRouting.getState().smart.meetings) {
    return null
  }
  const event = await api.meetingEvent(url)
  if (!event) {
    return null
  }
  const state = useAppStore.getState()
  const named = spaceNamedIn(event, namedSpaces(state))
  const worktreeId = named ? spaceWorkspace(state, named.space.id) : null
  return named && worktreeId
    ? {
        title: event.title,
        notesUrl: event.notesUrl ?? null,
        spaceId: named.space.id,
        spaceName: named.space.name,
        clear: named.clear,
        worktreeId
      }
    : null
}

export async function openMeetingSpace(url: string): Promise<void> {
  const found = await meetingSpaceFor(url)
  if (!found) {
    return
  }
  if (found.clear) {
    openFound(found)
    return
  }
  // An unclear name (link-routing-next.md, step 7): ask before opening anything.
  showLinkSuggestion({
    why: { kind: 'meeting', title: found.title },
    spaceName: found.spaceName,
    spaceColor: spaceLooks(found.spaceId)?.color ?? null,
    onMove: () => openFound(found)
  })
}

function openFound(found: MeetingSpace): void {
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
