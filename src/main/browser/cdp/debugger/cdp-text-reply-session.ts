// Forca fork: reads a page's accessibility tree as one JSON string. Electron turns every debugger
// reply into objects on the main thread, which took 75 ms for a 400-row table's 2.2 MB tree and
// froze Forca's window that long. A second, non-flat CDP session on the same page answers inside
// `Target.receivedMessageFromTarget`, whose message is a string: 38 ms, and the proxy passes the
// text on unparsed (fleet/plans/fast-browser-actions.md).
import type { WebContents } from 'electron'
import { isRecord } from '../../../../shared/agent-status/child-work/agent-status-child-work-value-guards'

/** A reply's `result` as the JSON text Chromium wrote. */
export class CdpResultText {
  constructor(readonly json: string) {}
}

// After this long the usual path gets to answer too.
const REPLY_TIMEOUT_MS = 10_000
// A Chromium without non-flat sessions fails every time; stop asking it. Any reply clears the count.
const MAX_FAILURES = 3
const RESULT_HEAD = /^\{"id":(\d+),"result":/
const REPLY_HEAD = /^\{"id":(\d+),/

// 'gone': the debugger detached, no fault of the session. 'unsent': Chromium no longer knows the
// session. 'late': no reply in time, which a dialog holding the page also causes.
type Reply = { json: string } | 'refused' | 'unsent' | 'late' | 'gone'

type TextSession = {
  targetId: string | null
  sessionId: string | null
  attaching: Promise<string | null> | null
  nextId: number
  pending: Map<number, (reply: Reply) => void>
  failures: number
}

const sessions = new WeakMap<WebContents, TextSession>()

function sessionFor(guest: WebContents): TextSession {
  const existing = sessions.get(guest)
  if (existing) {
    return existing
  }
  const state: TextSession = {
    targetId: null,
    sessionId: null,
    attaching: null,
    nextId: 1,
    pending: new Map(),
    failures: 0
  }
  sessions.set(guest, state)
  guest.debugger.on('message', (_event: unknown, method: string, params: unknown) =>
    onMessage(state, method, params)
  )
  // The session dies with the debugger attachment.
  guest.debugger.on('detach', () => drop(state))
  return state
}

function drop(state: TextSession): void {
  state.sessionId = null
  const waiting = [...state.pending.values()]
  state.pending.clear()
  for (const resolve of waiting) {
    resolve('gone')
  }
}

function onMessage(state: TextSession, method: string, params: unknown): void {
  if (state.sessionId === null || !isRecord(params) || params.sessionId !== state.sessionId) {
    return
  }
  if (method === 'Target.detachedFromTarget') {
    drop(state)
    return
  }
  if (method !== 'Target.receivedMessageFromTarget' || typeof params.message !== 'string') {
    return
  }
  const message = params.message
  const head = RESULT_HEAD.exec(message) ?? REPLY_HEAD.exec(message)
  if (!head) {
    return
  }
  const id = Number(head[1])
  const resolve = state.pending.get(id)
  state.pending.delete(id)
  // Even a reply nobody waits for any more shows the session works.
  state.failures = 0
  // `{"id":7,"result":{...}}` minus its wrapper is the result object's own text.
  const json = message.slice(head[0].length, -1)
  const isResult = head[0].endsWith('"result":') && json.startsWith('{') && message.endsWith('}}')
  resolve?.(isResult ? { json } : 'refused')
}

async function attach(guest: WebContents, state: TextSession): Promise<string | null> {
  if (state.sessionId) {
    return state.sessionId
  }
  state.attaching ??= (async () => {
    try {
      const info: unknown = await guest.debugger.sendCommand('Target.getTargetInfo')
      const target = isRecord(info) ? info.targetInfo : null
      const targetId = isRecord(target) ? target.targetId : null
      if (typeof targetId !== 'string') {
        return null
      }
      state.targetId = targetId
      const attached: unknown = await guest.debugger.sendCommand('Target.attachToTarget', {
        targetId,
        flatten: false
      })
      const sessionId = isRecord(attached) ? attached.sessionId : null
      state.sessionId = typeof sessionId === 'string' ? sessionId : null
      return state.sessionId
    } catch {
      return null
    } finally {
      state.attaching = null
    }
  })()
  return state.attaching
}

/** False once this page's Chromium has shown it cannot answer as text. */
export function canReplyAsText(guest: WebContents): boolean {
  return !guest.isDestroyed() && (sessions.get(guest)?.failures ?? 0) < MAX_FAILURES
}

/**
 * Runs a read-only command that keeps no per-session state and resolves its result as text.
 * Null means the caller should send the command the usual way; this never rejects.
 */
export async function requestCdpResultText(
  guest: WebContents,
  method: string,
  params: Record<string, unknown>
): Promise<CdpResultText | null> {
  if (!canReplyAsText(guest) || !guest.debugger.isAttached()) {
    return null
  }
  const state = sessionFor(guest)
  const sessionId = await attach(guest, state)
  if (!sessionId) {
    // A debugger that detached meanwhile says nothing about what this Chromium can do.
    if (!guest.isDestroyed() && guest.debugger.isAttached()) {
      state.failures += 1
    }
    return null
  }
  const id = state.nextId
  state.nextId += 1
  const reply = await new Promise<Reply>((resolve) => {
    const timer = setTimeout(() => state.pending.get(id)?.('late'), REPLY_TIMEOUT_MS)
    state.pending.set(id, (answer) => {
      clearTimeout(timer)
      state.pending.delete(id)
      resolve(answer)
    })
    guest.debugger
      .sendCommand('Target.sendMessageToTarget', {
        sessionId,
        message: JSON.stringify({ id, method, params })
      })
      .catch(() => state.pending.get(id)?.('unsent'))
  })
  if (reply === 'unsent' || reply === 'late') {
    state.failures += 1
    if (reply === 'unsent' && state.sessionId === sessionId) {
      // Attach afresh next time.
      state.sessionId = null
    }
    return null
  }
  // A refusal is the page's own answer (an unknown frame); the usual path words it for the client.
  return reply === 'gone' || reply === 'refused' ? null : new CdpResultText(reply.json)
}

/** The text session is Forca's own; its traffic never reaches the agent's CDP client. */
export function isCdpTextSessionTraffic(
  guest: WebContents,
  method: string,
  params: unknown
): boolean {
  const state = sessions.get(guest)
  if (!state || !method.startsWith('Target.') || !isRecord(params)) {
    return false
  }
  if (state.sessionId !== null && params.sessionId === state.sessionId) {
    return true
  }
  // Chromium announces the attach before it answers it, so the session id is not known yet.
  const target = params.targetInfo
  return (
    method === 'Target.attachedToTarget' &&
    state.attaching !== null &&
    isRecord(target) &&
    target.targetId === state.targetId
  )
}
