import React, { useMemo, useState } from 'react'
import { MessageSquarePlus, Moon, SquareArrowRight } from 'lucide-react'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { formatUiShortTimeAgo } from '@/i18n/short-time-ago'
import { Button } from '@/components/ui/button'
import { AgentStateDot } from '@/components/agent/status/AgentStateDot'
import type { DashboardAgentRow } from '@/lib/agent-status/presentation/dashboard-agent-row'
import { lastEnteredDoneAt } from '@/components/dashboard/rows/agent-finished-timestamp'
import { getCompactAgentStatus } from '@/components/sidebar/workspace-card/activity/worktree-card-compact-agent-row'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { agentRowDisplayDotState } from '../../../../shared/agent-row-dot-state'
import { getAgentRowPrimaryText } from '../../../../shared/agent-status/presentation/agent-row-primary-text'
import { formatAgentTypeLabel } from '../../../../shared/agent-status/presentation/agent-type-label'
import { OrcaNote } from '../mascot/OrcaMascot'
import { useSpaceWorkspaces, type SpaceInfo, type SpaceRows } from './space-data'
import { buildSpacePeek, type PeekChat } from './space-peek-model'
import { workspaceOrder } from './space-workspaces'
import { newChatInSpace, switchToSpace } from './space-actions'
import { openChat } from './SpaceRows'
import { useSpaces } from './spaces-store'
import { useSpaceTasks } from './space-tasks'
import { SpaceSquare } from './SpaceIcon'

// Each list shows this many, then "+N more".
const LIST_LIMIT = 4
const WORKSPACE_LIMIT = 5
const TASK_LIMIT = 3

type Chat = PeekChat & { row: DashboardAgentRow }

function PeekLabel({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="px-1.5 pt-2.5 pb-0.5 text-[10px] font-semibold tracking-wider text-muted-foreground/70 uppercase">
      {children}
    </div>
  )
}

function More({ count }: { count: number }): React.JSX.Element | null {
  const t = useTranslate()
  return count > 0 ? (
    <div className="px-1.5 py-0.5 text-[11px] text-muted-foreground">
      {t('fleet.spaces.needsYouMore', '+{{count}} more', { count })}
    </div>
  ) : null
}

/** One chat: its state, its title, what it is doing now, and how long (or how long ago). */
function PeekChatRow({
  chat,
  now,
  onOpen
}: {
  chat: Chat
  now: number
  onOpen: (chat: Chat) => void
}): React.JSX.Element {
  const t = useTranslate()
  const locale = useIntlLocale()
  const { row } = chat
  const title = getAgentRowPrimaryText(row.entry) || formatAgentTypeLabel(row.agentType)
  const doing =
    chat.state === 'done' ? null : getCompactAgentStatus(row, now, undefined, undefined, t)
  const since =
    chat.state === 'done'
      ? chat.doneAt
      : (row.entry.turnStartedAt ?? row.entry.stateStartedAt) || row.startedAt
  return (
    <button
      type="button"
      data-forca-space-peek-chat={row.paneKey}
      onClick={() => onOpen(chat)}
      className="flex w-full min-w-0 items-start gap-2 rounded-md px-1.5 py-1 text-left outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring"
    >
      <AgentStateDot state={agentRowDisplayDotState(row)} size="sm" className="mt-[3px]" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12px] leading-4 text-foreground">{title}</span>
        {doing ? (
          <span className="block truncate text-[11px] leading-4 text-muted-foreground">
            {doing}
          </span>
        ) : null}
      </span>
      {since ? (
        <span className="shrink-0 pt-px text-[10.5px] text-muted-foreground tabular-nums">
          {formatUiShortTimeAgo(since, locale, now)}
        </span>
      ) : null}
    </button>
  )
}

/**
 * Forca fork: hovering a dock square shows what the project is doing: agents working and what
 * each is on, chats waiting for you, its workspaces, and what finished last. A click on a chat
 * goes there; New chat and Open act on the project.
 */
