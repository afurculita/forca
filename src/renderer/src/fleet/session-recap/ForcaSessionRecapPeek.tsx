// Forca fork: the session recap peek, a hover card on a chat's sidebar row
// (fleet/plans/session-recap.md, B). It reads the recap saved on the chat's host and mixes in the
// row's live status, so it works for chats whose pane is closed.
import { useCallback, useEffect, useMemo, useState } from 'react'
import type React from 'react'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { useTranslate } from '@/i18n/use-translate'
import { useWorktreeRuntimeTarget } from '@/runtime/rpc/targets/use-worktree-runtime-target'
import { useAgentRowConversationNaming } from '@/components/dashboard/rows/use-agent-row-conversation-name'
import type { DashboardAgentRow } from '@/lib/agent-status/presentation/dashboard-agent-row'
import { chatPaneKeySessionId } from '../../../../shared/agent-session/view/chat-pane-address'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { SessionRecapRecord } from '../../../../shared/fleet/session-recap/session-recap-types'
import type { SessionRecapState } from '../../../../shared/fleet/session-recap/session-recap-text'
import { sessionRecapClient } from './session-recap-client'
import { useChatWork } from './use-chat-work'
import { ChatWorkLines } from './ChatWorkLines'
import { RoomStats } from './RoomStats'
import {
  SessionRecapAgentsPill,
  SessionRecapDoneList,
  SessionRecapFilesPill,
  SessionRecapNeedsYou,
  SessionRecapStateDot,
  useSessionRecapAge
} from './SessionRecapParts'
import { claimShownPeek, releaseShownPeek } from './single-shown-peek'

const OPEN_DELAY_MS = 450
const DONE_LIMIT = 4
const LINE_MAX = 160

function clip(text: string | undefined): string | null {
  const flat = text?.replace(/\s+/g, ' ').trim()
  return flat ? (flat.length > LINE_MAX ? `${flat.slice(0, LINE_MAX - 1)}…` : flat) : null
}

function rowState(agent: DashboardAgentRow): SessionRecapState {
  const state = agent.entry.state
  return state === 'working' ? 'working' : state === 'done' ? 'stopped' : 'needs-you'
}

function PeekBody({
  agent,
  record,
  work,
  stats
}: {
  agent: DashboardAgentRow
  record: SessionRecapRecord | null | undefined
  work: React.ReactNode
  stats: React.ReactNode
}): React.JSX.Element {
  const { name } = useAgentRowConversationNaming(agent)
  return (
    <SessionRecapPeekCard
      title={name ?? clip(agent.entry.prompt) ?? ''}
      state={rowState(agent)}
      tool={clip(agent.entry.toolName)}
      record={record}
      work={work}
      stats={stats}
    />
  )
}

/** The peek's content with no data loading: the sidebar and the fixtures both draw it.
 *  `record` undefined means it is still loading; null means the host has none. */
