// Forca fork: every chat at a glance (fleet/plans/session-recap.md, E). One row per chat, the
// ones that need you first, then running, then stopped (newest first). Click a row to open it.
import { useEffect, useMemo, useState } from 'react'
import type React from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { useTranslate } from '@/i18n/use-translate'
import { useWorktreeRuntimeTarget } from '@/runtime/rpc/targets/use-worktree-runtime-target'
import { useAgentRowConversationNaming } from '@/components/dashboard/rows/use-agent-row-conversation-name'
import type { DashboardAgentRow } from '@/lib/agent-status/presentation/dashboard-agent-row'
import { chatPaneKeySessionId } from '../../../../shared/agent-session/view/chat-pane-address'
import type { SessionRecapRecord } from '../../../../shared/fleet/session-recap/session-recap-types'
import type { SessionRecapState } from '../../../../shared/fleet/session-recap/session-recap-text'
import { useSpaceRows } from '../spaces/space-data'
import { openChat } from '../spaces/SpaceRows'
import { sessionRecapClient } from './session-recap-client'
import {
  SessionRecapAgentsPill,
  SessionRecapFilesPill,
  SessionRecapStateDot
} from './SessionRecapParts'

const LINE_MAX = 140

function clip(text: string | undefined): string | null {
  const flat = text?.replace(/\s+/g, ' ').trim()
  return flat ? (flat.length > LINE_MAX ? `${flat.slice(0, LINE_MAX - 1)}…` : flat) : null
}

function rowState(row: DashboardAgentRow): SessionRecapState {
  const state = row.entry.state
  return state === 'working' ? 'working' : state === 'done' ? 'stopped' : 'needs-you'
}

const ORDER: Record<SessionRecapState, number> = { 'needs-you': 0, working: 1, stopped: 2 }

/** Chats only (not subagents or child rows), needs-you first, then newest. */
export function sessionsOverviewRows(rows: readonly DashboardAgentRow[]): DashboardAgentRow[] {
  return rows
    .filter((row) => row.rowSource !== 'subagent' && !row.childRow)
    .toSorted(
      (a, b) =>
        ORDER[rowState(a)] - ORDER[rowState(b)] || b.entry.stateStartedAt - a.entry.stateStartedAt
    )
}

function useRecord(row: DashboardAgentRow, open: boolean): SessionRecapRecord | null {
  const target = useWorktreeRuntimeTarget(row.tab.worktreeId)
  const sessionId = chatPaneKeySessionId(row.paneKey)
  const [record, setRecord] = useState<SessionRecapRecord | null>(null)
  useEffect(() => {
    if (!open || !target || !sessionId) {
      return
    }
    let live = true
    sessionRecapClient(target)
      .get(sessionId)
      .then((next) => live && setRecord(next))
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [open, sessionId, target])
  return record
}

function OverviewRow({
  row,
  open,
  onOpenChat
}: {
  row: DashboardAgentRow
  open: boolean
  onOpenChat: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const { name } = useAgentRowConversationNaming(row)
  const record = useRecord(row, open)
  const state = rowState(row)
  const { facts, summary } = record ?? {}
  const line =
    state === 'needs-you'
      ? (summary?.needsYou ??
        t('fleet.sessionRecap.needsYouPlain', 'Needs you: the agent is waiting for an answer'))
      : state === 'working'
        ? ((facts?.working ? facts.now : null) ??
          clip(row.entry.toolName) ??
          t('fleet.sessionRecap.working', 'Working…'))
        : (summary?.headline ?? clip(row.entry.lastAssistantMessage) ?? '')
  return (
    <li>
      <button
        type="button"
        onClick={onOpenChat}
        className="grid w-full grid-cols-[auto_minmax(0,14rem)_minmax(0,1fr)_auto] items-center gap-3 rounded-md px-2 py-1.5 text-left text-[12.5px] hover:bg-accent hover:text-accent-foreground"
      >
        <SessionRecapStateDot state={state} />
        <b className="truncate">{name ?? clip(row.entry.prompt) ?? ''}</b>
        <span className="truncate text-muted-foreground" title={line}>
          {line}
        </span>
        <span className="flex gap-1">
          {facts ? <SessionRecapFilesPill facts={facts} /> : null}
          {facts ? <SessionRecapAgentsPill facts={facts} /> : null}
        </span>
      </button>
    </li>
  )
}

export function SessionsOverviewDialog({
  open,
  onOpenChange
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}): React.JSX.Element {
  const t = useTranslate()
  const spaces = useSpaceRows()
  const rows = useMemo(() => sessionsOverviewRows(Array.from(spaces.values()).flat()), [spaces])
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>
            {t('fleet.sessionRecap.overviewTitle', 'All chats at a glance')}
          </DialogTitle>
          <DialogDescription>
            {t(
              'fleet.sessionRecap.overviewDescription',
              'Chats that need you come first. Click a chat to open it.'
            )}
          </DialogDescription>
        </DialogHeader>
        {rows.length ? (
          <ul className="m-0 flex scrollbar-sleek max-h-[60vh] list-none flex-col gap-0.5 overflow-y-auto p-0">
            {rows.map((row) => (
              <OverviewRow
                key={row.paneKey}
                row={row}
                open={open}
                onOpenChat={() => {
                  onOpenChange(false)
                  openChat(row, row.tab.id, row.activationPaneKey ?? row.paneKey)
                }}
              />
            ))}
          </ul>
        ) : (
          <div className="text-[12.5px] text-muted-foreground">
            {t('fleet.sessionRecap.overviewEmpty', 'No chats are open.')}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
