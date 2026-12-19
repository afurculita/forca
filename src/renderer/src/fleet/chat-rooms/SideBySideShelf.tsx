import React from 'react'
import { Columns2, Rows2 } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useWorktreeAgentRow } from '@/components/sidebar/workspace-card/activity/useWorktreeAgentRows'
import { useAgentRowConversationName } from '@/components/dashboard/rows/use-agent-row-conversation-name'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import { getAgentRowPrimaryText } from '../../../../shared/agent-status/presentation/agent-row-primary-text'
import type { WorkspaceOpenTabsView } from '../browser/sidebar-tabs/WorkspaceOpenTabRows'
import { useTabAiTitles } from '../tab-titles/use-tab-ai-titles'
import { liveTabTitle } from './chat-chips-model'
import { tabAgentPaneKey } from './chat-room-status'
import { splitRoom, splitTabIds, type OutsideSplit, type SplitPart } from './outside-split-model'
import { showSplit, unsplit, useWorkspaceSplits } from './outside-splits'
import { splitRowName, tabPartName } from './side-by-side-shelf-model'
import { chatKeyForTab } from './tab-owner-resolve'
import '../browser/sidebar-tabs/active-glass.css'

type View = NonNullable<WorkspaceOpenTabsView>

/**
 * Forca fork (fleet/plans/simple-screens.md, "How the sidebar shows an outside split", build step
 * 7): the "Side by side" shelf just above Tabs. One row per outside split of the workspace on
 * screen, naming its parts. The split on screen is highlighted; a click brings a split back;
 * "Unsplit" on hover forgets it and closes nothing. It belongs to no one: the parts' own rows stay
 * where they are. With no split there is no shelf at all.
 */
export function SideBySideShelf({
  view,
  label
}: {
  view: View
  label: (children: React.ReactNode) => React.ReactNode
}): React.JSX.Element | null {
  const { splits, onScreen } = useWorkspaceSplits(view.worktreeId)
  return splits.length > 0 ? (
    <ShelfList view={view} splits={splits} onScreen={onScreen} label={label} />
  ) : null
}

function ShelfList({
  view,
  splits,
  onScreen,
  label
}: {
  view: View
  splits: readonly OutsideSplit[]
  onScreen: string | null
  label: (children: React.ReactNode) => React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const { worktreeId } = view
  // The same names as the Tabs rows: their AI names (asked for once, by either list), else labels.
  const partIds = new Set(splits.flatMap(splitTabIds))
  const aiTitles = useTabAiTitles(
    worktreeId,
    view.rows.filter((row) => partIds.has(row.tabId))
  )
  const labels = new Map(view.rows.map((row) => [row.tabId, row.label]))
  const tabName = (tabId: string): string => tabPartName(tabId, aiTitles, labels)
  return (
    <div data-side-by-side-shelf={worktreeId}>
      {label(<span>{t('fleet.sideBySide.title', 'Side by side')}</span>)}
      {splits.map((split) => (
        <ShelfRow
          key={split.id}
          worktreeId={worktreeId}
          split={split}
          on={split.id === onScreen}
          tabName={tabName}
        />
      ))}
    </div>
  )
}

type RowProps = {
  worktreeId: string
  split: OutsideSplit
  on: boolean
  tabName: (tabId: string) => string
}

/** A split's row. Its room part, if any, is named as the chat's own row names it. */
function ShelfRow(props: RowProps): React.JSX.Element {
  const { worktreeId, split } = props
  const chat = splitRoom(split)
  const chatTab = useAppStoreKey('unifiedTabsByWorktree', (all) =>
    chat ? (all[worktreeId]?.find((tab) => chatKeyForTab(tab) === chat) ?? null) : null
  )
  const paneKey = useAppStoreKey('agentStatusByPaneKey', (statuses) =>
    chatTab ? tabAgentPaneKey(statuses, chatTab) : null
  )
  const agent = useWorktreeAgentRow(paneKey ?? '')
  const fallback = chatTab ? liveTabTitle(chatTab, undefined) : ''
  return agent ? (
    <ChatNamedRow {...props} agent={agent} fallback={fallback} />
  ) : (
    <ShelfRowBody {...props} roomName={fallback} />
  )
}

function ChatNamedRow({
  agent,
  fallback,
  ...props
}: RowProps & { agent: DashboardAgentRow; fallback: string }): React.JSX.Element {
  const name = useAgentRowConversationName(agent)
  return (
    <ShelfRowBody {...props} roomName={name || getAgentRowPrimaryText(agent.entry) || fallback} />
  )
}

function ShelfRowBody({
  worktreeId,
  split,
  on,
  tabName,
  roomName
}: RowProps & { roomName: string }): React.JSX.Element {
  const t = useTranslate()
  const nameOf = (part: SplitPart): string => (part.kind === 'tab' ? tabName(part.tabId) : roomName)
  const name = splitRowName(split, nameOf)
  const Icon = split.direction === 'column' ? Rows2 : Columns2
  const bringBack = (): void => showSplit(worktreeId, split.id)
  const unsplitLabel = t('fleet.sideBySide.unsplit', 'Unsplit')
  return (
    <div
      data-side-by-side-row={split.id}
      data-side-by-side-on={on ? '' : undefined}
      data-forca-active-glass={on}
      aria-current={on ? 'page' : undefined}
      role="button"
      tabIndex={0}
      title={
        on
          ? t('fleet.sideBySide.onScreen', 'On screen now')
          : t('fleet.sideBySide.bringBack', 'Bring this split back')
      }
      onClick={bringBack}
      onKeyDown={(event) => {
        if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault()
          bringBack()
        }
      }}
      // The same row as under Tabs; the split on screen gets its look from active-glass.css.
      className="group relative flex h-7 min-w-0 cursor-default items-center gap-2 rounded-md px-1.5 ps-[11px] text-[12.5px] text-foreground/85 outline-none hover:bg-accent/60 focus-visible:ring-1 focus-visible:ring-ring"
    >
      <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      <span data-side-by-side-name className="min-w-0 flex-1 truncate">
        {name}
      </span>
      <button
        type="button"
        data-side-by-side-unsplit={split.id}
        aria-label={unsplitLabel}
        title={t('fleet.sideBySide.unsplitHint', 'Undo this split. Nothing closes.')}
        onClick={(event) => {
          event.stopPropagation()
          unsplit(worktreeId, split.id)
        }}
        className="hidden shrink-0 rounded border border-border bg-background px-1.5 text-[11px] leading-4 text-muted-foreground group-focus-within:inline-flex group-hover:inline-flex hover:text-foreground"
      >
        {unsplitLabel}
      </button>
    </div>
  )
}
