// Forca fork: one chat's recap. Facts are counted live from the pane's messages and saved to the
// chat's host (so the sidebar peek can show them); the summary is written when a turn ends.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { NativeChatMessage } from '../../../../shared/native-chat/native-chat-types'
import type { StructuredAgentSubagentRoster } from '../../../../shared/agent-session/view/structured-agent-session-subagent-roster'
import { nativeChatSubagentEntries } from '@/components/native-chat/subagents/native-chat-subagent-scope'
import {
  buildSessionRecapFacts,
  sameSessionRecapFacts
} from '../../../../shared/fleet/session-recap/session-recap-facts'
import { buildSessionRecapEvents } from '../../../../shared/fleet/session-recap/session-recap-events'
import type {
  SessionRecapSkip,
  SessionRecapConfig,
  SessionRecapFacts,
  SessionRecapModel,
  SessionRecapSummary
} from '../../../../shared/fleet/session-recap/session-recap-types'
import {
  sessionRecapClient,
  sessionRecapErrorText,
  type SessionRecapClient
} from './session-recap-client'
import { useSessionRecapConfig } from './session-recap-model'

const SAVE_DELAY_MS = 3_000
const NO_SUBAGENTS = new Map()

export type SessionRecapSource = {
  target: RuntimeClientTarget
  sessionId: string
  messages: readonly NativeChatMessage[]
  roster: StructuredAgentSubagentRoster
  working: boolean
  now: string | null
  partial: boolean
}

export type SessionRecapView = {
  facts: SessionRecapFacts
  summary: SessionRecapSummary | null
  writing: boolean
  error: string | null
  /** The last refresh wrote nothing: a Claude chat's cache went cold or its agent stopped. */
  skipped: SessionRecapSkip | null
  model: SessionRecapModel | null
  setModel: (model: SessionRecapModel) => void
  config: SessionRecapConfig | null
  updateConfig: (change: Partial<SessionRecapConfig>) => void
  client: SessionRecapClient
  /** Writes a summary of what is new since the last one; with nothing new, nothing happens. */
  refresh: (force?: boolean) => void
}

export function useSessionRecap(source: SessionRecapSource): SessionRecapView {
  const { target, sessionId, messages, roster, working, now, partial } = source
  const client = useMemo(() => sessionRecapClient(target), [target])
  const [config, updateConfig] = useSessionRecapConfig(client)
  const model = config?.model ?? null
  const setModel = useCallback(
    (next: SessionRecapModel) => updateConfig({ model: next }),
    [updateConfig]
  )
  const [summary, setSummary] = useState<SessionRecapSummary | null>(null)
  const [writing, setWriting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [skipped, setSkipped] = useState<SessionRecapSkip | null>(null)

  const facts = useMemo(
    () =>
      buildSessionRecapFacts({
        messages,
        subagents: nativeChatSubagentEntries(messages, NO_SUBAGENTS, roster).values(),
        now: working ? now : null,
        working,
        partial,
        // Stamped when saved or sent; counting must not read the clock during render.
        at: 0
      }),
    [messages, now, partial, roster, working]
  )

  // The saved summary of this chat, from its host.
  useEffect(() => {
    let live = true
    setSummary(null)
    setError(null)
    client
      .get(sessionId)
      .then((record) => live && setSummary(record.summary ?? null))
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [client, sessionId])

  // Save the facts a moment after they settle, and only when they changed.
  const saved = useRef<SessionRecapFacts | null>(null)
  useEffect(() => {
    if (messages.length === 0 || (saved.current && sameSessionRecapFacts(saved.current, facts))) {
      return
    }
    const timer = setTimeout(() => {
      saved.current = facts
      client.saveFacts(sessionId, { ...facts, at: Date.now() }).catch(() => undefined)
    }, SAVE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [client, facts, messages.length, sessionId])

  const latest = useRef({ facts, summary, messages, writing })
  latest.current = { facts, summary, messages, writing }
  const refresh = useCallback(
    (force = false) => {
      const state = latest.current
      if (state.writing || model === null || model === 'off') {
        return
      }
      const after = force ? null : (state.summary?.cursor ?? null)
      const events = buildSessionRecapEvents(state.messages, after)
      if (!events.text.trim() || events.cursor === null) {
        return
      }
      setWriting(true)
      setError(null)
      client
        .summarize({
          sessionId,
          events: events.text,
          cursor: events.cursor,
          facts: { ...state.facts, at: Date.now() },
          ...(state.summary && !force ? { previous: state.summary } : {})
        })
        .then((record) => {
          setSummary(record.summary ?? null)
          setSkipped(record.skipped ?? null)
        })
        .catch((reason: unknown) => setError(sessionRecapErrorText(reason)))
        .finally(() => setWriting(false))
    },
    [client, model, sessionId]
  )

  // A turn that just ended is the moment the summary is worth rewriting.
  const wasWorking = useRef(working)
  useEffect(() => {
    if (wasWorking.current && !working) {
      refresh()
    }
    wasWorking.current = working
  }, [refresh, working])

  return {
    facts,
    summary,
    writing,
    error,
    skipped,
    model,
    setModel,
    config,
    updateConfig,
    client,
    refresh
  }
}
