import { describe, expect, it, vi } from 'vitest'
import type { WebSocket } from 'ws'
import type { WebContents } from 'electron'
import { CdpPageInputCommands } from './cdp-page-input-commands'
import type { CdpClientResponseWriter } from '../transport/cdp-client-response-writer'
import type { CdpDebuggerChannel } from '../debugger/cdp-debugger-channel'
import type { CdpDomFocusReplay } from './cdp-dom-focus-replay'

/** A partial fake; each test reaches only the members its fake defines. */
function fake<T>(value: object): T {
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: callers pass the members the code under test reads.
  return value as T
}

function setup() {
  const sent: string[] = []
  const replies: number[] = []
  const debuggerChannel = {
    // A hidden page never draws the frame that answers a move.
    sendDebuggerCommand: vi.fn((method: string, params: Record<string, unknown>) => {
      if (method === 'Input.dispatchMouseEvent') {
        sent.push(String(params.type))
      }
      return params.type === 'mouseMoved' ? new Promise(() => {}) : Promise.resolve({})
    })
  }
  const responder = {
    isActiveClient: () => true,
    sendResult: (clientId: number) => replies.push(clientId),
    sendError: vi.fn()
  }
  // Only these members are read on a non-webview page.
  const input = new CdpPageInputCommands(
    fake<WebContents>({ isDestroyed: () => false, getType: () => 'window' }),
    fake<CdpClientResponseWriter>(responder),
    fake<CdpDebuggerChannel>(debuggerChannel),
    fake<CdpDomFocusReplay>({}),
    async () => () => {},
    async () => {},
    () => () => {}
  )
  const client = fake<WebSocket>({})
  return { input, sent, replies, client }
}

describe('CdpPageInputCommands answerMovesEarly', () => {
  it('answers a click move once Chromium has it, and sends the press after it', async () => {
    const { input, sent, replies, client } = setup()
    input.answerMovesEarly = true
    input.handle(
      client,
      1,
      'Input.dispatchMouseEvent',
      { type: 'mouseMoved', x: 5, y: 5 },
      undefined
    )
    input.handle(
      client,
      2,
      'Input.dispatchMouseEvent',
      { type: 'mousePressed', x: 5, y: 5 },
      undefined
    )
    await vi.waitFor(() => expect(replies).toEqual([1, 2]))
    expect(sent).toEqual(['mouseMoved', 'mousePressed'])
  })

  it('waits for the frame when the mode is off, as a hover needs', async () => {
    const { input, replies, client } = setup()
    input.handle(
      client,
      1,
      'Input.dispatchMouseEvent',
      { type: 'mouseMoved', x: 5, y: 5 },
      undefined
    )
    await new Promise((resolve) => setImmediate(resolve))
    expect(replies).toEqual([])
  })
})
