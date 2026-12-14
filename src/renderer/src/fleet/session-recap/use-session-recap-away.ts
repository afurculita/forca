// Forca fork: "while you were away" (fleet/plans/session-recap.md, D). Remembers the newest message
// you saw in each chat and when. Coming back after the chosen minutes with new messages since then
// gives a catch-up: the facts of only the new part, and a short summary of it.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { NativeChatMessage } from '../../../../shared/native-chat/native-chat-types'
import { buildSessionRecapFacts } from '../../../../shared/fleet/session-recap/session-recap-facts'
import { buildSessionRecapEvents } from '../../../../shared/fleet/session-recap/session-recap-events'
import type {
  SessionRecapCatchUp,
  SessionRecapConfig,
  SessionRecapFacts
} from '../../../../shared/fleet/session-recap/session-recap-types'
import { nativeChatSubagentEntries } from '@/components/native-chat/subagents/native-chat-subagent-scope'
import { sessionRecapErrorText, type SessionRecapClient } from './session-recap-client'

const SEEN_SAVE_MS = 2_000
const NO_ROWS = new Map()

type Seen = { id: string; at: number }

const seenKey = (sessionId: string): string => `forca.sessionRecap.seen.${sessionId}`

function readSeen(sessionId: string): Seen | null {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(seenKey(sessionId)) ?? 'null')
    if (typeof value === 'object' && value !== null && 'id' in value && 'at' in value) {
      const { id, at } = value
      return typeof id === 'string' && typeof at === 'number' ? { id, at } : null
    }
  } catch {
    // A broken entry counts as never seen.
  }
  return null
}

function writeSeen(sessionId: string, seen: Seen): void {
  try {
    window.localStorage.setItem(seenKey(sessionId), JSON.stringify(seen))
  } catch {
    // Private storage: the card cannot show next time; nothing else breaks.
  }
}

export type SessionRecapAway = {
  /** When you last looked. */
  since: number
  facts: SessionRecapFacts
  prompts: number
  catchUp: SessionRecapCatchUp | null
  writing: boolean
  error: string | null
  dismiss: () => void
}

export function useSessionRecapAway(input: {
  sessionId: string
  messages: readonly NativeChatMessage[]
  visible: boolean
  config: SessionRecapConfig | null
  client: SessionRecapClient
}): SessionRecapAway | null {
  const { sessionId, messages, visible, config, client } = input
  const [away, setAway] = useState<{ after: string; since: number } | null>(null)
  // Keyed by the absence it describes, so an older one never shows for a newer return.
  const [answer, setAnswer] = useState<{
    after: string
    catchUp: SessionRecapCatchUp | null
    error: string | null
  } | null>(null)
  const [writing, setWriting] = useState(false)
  const latest = useRef(messages)
  latest.current = messages

  // Coming into view: compare with what was seen last time, before marking the new rows seen.
  useEffect(() => {
    if (!visible || config === null) {
      return
    }
    const seen = readSeen(sessionId)
    const rows = latest.current
    const last = rows.at(-1)?.id
    const minutes = config.awayMinutes
    if (
      seen &&
      minutes > 0 &&
      Date.now() - seen.at >= minutes * 60_000 &&
      last !== seen.id &&
      rows.some((row) => row.id === seen.id)
    ) {
      // Coming back into view is the event; the stored "seen" mark is read only here.
      setAway({ after: seen.id, since: seen.at })
    }
  }, [config, sessionId, visible])

  // While in view, what is on screen counts as seen.
  const lastId = messages.at(-1)?.id
  useEffect(() => {
    if (!visible || !lastId) {
      return
    }
    const timer = setTimeout(
      () => writeSeen(sessionId, { id: lastId, at: Date.now() }),
      SEEN_SAVE_MS
    )
    return () => clearTimeout(timer)
  }, [lastId, sessionId, visible])

  const part = useMemo(() => {
    if (!away) {
      return null
    }
    const start = messages.findIndex((row) => row.id === away.after) + 1
    const rows = start > 0 ? messages.slice(start) : []
    return {
      rows,
      facts: buildSessionRecapFacts({
        messages: rows,
        subagents: nativeChatSubagentEntries(rows, NO_ROWS).values(),
        now: null,
        working: false,
        partial: false,
        at: 0
      }),
      prompts: rows.filter((row) => row.role === 'user' && !row.agentId).length
    }
  }, [away, messages])

  // One catch-up per return, written once the card shows.
  const asked = useRef<string | null>(null)
  useEffect(() => {
    const model = config?.model
    if (!away || !part || !model || model === 'off' || asked.current === away.after) {
      return
    }
    const events = buildSessionRecapEvents(part.rows).text
    if (!events.trim()) {
      return
    }
    asked.current = away.after
    setWriting(true)
    client
      .catchUp({ sessionId, events, facts: { ...part.facts, at: Date.now() } })
      .then((catchUp) => setAnswer({ after: away.after, catchUp, error: null }))
      .catch((reason: unknown) =>
        setAnswer({ after: away.after, catchUp: null, error: sessionRecapErrorText(reason) })
      )
      .finally(() => setWriting(false))
  }, [away, client, config?.model, part, sessionId])

  const dismiss = useCallback(() => setAway(null), [])
  if (!away || !part || part.rows.length === 0) {
    return null
  }
  const current = answer?.after === away.after ? answer : null
  return {
    since: away.since,
    facts: part.facts,
    prompts: part.prompts,
    catchUp: current?.catchUp ?? null,
    writing,
    error: current?.error ?? null,
    dismiss
  }
}
