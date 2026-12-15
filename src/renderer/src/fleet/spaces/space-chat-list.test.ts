import { describe, expect, it } from 'vitest'
import { countChats, listChats, type ChatView } from './space-chat-list'
import type { ChatSort, ChatState } from './spaces-model'

type Chat = { id: string; state: ChatState; startedAt: number; at: number; workspace: string }

const DAY = 24 * 60 * 60_000
const chats: Chat[] = [
  // Finished a week ago: still listed, never hidden.
  { id: 'old', state: 'done', startedAt: 1, at: 2, workspace: 'main' },
  { id: 'work', state: 'working', startedAt: 5, at: 8 * DAY, workspace: 'herring' },
  { id: 'ask', state: 'waiting', startedAt: 2, at: 3, workspace: 'main' },
  { id: 'fresh', state: 'done', startedAt: 9, at: 9 * DAY, workspace: 'herring' },
  { id: 'stuck', state: 'blocked', startedAt: 7, at: 7 * DAY, workspace: 'herring' },
  { id: 'idle', state: 'idle', startedAt: 3, at: 4, workspace: 'Main' }
]

const ids = (view: ChatView, sort: ChatSort): string[] =>
  listChats(chats, view, sort, {
    lastActivityAt: (chat) => chat.at,
    workspaceName: (chat) => chat.workspace
  }).map((chat) => chat.id)

describe('the Chats list', () => {
  it('shows every chat however old, chats that need you first, then working', () => {
    expect(ids('all', 'attention')).toEqual(['stuck', 'ask', 'work', 'fresh', 'idle', 'old'])
  })

  it('keeps chats that need you on top in every order', () => {
    expect(ids('all', 'activity')).toEqual(['stuck', 'ask', 'fresh', 'work', 'idle', 'old'])
    expect(ids('all', 'started')).toEqual(['stuck', 'ask', 'fresh', 'work', 'idle', 'old'])
    // Workspace names compare without case; inside a workspace, last activity first.
    expect(ids('all', 'workspace')).toEqual(['stuck', 'ask', 'fresh', 'work', 'idle', 'old'])
  })

  it('narrows to one kind of chat', () => {
    expect(ids('needs-you', 'attention')).toEqual(['stuck', 'ask'])
    expect(ids('working', 'attention')).toEqual(['work'])
    expect(ids('done', 'started')).toEqual(['fresh', 'idle', 'old'])
  })

  it('counts each kind for the filter chips', () => {
    expect(countChats(chats)).toEqual({ all: 6, 'needs-you': 2, working: 1, done: 3 })
  })
})
