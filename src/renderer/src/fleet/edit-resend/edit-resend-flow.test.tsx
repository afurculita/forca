// @vitest-environment happy-dom
import { act, cleanup, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useAppStore } from '@/store'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { EMPTY_STRUCTURED_AGENT_SESSION } from '../../../../shared/agent-session/view/live-read/structured-agent-session-reducer'
import type { AgentSessionRewindResult } from '../../../../shared/agent-session/lifecycle/rewind/agent-session-rewind'
import {
  NativeChatViewTabContext,
  releaseNativeChatViewTabs
} from '@/components/native-chat/pane/ownership/native-chat-view-memory'
import { useNativeChatRewind } from '@/components/native-chat/messages/actions/use-native-chat-rewind'
import type { StructuredAgentSessionWriteOutcome } from '@/components/native-chat/session/structured/writes/use-structured-agent-session-mutate'
import { readNativeChatComposerDraft } from '@/components/native-chat/drafts/native-chat-composer-draft-store'
import { clearNativeChatComposerDraftsForTests } from '@/components/native-chat/drafts/native-chat-draft-reset'
import { resetEditResendForTests } from './edit-resend-store'
import { useEditResendSender } from './use-edit-resend-sender'

// The whole Forca edit flow on upstream's real rewind: Send rewinds with no dialog, the old words
// never reach the composer, and the edited words go out only once the rewound chat has loaded.

const TAB = { tabId: 'tab-1', worktreeId: 'wt-1' }
const SCOPE = 'edit-resend-scope'

const inTab = ({ children }: { children: ReactNode }) => (
  <NativeChatViewTabContext value={TAB}>{children}</NativeChatViewTabContext>
)

beforeEach(() => {
  useAppStore.setState({
    unifiedTabsByWorktree: {
      // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: these checks read only a tab's id.
      [TAB.worktreeId]: [{ id: TAB.tabId } as Tab]
    }
  })
})
afterEach(() => {
  cleanup()
  releaseNativeChatViewTabs([TAB.tabId])
  resetEditResendForTests()
  clearNativeChatComposerDraftsForTests()
})

function chatState(epoch: string) {
  return {
    ...EMPTY_STRUCTURED_AGENT_SESSION,
    epoch,
    fence: 1,
    status: 'ready' as const,
    items: [
      {
        itemId: 'user-1',
        revision: 1,
        sequence: 1,
        observedAt: 1,
        body: {
          kind: 'message' as const,
          role: 'user' as const,
          blocks: [{ type: 'text' as const, text: 'old words' }]
        }
      }
    ]
  }
}

const flush = async (): Promise<void> => {
  for (let tick = 0; tick < 6; tick++) {
    await Promise.resolve()
  }
}

it('rewinds without asking and sends the edited words once the rewound chat loads', async () => {
  const rewound =
    Promise.withResolvers<StructuredAgentSessionWriteOutcome<AgentSessionRewindResult>>()
  const rewindSend = vi.fn(() => rewound.promise)
  const chatSend = vi.fn(() => true)
  const base = {
    sessionId: 'session',
    composerScopeKey: SCOPE,
    capturePresentation: () => () => true,
    support: { supported: true as const },
    blocked: false,
    send: rewindSend
  }
  const view = renderHook(
    ({ epoch }: { epoch: string }) => {
      const rewind = useNativeChatRewind({ ...base, state: chatState(epoch) })
      useEditResendSender(SCOPE, { rewind: { pending: rewind.pending }, send: chatSend })
      return rewind
    },
    { wrapper: inTab, initialProps: { epoch: 'e1' } }
  )
  const resend = view.result.current.surface?.resendEdited
  expect(resend).toBeDefined()

  let taken: Promise<boolean> | undefined
  await act(async () => {
    taken = resend?.('user-1', 'new words')
    await flush()
  })
  expect(rewindSend).toHaveBeenCalledWith(expect.objectContaining({ itemId: 'user-1' }))

  await act(async () => {
    rewound.resolve({ kind: 'done', value: { itemId: 'user-1', epoch: 'e2', sequence: 5 } })
    await flush()
  })
  await expect(taken).resolves.toBe(true)
  // The host has not shown the rewound chat yet: nothing is sent, and the old words stay out of the box.
  expect(chatSend).not.toHaveBeenCalled()
  expect(readNativeChatComposerDraft(SCOPE).text).toBe('')

  await act(async () => {
    view.rerender({ epoch: 'e2' })
    await flush()
  })
  expect(chatSend).toHaveBeenCalledTimes(1)
  expect(chatSend).toHaveBeenCalledWith('new words', [], undefined)
  expect(readNativeChatComposerDraft(SCOPE).text).toBe('')
})

it('keeps the edit when the rewind fails, and sends nothing', async () => {
  const chatSend = vi.fn(() => true)
  const base = {
    sessionId: 'session',
    composerScopeKey: SCOPE,
    capturePresentation: () => () => true,
    support: { supported: true as const },
    blocked: false,
    send: async (): Promise<StructuredAgentSessionWriteOutcome<AgentSessionRewindResult>> => ({
      kind: 'not-done',
      notice: 'Could not rewind',
      failure: { kind: 'failed' }
    })
  }
  const view = renderHook(
    () => {
      const rewind = useNativeChatRewind({ ...base, state: chatState('e1') })
      useEditResendSender(SCOPE, { rewind: { pending: rewind.pending }, send: chatSend })
      return rewind
    },
    { wrapper: inTab }
  )
  let taken: Promise<boolean> | undefined
  await act(async () => {
    taken = view.result.current.surface?.resendEdited?.('user-1', 'new words')
    await flush()
  })
  await expect(taken).resolves.toBe(false)
  expect(chatSend).not.toHaveBeenCalled()
  expect(readNativeChatComposerDraft(SCOPE).text).toBe('')
})
