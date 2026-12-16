import React from 'react'
import { ArrowUpDown, Brush, Copy, Clock, MessageSquareOff, Trash2 } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useNow } from '@/lib/window-activity/use-now'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { findWorktreeById } from '@/store/github/refresh/worktree-refresh'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import type { SpaceId } from '../../spaces/spaces-model'
import { useSpaceWorkspaces } from '../../spaces/space-data'
import { useChatTabOwners } from '../../chat-rooms/tab-owner-store'
import { useKeepLoaded } from '../keep-loaded/keep-loaded-store'
import { useSpaceTabPins } from './space-tab-pins-store'
import { useTabTidy } from './tab-tidy-store'
import {
  AUTO_CLOSE_AFTER,
  autoCloseAfterMs,
  planTidy,
  TAB_GROUPS,
  TAB_SORTS,
  type AutoCloseAfter,
  type TabGrouping,
  type TabSort,
  type TidyPlan
} from './tab-tidy'
import { busyChatKeys, closeTabsWithUndo, tidyCandidates } from './tab-tidy-actions'

const SORT_LABELS: Record<TabSort, string> = {
  opened: 'Order opened',
  newest: 'Newest first',
  lastSeen: 'Last looked at',
  title: 'Title',
  site: 'Site'
}
const GROUP_LABELS: Record<TabGrouping, string> = {
  none: 'No groups',
  kind: 'By kind (pages, terminals, files)',
  site: 'By site'
}
const AUTO_LABELS: Record<AutoCloseAfter, string> = {
  never: 'Off',
  '1d': 'After 1 day',
  '3d': 'After 3 days',
  '1w': 'After 1 week'
}

function tabs(count: number): string {
  return count === 1 ? '1 tab' : `${count} tabs`
}

/** What each clear would close in the space, read when the menu opens. */
function usePlan(space: SpaceId, chats: readonly DashboardAgentRow[]): TidyPlan {
  const workspaces = useSpaceWorkspaces(space)
  const owners = useChatTabOwners((state) => state.byWorkspace)
  const pins = useSpaceTabPins((state) => state.pins)
  const kept = useKeepLoaded((state) => state.kept)
  const now = useNow(60_000)
  // The menu's content mounts each time it opens, so this read is fresh.
  const state = useAppStore.getState()
  return planTidy(
    tidyCandidates(
      state,
      workspaces.map((workspace) => workspace.id),
      owners,
      pins,
      kept
    ),
    now,
    busyChatKeys(state, chats)
  )
}

function ClearItems({
  space,
  chats
}: {
  space: SpaceId
  chats: readonly DashboardAgentRow[]
}): React.JSX.Element {
  const plan = usePlan(space, chats)
  const state = useAppStore.getState()
  const active = state.activeWorktreeId
  const activeName = active ? (findWorktreeById(state, active)?.displayName ?? '') : ''
  const here = plan.allButKept.filter((tab) => tab.worktreeId === active)
  const item = (
    key: string,
    Icon: typeof Brush,
    label: string,
    list: TidyPlan['tidy'],
    done: string
  ): React.JSX.Element => (
    <DropdownMenuItem
      key={key}
      data-forca-tabs-clear={key}
      disabled={list.length === 0}
      onSelect={() => closeTabsWithUndo(list, `${done}: ${tabs(list.length)} closed`)}
    >
      <Icon className="size-3.5 shrink-0" />
      <span className="flex-1">{label}</span>
      <span className="text-[11px] text-muted-foreground">{list.length}</span>
    </DropdownMenuItem>
  )
  return (
    <>
      {item('tidy', Brush, 'Tidy up now', plan.tidy, 'Tidied up')}
      {item('duplicates', Copy, 'Close duplicates', plan.duplicates, 'Duplicates')}
      {item('left-open', Clock, 'Close tabs left open', plan.leftOpen, 'Tabs left open')}
      {item(
        'finished-chats',
        MessageSquareOff,
        'Close tabs from finished chats',
        plan.fromFinishedChats,
        'Finished chats'
      )}
      {active
        ? item(
            'all-here',
            Trash2,
            `Close all in ${activeName || 'this workspace'}`,
            here,
            activeName || 'This workspace'
          )
        : null}
      <div className="px-2 py-1 text-[11px] leading-snug text-muted-foreground">
        Closes pages and files only, never terminals, space tabs or pages kept loaded. Tidy up skips
        tabs a working chat opened. Undo opens them again.
      </div>
    </>
  )
}

