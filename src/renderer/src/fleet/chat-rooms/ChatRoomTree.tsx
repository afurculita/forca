import { useMemo } from 'react'
import { ChevronRight, Moon } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { liveTabTitle } from './chat-chips-model'
import { selectChatRoomTab } from './chat-room-actions'
import { ROOM_TAB_SECTIONS, roomTabSection } from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { useTabRunning } from './chat-room-status'
import { chatKeyForTab } from './tab-owner-resolve'
import { useChatOpenTabIds } from './tab-owner-store'
import { useChatRoomView } from './use-chat-room-view'
import { useRoomSectionLabels } from './use-room-section-labels'
import { KIND_ICONS } from './ChatTabChip'
import { ROOM_FOCUS_RING } from './ChatRoomHeaderControls'
import { useTabAsleep } from '../spaces/use-tab-asleep'

const ROW = cn(
  'flex h-6 w-full min-w-0 items-center gap-1.5 rounded-md px-1.5 text-left text-xs text-muted-foreground hover:bg-accent hover:text-foreground',
  ROOM_FOCUS_RING
)

/** The chat tab behind a sidebar agent row; pane keys are `<tab id>:<leaf id>`. */
function useChatTabForPane(worktreeId: string, paneKey: string): Tab | null {
  const tabId = paneKey.split(':')[0] ?? ''
  return useAppStore(
    (state) =>
      state.unifiedTabsByWorktree[worktreeId]?.find(
        (tab) => tab.id === tabId || (tab.contentType === 'terminal' && tab.entityId === tabId)
      ) ?? null
  )
}

/**
 * Sidebar seam: under a room's chat row, its tabs grouped into Pages, Terminals, Changes and
 * Files. Draws nothing for a chat that is not a room, or for a room with no tabs yet.
 */
export function ChatRoomTree({
  worktreeId,
  paneKey
}: {
  worktreeId: string
  paneKey: string
}): React.JSX.Element | null {
  const chatTab = useChatTabForPane(worktreeId, paneKey)
  const chat = chatTab ? chatKeyForTab(chatTab) : null
  const entry = useChatRooms((s) => (chat ? s.rooms[chat] : undefined))
  return chatTab && chat && entry?.on ? (
    <ChatRoomTreeBody worktreeId={worktreeId} chatTab={chatTab} open={entry.treeOpen} />
  ) : null
}

function ChatRoomTreeBody({
  worktreeId,
  chatTab,
  open
}: {
  worktreeId: string
  chatTab: Tab
  open: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  const labels = useRoomSectionLabels()
  const chat = chatKeyForTab(chatTab)
  const ownedIds = useChatOpenTabIds(worktreeId, chat)
  const tabs = useAppStore((state) => state.unifiedTabsByWorktree[worktreeId])
  const pages = useAppStore((state) => state.browserTabsByWorktree[worktreeId])
  const view = useChatRoomView(worktreeId)
  const onScreen = view?.chatTabId === chatTab.id
  const selected = useAppStore((state) =>
    onScreen && view
      ? (state.groupsByWorktree[worktreeId]?.find((group) => group.id === view.right)
          ?.activeTabId ?? null)
      : null
  )
  const owned = useMemo(
    () =>
      ownedIds.flatMap((id) => {
        const tab = tabs?.find((entry) => entry.id === id)
        return tab ? [tab] : []
      }),
    [ownedIds, tabs]
  )
  const toggle = (): void => {
    if (chat) {
      useChatRooms.getState().setTreeOpen(chat, !open)
    }
  }
  // A room with no tabs has nothing to list, so the sidebar shows no "Room · 0 tabs" line.
  if (owned.length === 0) {
    return null
  }
  return (
    <div data-chat-room-tree={chat ?? ''} className="ms-5 mt-0.5 mb-1 flex flex-col">
      <button type="button" aria-expanded={open} onClick={toggle} className={ROW}>
        <ChevronRight
          aria-hidden
          className={cn('size-3 shrink-0 transition-transform', open && 'rotate-90')}
        />
        <span className="truncate">
          {t('fleet.chatRooms.tree.summary', 'Room · {{count}} tabs', {
            count: owned.length,
            defaultValue_one: 'Room · {{count}} tab'
          })}
        </span>
      </button>
      {open ? (
        <div role="group" className="flex flex-col">
          {ROOM_TAB_SECTIONS.map((section) => {
            const group = owned.filter((tab) => roomTabSection(tab.contentType) === section)
            return group.length === 0 ? null : (
              <div key={section} className="flex flex-col">
                <div className="ms-1.5 mt-1 text-3xs font-semibold tracking-wider text-muted-foreground/80 uppercase">
                  {labels[section]}
                </div>
                {group.map((tab) => (
                  <TreeRow
                    key={tab.id}
                    tab={tab}
                    title={liveTabTitle(tab, pages)}
                    selected={tab.id === selected}
                    onSelect={() => selectChatRoomTab(worktreeId, chatTab.id, tab.id)}
                  />
                ))}
              </div>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

function TreeRow({
  tab,
  title,
  selected,
  onSelect
}: {
  tab: Tab
  title: string
  selected: boolean
  onSelect: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const running = useTabRunning(tab)
  const asleep = useTabAsleep(tab)
  const Icon = KIND_ICONS[tab.contentType]
  return (
    <button
      type="button"
      data-chat-room-tree-row={tab.id}
      aria-current={selected ? 'true' : undefined}
      onClick={onSelect}
      className={cn(ROW, 'ps-3', selected && 'bg-accent text-foreground')}
    >
      <Icon aria-hidden className="size-3.5 shrink-0" />
      <span className={cn('min-w-0 flex-1 truncate', asleep && 'opacity-60')}>{title}</span>
      {asleep ? (
        <Moon
          data-chat-room-tree-asleep
          aria-label={t('fleet.spaces.asleep', 'Asleep')}
          className="size-3 shrink-0 opacity-60"
        />
      ) : null}
      {running ? (
        <span
          aria-label={t('fleet.chatRooms.running', 'Still running')}
          className="size-1.5 shrink-0 rounded-full bg-primary"
        />
      ) : null}
    </button>
  )
}