export function SpacePeek({
  space,
  rows,
  onDone
}: {
  space: SpaceInfo
  rows: SpaceRows
  /** Close the peek after an action. */
  onDone: () => void
}): React.JSX.Element {
  const t = useTranslate()
  // Mounted when the peek opens, so its ages count from then.
  const [now] = useState(() => Date.now())
  const workspaces = useSpaceWorkspaces(space.id)
  const asleep = useSpaces((state) => state.asleep)
  // Each workspace's "tabs:asleep" counts, in `workspaces` order: a string, so it stays stable.
  const countsKey = useAppStoreFields(
    ['unifiedTabsByWorktree', 'browserPagesByWorkspace'],
    ({ unifiedTabsByWorktree, browserPagesByWorkspace }) =>
      workspaces
        .map((workspace) => {
          const tabs = unifiedTabsByWorktree[workspace.id] ?? []
          const sleeping = tabs.flatMap((tab) =>
            tab.contentType === 'browser'
              ? (browserPagesByWorkspace[tab.entityId] ?? []).filter((page) => asleep.has(page.id))
              : []
          ).length
          return `${tabs.length}:${sleeping}`
        })
        .join(',')
  )
  const counts = useMemo(() => {
    const byId = new Map<string, { tabs: number; asleep: number }>()
    const parts = countsKey.split(',')
    workspaces.forEach((workspace, index) => {
      const [tabs, sleeping] = (parts[index] ?? '0:0').split(':')
      byId.set(workspace.id, { tabs: Number(tabs), asleep: Number(sleeping) })
    })
    return byId
  }, [countsKey, workspaces])
  const tasks = useSpaceTasks().get(space.id) ?? []
  const peek = useMemo(
    () =>
      buildSpacePeek<Chat>({
        chats: (rows.get(space.id) ?? []).map((row) => ({
          paneKey: row.paneKey,
          state: row.state,
          worktreeId: row.tab.worktreeId,
          startedAt: row.startedAt,
          doneAt: lastEnteredDoneAt(row),
          row
        })),
        workspaces: workspaceOrder(workspaces),
        tabs: (id) => counts.get(id)?.tabs ?? 0,
        asleep: (id) => counts.get(id)?.asleep ?? 0
      }),
    [rows, space.id, workspaces, counts]
  )
  const go = (chat: Chat): void => {
    onDone()
    switchToSpace(space.id)
    openChat(chat.row, chat.row.tab.id, chat.row.paneKey)
  }
  const parts = [
    peek.working.length > 0
      ? t('fleet.spaces.peek.working', '{{count}} working', { count: peek.working.length })
      : null,
    peek.waiting.length > 0
      ? t('fleet.spaces.peek.needsYou', '{{count}} needs you', { count: peek.waiting.length })
      : null,
    tasks.length > 0
      ? t('fleet.spaces.peek.tasksCount', '{{count}} tasks', {
          count: tasks.length,
          defaultValue_one: '{{count}} task'
        })
      : null
  ].filter(Boolean)
  const summary =
    parts.length > 0
      ? parts.join(' · ')
      : t('fleet.spaces.peek.workspaces', '{{count}} workspaces', {
          count: workspaces.length,
          defaultValue_one: '{{count}} workspace'
        })
  const quiet =
    peek.working.length + peek.waiting.length + peek.finished.length + tasks.length === 0
  const section = (name: string, label: string, chats: readonly Chat[]): React.JSX.Element | null =>
    chats.length > 0 ? (
      <div data-forca-space-peek-section={name}>
        <PeekLabel>{label}</PeekLabel>
        {chats.slice(0, LIST_LIMIT).map((chat) => (
          <PeekChatRow key={chat.paneKey} chat={chat} now={now} onOpen={go} />
        ))}
        <More count={chats.length - LIST_LIMIT} />
      </div>
    ) : null
  return (
    <div data-forca-space-peek={space.id} className="flex min-w-0 flex-col text-xs">
      <div className="flex items-center gap-2 border-b border-border/60 px-1.5 pb-2">
        <SpaceSquare space={space} size="md" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] leading-4 font-semibold">{space.name}</div>
          <div data-forca-space-peek-summary className="truncate text-[11px] text-muted-foreground">
            {summary}
          </div>
        </div>
      </div>
      <div className="max-h-[min(420px,60vh)] overflow-y-auto scrollbar-sleek">
        {quiet ? (
          <OrcaNote pose="hello">
            {t('fleet.spaces.peek.quiet', 'Nothing running here. Start a chat?')}
          </OrcaNote>
        ) : null}
        {section('working', t('fleet.spaces.peek.workingNow', 'Working now'), peek.working)}
        {section('waiting', t('fleet.spaces.needsYou', 'Needs you'), peek.waiting)}
        {tasks.length > 0 ? (
          <div data-forca-space-peek-section="tasks">
            <PeekLabel>
              {t('fleet.spaces.peek.tasks', 'Tasks in progress · {{count}}', {
                count: tasks.length
              })}
            </PeekLabel>
            {tasks.slice(0, TASK_LIMIT).map((task) => (
              <div
                key={`${task.ref.adapter}:${task.ref.sourceId}:${task.ref.id}`}
                data-forca-space-peek-task={task.key}
                className="flex h-6 min-w-0 items-center gap-2 px-1.5"
              >
                <span aria-hidden className="size-2 shrink-0 rounded-full bg-muted-foreground" />
                <span className="shrink-0 text-[10.5px] text-muted-foreground tabular-nums">
                  {task.key}
                </span>
                <span className="min-w-0 flex-1 truncate text-[12px] text-foreground/90">
                  {task.title}
                </span>
              </div>
            ))}
            <More count={tasks.length - TASK_LIMIT} />
          </div>
        ) : null}
        {peek.workspaces.length > 0 ? (
          <div data-forca-space-peek-section="workspaces">
            <PeekLabel>{t('fleet.spaces.peek.workspacesLabel', 'Workspaces')}</PeekLabel>
            {peek.workspaces.slice(0, WORKSPACE_LIMIT).map((workspace) => (
              <button
                key={workspace.id}
                type="button"
                data-forca-space-peek-workspace={workspace.id}
                onClick={() => {
                  onDone()
                  activateAndRevealWorkspace(workspace.id)
                }}
                className="flex h-6 w-full min-w-0 items-center gap-2 rounded-md px-1.5 text-left outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring"
              >
                {workspace.state ? (
                  <AgentStateDot state={workspace.state} size="sm" />
                ) : (
                  <span aria-hidden className="size-2 shrink-0 rounded-full border border-border" />
                )}
                <span className="min-w-0 flex-1 truncate text-[12px] text-foreground/90">
                  {workspace.name}
                </span>
                {workspace.asleep > 0 ? (
                  <span
                    data-forca-space-peek-asleep={workspace.asleep}
                    title={t('fleet.spaces.peek.asleep', '{{count}} pages asleep', {
                      count: workspace.asleep,
                      defaultValue_one: '{{count}} page asleep'
                    })}
                    className="flex shrink-0 items-center gap-0.5 text-[10.5px] text-muted-foreground tabular-nums"
                  >
                    <Moon aria-hidden className="size-3" />
                    {workspace.asleep}
                  </span>
                ) : null}
                <span className="shrink-0 text-[10.5px] text-muted-foreground tabular-nums">
                  {t('fleet.spaces.peek.tabs', '{{count}} tabs', {
                    count: workspace.tabs,
                    defaultValue_one: '{{count}} tab'
                  })}
                </span>
              </button>
            ))}
            <More count={peek.workspaces.length - WORKSPACE_LIMIT} />
          </div>
        ) : null}
        {section('finished', t('fleet.spaces.peek.finished', 'Recently finished'), peek.finished)}
      </div>
      <div className="mt-1.5 flex items-center gap-1 border-t border-border/60 px-0.5 pt-1.5">
        <Button
          type="button"
          size="xs"
          variant="ghost"
          data-forca-space-peek-action="new-chat"
          onClick={() => {
            onDone()
            newChatInSpace(space.id)
          }}
        >
          <MessageSquarePlus />
          {t('fleet.spaces.peek.newChat', 'New chat')}
        </Button>
        <Button
          type="button"
          size="xs"
          variant="ghost"
          className="ms-auto"
          data-forca-space-peek-action="open"
          onClick={() => {
            onDone()
            switchToSpace(space.id)
          }}
        >
          <SquareArrowRight />
          {t('fleet.spaces.peek.open', 'Open')}
        </Button>
      </div>
    </div>
  )
}