/** Tabs header "…": sort, group, clear in several ways, and auto-tidy. */
export function TabsTidyMenu({
  space,
  chats
}: {
  space: SpaceId
  chats: readonly DashboardAgentRow[]
}): React.JSX.Element {
  const sort = useTabTidy((state) => state.sort)
  const group = useTabTidy((state) => state.group)
  const autoCloseAfter = useTabTidy((state) => state.autoCloseAfter)
  const set = useTabTidy((state) => state.set)
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Sort and tidy tabs"
          title="Sort and tidy tabs"
          data-forca-tabs-tidy-menu
          className="grid size-5 place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <ArrowUpDown className="size-3.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72" data-forca-tabs-tidy-list>
        <DropdownMenuLabel>Sort by</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={sort}
          onValueChange={(value) => {
            const next = TAB_SORTS.find((entry) => entry === value)
            if (next) {
              set({ sort: next })
            }
          }}
        >
          {TAB_SORTS.map((entry) => (
            <DropdownMenuRadioItem key={entry} value={entry} onSelect={(e) => e.preventDefault()}>
              {SORT_LABELS[entry]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>Group: {GROUP_LABELS[group]}</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup
              value={group}
              onValueChange={(value) => {
                const next = TAB_GROUPS.find((entry) => entry === value)
                if (next) {
                  set({ group: next })
                }
              }}
            >
              {TAB_GROUPS.map((entry) => (
                <DropdownMenuRadioItem key={entry} value={entry}>
                  {GROUP_LABELS[entry]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Clear</DropdownMenuLabel>
        <ClearItems space={space} chats={chats} />
        <DropdownMenuSeparator />
        <DropdownMenuSub>
          <DropdownMenuSubTrigger data-forca-tabs-auto-tidy>
            Auto-tidy: {AUTO_LABELS[autoCloseAfter]}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-64">
            <div className="px-2 py-1 text-[11px] leading-snug text-muted-foreground">
              Closes pages and files nobody looked at for this long, unless a working chat opened
              them. Undo stays open for a while.
            </div>
            <DropdownMenuRadioGroup
              value={autoCloseAfter}
              onValueChange={(value) => {
                const next = AUTO_CLOSE_AFTER.find((entry) => entry === value)
                if (next) {
                  set({ autoCloseAfter: next })
                }
              }}
            >
              {AUTO_CLOSE_AFTER.map((entry) => (
                <DropdownMenuRadioItem key={entry} value={entry}>
                  {AUTO_LABELS[entry]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// Auto-tidy looks at most this often.
const AUTO_TIDY_EVERY_MS = 10 * 60_000

/**
 * Runs auto-tidy for the space on screen while its sidebar is shown: closes pages and files
 * nobody looked at for the chosen time, unless a working chat opened them, with Undo.
 */
export function TabAutoTidy({
  space,
  chats
}: {
  space: SpaceId
  chats: readonly DashboardAgentRow[]
}): null {
  const after = useTabTidy((state) => autoCloseAfterMs(state.autoCloseAfter))
  const workspaces = useSpaceWorkspaces(space)
  const now = useNow(60_000)
  const lastRun = React.useRef(0)
  React.useEffect(() => {
    if (after === null || now - lastRun.current < AUTO_TIDY_EVERY_MS) {
      return
    }
    lastRun.current = now
    const state = useAppStore.getState()
    const plan = planTidy(
      tidyCandidates(
        state,
        workspaces.map((workspace) => workspace.id),
        useChatTabOwners.getState().byWorkspace,
        useSpaceTabPins.getState().pins,
        useKeepLoaded.getState().kept
      ),
      now,
      busyChatKeys(state, chats),
      after
    )
    closeTabsWithUndo(plan.idle, `Auto-tidy: ${tabs(plan.idle.length)} closed`)
  }, [after, now, workspaces, chats])
  return null
}
