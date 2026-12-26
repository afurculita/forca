// Forca fork (FOR-545): one entry of a task's story, and which filter chip shows it.
import type { ChatFacts } from '../../../../../../../shared/fleet/trackers/chat-facts-types'
import type { TaskCommit } from '../../../../../../../shared/fleet/trackers/task-commits'
import type {
  CheckOutcome,
  TaskActor
} from '../../../../../../../shared/fleet/trackers/task-history'

export const STORY_FILTERS = ['all', 'chats', 'commits', 'decisions', 'comments'] as const
export type StoryFilter = (typeof STORY_FILTERS)[number]
type StoryGroup = Exclude<StoryFilter, 'all'>

export type StoryChat = { sessionId: string; facts: ChatFacts | null; nth: number }

export type StoryBase = { id: string; at: string; derived: boolean; actor: TaskActor }

export type StoryEntry = StoryBase &
  (
    | { kind: 'created' }
    | {
        kind: 'status'
        move: 'status' | 'started' | 'tidy'
        from: string | null
        to: string
        /** The chat this start opened, when one was linked right after. */
        chat: StoryChat | null
      }
    | { kind: 'chat'; chat: StoryChat }
    | {
        kind: 'asked'
        /** Set for a question asked in a task made from this one. */
        child: { key: string; title: string } | null
        answer: { text: string; option: string | null; at: string; actor: TaskActor } | null
      }
    | { kind: 'answered'; text: string; option: string | null }
    | {
        kind: 'check'
        outcome: CheckOutcome | null
        note: string | null
        child: { key: string; title: string } | null
      }
    | { kind: 'follow-up'; child: string; title: string | null }
    | { kind: 'commits'; commits: TaskCommit[] }
    | { kind: 'comment'; body: string; handoff: boolean }
    /** `status`: the status it moved to as it finished, told in the same entry. */
    | { kind: 'finished'; handoff: string; status: string | null }
    | { kind: 'goal'; from: string | null; to: string | null }
    | { kind: 'unlinked'; sessionId: string }
  )

export function storyGroup(entry: StoryEntry): StoryGroup | null {
  switch (entry.kind) {
    case 'chat':
      return 'chats'
    case 'status':
      return entry.chat ? 'chats' : null
    case 'commits':
      return 'commits'
    case 'asked':
    case 'answered':
    case 'check':
      return 'decisions'
    case 'comment':
      return 'comments'
    default:
      return null
  }
}
