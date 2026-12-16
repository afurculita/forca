import React from 'react'
import { Clock, X } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useNow } from '@/lib/window-activity/use-now'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { BrowserFavicon } from '@/components/browser-pane/describe-page/browser-favicon'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import type { SpaceId } from '../../spaces/spaces-model'
import { useSpaceWorkspaces } from '../../spaces/space-data'
import { KIND_ICONS } from '../../pane-tab-kinds/PaneAllowedTabsMenu'
import { paneTabKindOf, type PaneTabKind } from '../../pane-tab-kinds/pane-tab-kinds'
import { useChatTabOwners } from '../../chat-rooms/tab-owner-store'
import { workspaceOwners } from '../../chat-rooms/tab-owner-model'
import { chatKeyForTab } from '../../chat-rooms/tab-owner-resolve'
import { liveTabTitle } from '../../chat-rooms/chat-chips-model'
import { closeChipTab } from '../../chat-rooms/chat-chips-actions'
import { useKeepLoaded } from '../keep-loaded/keep-loaded-store'
import { useSpaceTabPins } from './space-tab-pins-store'
import { leftOpenAge, leftOpenTabs, tabLastSeen } from './left-open'
import { terminalOrTabTitle } from './WorkspaceOpenTabRows'
import { TAB_ROW_BUTTON } from './TabRowMenu'

const FIELDS = [
  'activeWorktreeId',
  'unifiedTabsByWorktree',
  'browserTabsByWorktree',
  'tabsByWorktree',
  'groupsByWorktree'
] as const

type Row = {
  worktreeId: string
  tabId: string
  label: string
  kind: PaneTabKind
  pageId: string | null
  favicon: string | null
  age: string
}

type Group = { key: string; title: string; rows: Row[] }

/** The chat's name, as its tab shows it. */
function chatTitle(tab: {
  customLabel: string | null
  generatedLabel?: string | null
  label: string
}) {
  return tab.customLabel || tab.generatedLabel || tab.label || 'Chat'
}

/**
 * Tabs header: "5 left open" when the space has tabs nobody looked at for 4 hours, most often
 * pages a chat opened and everyone forgot. Its list groups them by the chat that opened them;
 * a row shows the tab, × closes it, and "Close all" closes every one.
 */
