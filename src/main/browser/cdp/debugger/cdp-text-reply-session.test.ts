import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { WebContents } from 'electron'
import {
  CdpResultText,
  canReplyAsText,
  isCdpTextSessionTraffic,
  requestCdpResultText
} from './cdp-text-reply-session'

type Sent = { method: string; params: Record<string, unknown> }

/** A page whose debugger answers the attach and records what it is sent. */
function fakeGuest(options: { attach?: () => Promise<unknown> } = {}) {
  const dbg = new EventEmitter()
  const sent: Sent[] = []
  let attached = true
  let failSend = false
  const sendCommand = vi.fn(async (method: string, params: Record<string, unknown> = {}) => {
    sent.push({ method, params })
    if (method === 'Target.sendMessageToTarget' && failSend) {
      failSend = false
      throw new Error('No session with given id')
    }
    if (method === 'Target.getTargetInfo') {
      return { targetInfo: { targetId: 'page-1' } }
    }
    if (method === 'Target.attachToTarget') {
      return options.attach ? options.attach() : { sessionId: 'text-1' }
    }
    return {}
  })
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the session reads only these members.
  const guest = {
    id: 7,
    isDestroyed: () => false,
    debugger: Object.assign(dbg, { sendCommand, isAttached: () => attached })
  } as unknown as WebContents
  const emit = (method: string, params: Record<string, unknown>): void => {
    dbg.emit('message', {}, method, params, '')
  }
  const answer = (message: string, sessionId = 'text-1'): void =>
    emit('Target.receivedMessageFromTarget', { sessionId, message })
  const lastMessage = (): { id: number; method: string; params: unknown } =>
    JSON.parse(
      String(sent.findLast((s) => s.method === 'Target.sendMessageToTarget')?.params.message)
    )
  return {
    guest,
    sent,
    emit,
    answer,
    lastMessage,
    failNextSend: () => {
      failSend = true
    },
    detach: () => {
      attached = false
      dbg.emit('detach')
    }
  }
}

const TREE = 'Accessibility.getFullAXTree'

