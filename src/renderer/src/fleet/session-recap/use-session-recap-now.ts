// Forca fork: "Recap now", for any agent. It writes a recap row into the chat that covers the
// messages since the newest recap row (the whole chat when there is none), like the "since you
// left" one. The bar's button and the composer's `/recap` both start it.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import type { NativeChatMessage } from '../../../../shared/native-chat/native-chat-types'
import { sessionRecapErrorText, type SessionRecapClient } from './session-recap-client'
import {
  messagesSinceLastRecap,
  sessionRecapPart,
  sessionRecapPartEvents
} from './session-recap-part'
import { registerSessionRecapNow } from './session-recap-now-registry'

export type SessionRecapNow = {
  run: () => string | null
  /** Why it cannot run now, or null. */
  blocked: string | null
  writing: boolean
  error: string | null
  dismiss: () => void
}

export function useSessionRecapNow(input: {
  sessionId: string
  messages: readonly NativeChatMessage[]
  client: SessionRecapClient
}): SessionRecapNow {
  const t = useTranslate()
  const { sessionId, messages, client } = input
  const [writing, setWriting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const part = useMemo(() => sessionRecapPart(messagesSinceLastRecap(messages)), [messages])
  const events = useMemo(() => sessionRecapPartEvents(part), [part])
  const blocked = writing
    ? t('fleet.sessionRecap.nowWriting', 'A recap is being written.')
    : events.trim()
      ? null
      : t('fleet.sessionRecap.nowNothing', 'Nothing new since the last recap.')
  const latest = useRef({ part, events, blocked })
  latest.current = { part, events, blocked }

  const run = useCallback((): string | null => {
    const now = latest.current
    if (now.blocked) {
      return now.blocked
    }
    setWriting(true)
    setError(null)
    client
      .catchUp({
        sessionId,
        events: now.events,
        facts: { ...now.part.facts, at: Date.now() },
        since: now.part.rows.find((row) => row.timestamp !== null)?.timestamp ?? Date.now(),
        prompts: now.part.prompts,
        asked: true
      })
      .catch((reason: unknown) => setError(sessionRecapErrorText(reason)))
      .finally(() => setWriting(false))
    return null
  }, [client, sessionId])

  useEffect(() => registerSessionRecapNow(sessionId, run), [run, sessionId])
  const dismiss = useCallback(() => setError(null), [])
  return { run, blocked, writing, error, dismiss }
}
