import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { WebContents } from 'electron'
import { CdpResultText } from './cdp-text-reply-session'
import { prefetchAxTree, readCdpReply, withMaskableAxNodes } from './cdp-ax-tree-read'

const text = vi.hoisted(() => ({
  request: vi.fn<(guest: unknown, method: string, params: unknown) => Promise<unknown>>(),
  canReply: vi.fn(() => true),
  admitted: vi.fn(),
  // The module's own class, so the code under test and the test share one.
  CdpResultText: class {
    constructor(readonly json: string) {}
  }
}))

vi.mock('./cdp-text-reply-session', () => ({
  CdpResultText: text.CdpResultText,
  requestCdpResultText: text.request,
  canReplyAsText: text.canReply
}))
vi.mock('../../routing/input-ownership/remote-cli-page-admission', () => ({
  readRemoteCliAdmittedPage: (id: number, read: () => Promise<unknown>) => {
    text.admitted(id)
    return read()
  }
}))

const TREE = 'Accessibility.getFullAXTree'

function fakeGuest(): WebContents {
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the read uses only these members.
  return { id: 7, isDestroyed: () => false } as unknown as WebContents
}

describe('readCdpReply', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(0)
    text.request.mockReset()
    text.canReply.mockReturnValue(true)
    text.admitted.mockReset()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('reads the root accessibility tree as text, under the page admission checks', async () => {
    const guest = fakeGuest()
    const tree = new CdpResultText('{"nodes":[]}')
    text.request.mockResolvedValue(tree)
    const send = vi.fn()
    expect(await readCdpReply(guest, TREE, {}, undefined, send)).toBe(tree)
    expect(text.request).toHaveBeenCalledWith(guest, TREE, {})
    expect(text.admitted).toHaveBeenCalledWith(7)
    expect(send).not.toHaveBeenCalled()
  })

  it('sends everything else, and a failed text read, the usual way', async () => {
    const guest = fakeGuest()
    const send = vi.fn(async () => ({ usual: true }))
    expect(await readCdpReply(guest, 'DOM.getDocument', {}, undefined, send)).toEqual({
      usual: true
    })
    // A frame session keeps its own state; only the root session has a text twin.
    expect(await readCdpReply(guest, TREE, {}, 'frame-session', send)).toEqual({ usual: true })
    text.canReply.mockReturnValue(false)
    expect(await readCdpReply(guest, TREE, {}, undefined, send)).toEqual({ usual: true })
    expect(text.request).not.toHaveBeenCalled()

    text.canReply.mockReturnValue(true)
    text.request.mockResolvedValue(null)
    expect(await readCdpReply(guest, TREE, {}, undefined, send)).toEqual({ usual: true })
    expect(send).toHaveBeenCalledTimes(4)
  })

  it('serves a tree fetched ahead once, and only after the settle allowed it', async () => {
    const guest = fakeGuest()
    const ahead = new CdpResultText('{"nodes":["ahead"]}')
    const fresh = new CdpResultText('{"nodes":["fresh"]}')
    text.request.mockResolvedValueOnce(ahead).mockResolvedValue(fresh)
    const send = vi.fn()

    const prefetch = prefetchAxTree(guest)
    // Not allowed yet: the page may still change.
    expect(await readCdpReply(guest, TREE, {}, undefined, send)).toBe(fresh)
    prefetch.use()
    expect(await readCdpReply(guest, TREE, {}, undefined, send)).toBe(ahead)
    expect(await readCdpReply(guest, TREE, {}, undefined, send)).toBe(fresh)
    expect(text.request).toHaveBeenCalledTimes(3)
  })

  it('does not serve a tree that was dropped, replaced, left too long or asked for differently', async () => {
    const guest = fakeGuest()
    const ahead = new CdpResultText('{"nodes":["ahead"]}')
    const fresh = new CdpResultText('{"nodes":["fresh"]}')
    const send = vi.fn()
    const read = (params: Record<string, unknown> = {}): Promise<unknown> => {
      text.request.mockResolvedValueOnce(fresh)
      return readCdpReply(guest, TREE, params, undefined, send)
    }
    const ahead1 = (): ReturnType<typeof prefetchAxTree> => {
      text.request.mockResolvedValueOnce(ahead)
      return prefetchAxTree(guest)
    }

    const dropped = ahead1()
    dropped.use()
    dropped.drop()
    expect(await read()).toBe(fresh)

    const replaced = ahead1()
    ahead1()
    // The older handle no longer speaks for the page's prefetch.
    replaced.use()
    expect(await read()).toBe(fresh)

    ahead1().use()
    vi.setSystemTime(251)
    expect(await read()).toBe(fresh)

    ahead1().use()
    // One frame's tree is a different tree; the prefetch stays for the whole-page read.
    expect(await read({ frameId: 'child' })).toBe(fresh)
    expect(await readCdpReply(guest, TREE, {}, undefined, send)).toBe(ahead)
  })
})

describe('withMaskableAxNodes', () => {
  it('keeps a tree without bullets as text', () => {
    const tree = new CdpResultText('{"nodes":[{"name":{"value":"row0.com"}}]}')
    expect(withMaskableAxNodes(tree)).toBe(tree)
    const usual = { nodes: [] }
    expect(withMaskableAxNodes(usual)).toBe(usual)
  })

  it('parses a tree that may show a password, however its bullets are written', () => {
    const bullets = '\u2022\u2022\u2022'
    const raw = new CdpResultText(`{"nodes":[{"value":{"value":"${bullets}"}}]}`)
    expect(withMaskableAxNodes(raw)).toEqual({ nodes: [{ value: { value: bullets } }] })
    const escaped = new CdpResultText('{"nodes":[{"value":{"value":"\\u25CF\\u25cf"}}]}')
    expect(withMaskableAxNodes(escaped)).toEqual({ nodes: [{ value: { value: '\u25CF\u25CF' } }] })
  })
})