export function LeftOpenReview({
  space,
  chats
}: {
  space: SpaceId
  chats: readonly DashboardAgentRow[]
}): React.JSX.Element | null {
  const workspaces = useSpaceWorkspaces(space)
  const owners = useChatTabOwners((state) => state.byWorkspace)
  const pins = useSpaceTabPins((state) => state.pins)
  const kept = useKeepLoaded((state) => state.kept)
  const now = useNow(60_000)
  const [open, setOpen] = React.useState(false)
  const names = new Map(workspaces.map((workspace) => [workspace.id, workspace.displayName]))
  // One string, so the header redraws only when the list changes.
  const json = useAppStoreFields(FIELDS, (state) => {
    const chatTerminalIds = new Set(
      chats.flatMap((row) => [row.tab.id, row.paneKey.split(':')[0] ?? ''])
    )
    const pinned = new Set(
      Object.values(pins).flatMap((list) => list.map((pin) => `${pin.worktreeId}\n${pin.tabId}`))
    )
    const groups = new Map<string, Group>()
    for (const [worktreeId, name] of names) {
      const tabs = state.unifiedTabsByWorktree[worktreeId] ?? []
      const pages = state.browserTabsByWorktree[worktreeId]
      const links = workspaceOwners(owners, worktreeId).links
      const onScreen = new Set(
        worktreeId === state.activeWorktreeId
          ? (state.groupsByWorktree[worktreeId] ?? []).map((group) => group.activeTabId)
          : []
      )
      const candidates = tabs.map((tab) => ({
        tab,
        worktreeId,
        tabId: tab.id,
        lastSeen: tabLastSeen(tab),
        shown: onScreen.has(tab.id),
        chat:
          tab.contentType === 'agent-session' ||
          (tab.contentType === 'terminal' &&
            (chatTerminalIds.has(tab.entityId) || chatTerminalIds.has(tab.id))),
        kept:
          pinned.has(`${worktreeId}\n${tab.id}`) ||
          (tab.contentType === 'browser' && kept[tab.entityId] === true)
      }))
      for (const entry of leftOpenTabs(candidates, now)) {
        const { tab } = entry
        const owner = links[tab.id]?.chat
        const chatTab = owner ? tabs.find((candidate) => chatKeyForTab(candidate) === owner) : null
        const key = owner ?? `workspace:${worktreeId}`
        const title = chatTab
          ? chatTitle(chatTab)
          : owner
            ? `A closed chat · ${name}`
            : `Not from a chat · ${name}`
        const page =
          tab.contentType === 'browser'
            ? pages?.find((candidate) => candidate.id === tab.entityId)
            : undefined
        const group = groups.get(key) ?? { key, title, rows: [] }
        group.rows.push({
          worktreeId,
          tabId: tab.id,
          label: page ? liveTabTitle(tab, pages) : terminalOrTabTitle(state, worktreeId, tab),
          kind: paneTabKindOf(tab.contentType, tab.viewMode),
          pageId: page?.id ?? null,
          favicon: page?.faviconUrl ?? null,
          age: leftOpenAge(entry.lastSeen, now)
        })
        groups.set(key, group)
      }
    }
    return JSON.stringify([...groups.values()])
  })
  const groups = JSON.parse(json) as Group[]
  const count = groups.reduce((sum, group) => sum + group.rows.length, 0)
  if (count === 0) {
    return null
  }
  const show = (row: Row): void => {
    if (useAppStore.getState().activeWorktreeId !== row.worktreeId) {
      activateAndRevealWorkspace(row.worktreeId)
    }
    useAppStore.getState().activateTab(row.tabId, { worktreeId: row.worktreeId })
  }
  return (
    <DropdownMenu modal={false} open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-forca-left-open={count}
          title="Tabs nobody looked at for 4 hours or more"
          className="flex h-5 items-center gap-1 rounded px-1 text-[10.5px] font-medium tracking-normal text-muted-foreground normal-case hover:bg-accent hover:text-foreground"
        >
          <Clock aria-hidden className="size-3" />
          {count} left open
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="scrollbar-sleek max-h-[28rem] w-80 overflow-y-auto"
        data-forca-left-open-list
      >
        <div className="px-2 pt-1.5 pb-1 text-[11px] text-muted-foreground">
          Not looked at for 4 hours or more. Space tabs and pages kept loaded are left out.
        </div>
        {groups.map((group) => (
          <React.Fragment key={group.key}>
            <DropdownMenuLabel className="truncate text-[11px]">{group.title}</DropdownMenuLabel>
            {group.rows.map((row) => {
              const Icon = KIND_ICONS[row.kind]
              return (
                <DropdownMenuItem
                  key={`${row.worktreeId}:${row.tabId}`}
                  data-forca-left-open-row={row.tabId}
                  onSelect={() => show(row)}
                  className="group gap-2"
                >
                  {row.pageId ? (
                    <BrowserFavicon
                      faviconUrl={row.favicon}
                      loading={false}
                      className="size-4 shrink-0"
                      fallbackClassName="text-muted-foreground"
                    />
                  ) : (
                    <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                  )}
                  <span className="min-w-0 flex-1 truncate">{row.label}</span>
                  <span className="shrink-0 text-[10.5px] text-muted-foreground">{row.age}</span>
                  <button
                    type="button"
                    aria-label="Close tab"
                    onClick={(event) => {
                      event.preventDefault()
                      event.stopPropagation()
                      closeChipTab(row.worktreeId, row.tabId)
                    }}
                    className={TAB_ROW_BUTTON}
                  >
                    <X className="size-3.5" />
                  </button>
                </DropdownMenuItem>
              )
            })}
          </React.Fragment>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          data-forca-left-open-close-all
          onSelect={() => {
            for (const group of groups) {
              for (const row of group.rows) {
                closeChipTab(row.worktreeId, row.tabId)
              }
            }
          }}
        >
          <X className="size-3.5 shrink-0" />
          Close all {count}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