describe('requestCdpResultText', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('attaches one non-flat session and resolves the result as the text Chromium wrote', async () => {
    const { guest, sent, answer, lastMessage } = fakeGuest()
    const first = requestCdpResultText(guest, TREE, {})
    await vi.advanceTimersByTimeAsync(0)
    expect(sent.map((s) => s.method)).toEqual([
      'Target.getTargetInfo',
      'Target.attachToTarget',
      'Target.sendMessageToTarget'
    ])
    expect(sent[1].params).toEqual({ targetId: 'page-1', flatten: false })
    expect(lastMessage()).toEqual({ id: 1, method: TREE, params: {} })
    answer('{"id":1,"result":{"nodes":[{"nodeId":"1"}]}}')
    expect(await first).toEqual(new CdpResultText('{"nodes":[{"nodeId":"1"}]}'))

    const second = requestCdpResultText(guest, TREE, { depth: 2 })
    await vi.advanceTimersByTimeAsync(0)
    // The session is reused: no second attach.
    expect(sent.filter((s) => s.method === 'Target.attachToTarget')).toHaveLength(1)
    answer(`{"id":${lastMessage().id},"result":{"nodes":[]}}`)
    expect(await second).toEqual(new CdpResultText('{"nodes":[]}'))
  })

  it('leaves a refused command to the usual path without blaming the session', async () => {
    const { guest, answer } = fakeGuest()
    const refused = requestCdpResultText(guest, TREE, { frameId: 'nope' })
    await vi.advanceTimersByTimeAsync(0)
    answer(
      '{"id":1,"error":{"code":-32602,"message":"Frame with the given frameId is not found."}}'
    )
    expect(await refused).toBeNull()
    expect(canReplyAsText(guest)).toBe(true)
  })

  it('ignores messages of another session and its own events', async () => {
    const { guest, answer } = fakeGuest()
    const pending = requestCdpResultText(guest, TREE, {})
    await vi.advanceTimersByTimeAsync(0)
    answer('{"id":1,"result":{"nodes":["other"]}}', 'someone-else')
    answer('{"method":"Accessibility.loadComplete","params":{}}')
    answer('{"id":1,"result":{"nodes":["mine"]}}')
    expect(await pending).toEqual(new CdpResultText('{"nodes":["mine"]}'))
  })

  it('hands a late reply to the usual path, and stops asking once replies never come', async () => {
    const { guest, answer } = fakeGuest()
    const late = (): Promise<unknown> => {
      const pending = requestCdpResultText(guest, TREE, {})
      return vi.advanceTimersByTimeAsync(10_000).then(() => pending)
    }
    expect(await late()).toBeNull()
    expect(await late()).toBeNull()
    // A dialog held the page: its reply comes once the dialog is answered, and clears the count.
    answer('{"id":2,"result":{"nodes":[]}}')
    expect(await late()).toBeNull()
    expect(await late()).toBeNull()
    expect(canReplyAsText(guest)).toBe(true)
    expect(await late()).toBeNull()
    expect(canReplyAsText(guest)).toBe(false)
  })

  it('attaches afresh when Chromium no longer knows the session', async () => {
    const { guest, sent, answer, lastMessage, failNextSend } = fakeGuest()
    failNextSend()
    expect(await requestCdpResultText(guest, TREE, {})).toBeNull()
    const next = requestCdpResultText(guest, TREE, {})
    await vi.advanceTimersByTimeAsync(0)
    expect(sent.filter((s) => s.method === 'Target.attachToTarget')).toHaveLength(2)
    answer(`{"id":${lastMessage().id},"result":{"nodes":[]}}`)
    expect(await next).toEqual(new CdpResultText('{"nodes":[]}'))
  })

  it('stops asking a Chromium that cannot attach the session', async () => {
    const { guest, sent } = fakeGuest({ attach: () => Promise.reject(new Error('Not allowed')) })
    for (let i = 0; i < 3; i += 1) {
      expect(await requestCdpResultText(guest, TREE, {})).toBeNull()
    }
    expect(canReplyAsText(guest)).toBe(false)
    const asked = sent.length
    expect(await requestCdpResultText(guest, TREE, {})).toBeNull()
    expect(sent).toHaveLength(asked)
  })

  it('answers null when the debugger detaches, and does not count it as a failure', async () => {
    const { guest, detach } = fakeGuest()
    for (let i = 0; i < 4; i += 1) {
      const pending = requestCdpResultText(guest, TREE, {})
      await vi.advanceTimersByTimeAsync(0)
      detach()
      expect(await pending).toBeNull()
    }
    expect(canReplyAsText(guest)).toBe(true)
  })

  it('hides its own session from the agent client, and nothing else', async () => {
    const { guest, answer } = fakeGuest({
      attach: async () => {
        // Chromium announces the attach before answering it.
        expect(
          isCdpTextSessionTraffic(guest, 'Target.attachedToTarget', {
            sessionId: 'text-1',
            targetInfo: { targetId: 'page-1', type: 'page' }
          })
        ).toBe(true)
        expect(
          isCdpTextSessionTraffic(guest, 'Target.attachedToTarget', {
            sessionId: 'frame-9',
            targetInfo: { targetId: 'frame-target', type: 'iframe' }
          })
        ).toBe(false)
        return { sessionId: 'text-1' }
      }
    })
    expect(isCdpTextSessionTraffic(guest, 'Target.attachedToTarget', { sessionId: 'x' })).toBe(
      false
    )
    const pending = requestCdpResultText(guest, TREE, {})
    await vi.advanceTimersByTimeAsync(0)
    const mine = { sessionId: 'text-1', message: '{"id":1,"result":{"nodes":[]}}' }
    expect(isCdpTextSessionTraffic(guest, 'Target.receivedMessageFromTarget', mine)).toBe(true)
    expect(
      isCdpTextSessionTraffic(guest, 'Target.detachedFromTarget', { sessionId: 'text-1' })
    ).toBe(true)
    expect(
      isCdpTextSessionTraffic(guest, 'Target.detachedFromTarget', { sessionId: 'frame-9' })
    ).toBe(false)
    expect(
      isCdpTextSessionTraffic(guest, 'Network.requestWillBeSent', { sessionId: 'text-1' })
    ).toBe(false)
    answer(mine.message)
    await pending
  })
})