export function SessionRecapPeekCard({
  title,
  state,
  tool,
  record,
  work,
  stats
}: {
  title: string
  state: SessionRecapState
  tool: string | null
  record: SessionRecapRecord | null | undefined
  /** The goals the chat worked on (fleet/plans/work-tracking.md, phase C). */
  work?: React.ReactNode
  /** The room's RAM, CPU and tabs (RoomStats). */
  stats?: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const age = useSessionRecapAge()
  const { facts, summary } = record ?? {}
  const live =
    state === 'working'
      ? ((facts?.working ? facts.now : null) ?? tool ?? t('fleet.sessionRecap.working', 'Working…'))
      : null
  return (
    <div className="flex flex-col gap-2 text-[12.5px]">
      <div className="flex items-center gap-1.5">
        <SessionRecapStateDot state={state} />
        <b className="min-w-0 flex-1 truncate">{title}</b>
      </div>
      {live ? (
        <div className="text-muted-foreground">
          {t('fleet.sessionRecap.nowLine', 'Now: {{text}}', { text: live })}
        </div>
      ) : null}
      {summary ? <div className="font-medium leading-snug">{summary.headline}</div> : null}
      {summary?.needsYou && state !== 'working' ? (
        <SessionRecapNeedsYou text={summary.needsYou} />
      ) : null}
      {work}
      {facts ? (
        <div className="flex flex-wrap gap-1">
          <SessionRecapFilesPill facts={facts} />
          <SessionRecapAgentsPill facts={facts} />
        </div>
      ) : null}
      {summary?.done.length ? (
        <SessionRecapDoneList items={summary.done.slice(-DONE_LIMIT)} />
      ) : null}
      {stats}
      <div className="text-[11px] text-muted-foreground">
        {record === undefined
          ? t('fleet.sessionRecap.loading', 'Loading recap…')
          : summary
            ? t('fleet.sessionRecap.updated', 'Updated {{age}}', { age: age(summary.at) })
            : t('fleet.sessionRecap.noRecap', 'No recap yet. Open the chat to start one.')}
      </div>
    </div>
  )
}

function Peek({
  agent,
  sessionId,
  target,
  children
}: {
  agent: DashboardAgentRow
  sessionId: string
  target: RuntimeClientTarget
  children: React.ReactNode
}): React.JSX.Element {
  const [open, setOpen] = useState(false)
  // One card at a time: opening this one closes any other row's card still showing.
  const close = useCallback(() => setOpen(false), [])
  const changeOpen = useCallback(
    (next: boolean) => {
      if (next) {
        claimShownPeek(close)
      } else {
        releaseShownPeek(close)
      }
      setOpen(next)
    },
    [close]
  )
  useEffect(() => () => releaseShownPeek(close), [close])
  // undefined: loading; null: the host has no recap or could not be read.
  const [record, setRecord] = useState<SessionRecapRecord | null | undefined>(undefined)
  const client = useMemo(() => sessionRecapClient(target), [target])
  const work = useChatWork({
    target,
    chatId: sessionId,
    working: agent.entry.state === 'working',
    enabled: open
  })
  useEffect(() => {
    if (!open) {
      return
    }
    let live = true
    client
      .get(sessionId)
      .then((next) => live && setRecord(next))
      .catch(() => live && setRecord(null))
    return () => {
      live = false
    }
  }, [client, open, sessionId])
  return (
    <HoverCard open={open} onOpenChange={changeOpen} openDelay={OPEN_DELAY_MS} closeDelay={120}>
      {/* The row component takes no ref, so a plain block carries the hover. */}
      <HoverCardTrigger asChild>
        <div className="min-w-0">{children}</div>
      </HoverCardTrigger>
      {open ? (
        <HoverCardContent side="right" align="start" className="w-80">
          <PeekBody
            agent={agent}
            record={record}
            work={work.length ? <ChatWorkLines goals={work} inset={false} /> : null}
            stats={<RoomStats agent={agent} target={target} />}
          />
        </HoverCardContent>
      ) : null}
    </HoverCard>
  )
}

function ChatPeek(props: {
  agent: DashboardAgentRow
  sessionId: string
  children: React.ReactNode
}): React.JSX.Element {
  const target = useWorktreeRuntimeTarget(props.agent.tab.worktreeId)
  return target ? <Peek {...props} target={target} /> : <>{props.children}</>
}

/** Wraps a sidebar agent row; only a native chat's own row (not a subagent's) gets the peek. */
export function ForcaSessionRecapPeek({
  agent,
  children
}: {
  agent: DashboardAgentRow
  children: React.ReactNode
}): React.JSX.Element {
  const sessionId =
    agent.rowSource === 'subagent' || agent.childRow ? null : chatPaneKeySessionId(agent.paneKey)
  return sessionId ? (
    <ChatPeek agent={agent} sessionId={sessionId}>
      {children}
    </ChatPeek>
  ) : (
    <>{children}</>
  )
}
