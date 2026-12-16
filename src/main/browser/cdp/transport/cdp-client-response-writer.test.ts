import { EventEmitter } from 'node:events'
import { describe, expect, it } from 'vitest'
import { WebSocket } from 'ws'
import { CdpClientResponseWriter } from './cdp-client-response-writer'

function fakeClient() {
  const frames: string[] = []
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the writer uses only these socket members.
  const client = Object.assign(new EventEmitter(), {
    readyState: WebSocket.OPEN,
    bufferedAmount: 0,
    send: (frame: string) => frames.push(frame)
  }) as unknown as WebSocket
  return { client, frames }
}

describe('CdpClientResponseWriter.sendResultText', () => {
  it('writes the result text into the reply untouched, with the request session id', () => {
    const { client, frames } = fakeClient()
    const writer = new CdpClientResponseWriter(() => client)
    const tree = '{"nodes":[{"nodeId":"1","name":{"value":"a \\"quoted\\" name"}}]}'

    writer.sendResultText(4, tree, client)
    writer.recordRequestSessionId(client, 5, { sessionId: 'orca-proxy-session' })
    writer.sendResultText(5, tree, client)
    // The session id belonged to request 5 only.
    writer.sendResultText(5, tree, client)

    expect(frames).toEqual([
      `{"id":4,"result":${tree}}`,
      `{"id":5,"result":${tree},"sessionId":"orca-proxy-session"}`,
      `{"id":5,"result":${tree}}`
    ])
    expect(JSON.parse(frames[1])).toEqual({
      id: 5,
      result: JSON.parse(tree),
      sessionId: 'orca-proxy-session'
    })
  })
})
