import { useCallback, useContext, useMemo, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { NativeChatViewTabContext } from '@/components/native-chat/pane/ownership/native-chat-view-memory'
import { chatChips, oneLineChips, type ChatChip } from './chat-chips-model'
import { closeChipTab, reopenClosedChip, showTabBesideChat } from './chat-chips-actions'
import { useChatChipsStyle } from './chat-chips-style-store'
import { ChatTabChip } from './ChatTabChip'
import { workspaceOwners, type ChatKey } from './tab-owner-model'
import { chatKeyForTab } from './tab-owner-resolve'
import { useChatTabOwners } from './tab-owner-store'
import { useIsChatRoom } from './chat-room-store'
import { openAsRoomTrailing } from './ChatRoomEntryPoints'

type ChatTabRef = { tabId: string; worktreeId: string }

/** Extra actions at the end of the list for one chat, such as "Open as a room" (rooms step). */
export type ChatTabChipsTrailing = (chat: ChatKey, chips: readonly ChatChip[]) => React.ReactNode

const FOCUS_RING = 'outline-none focus-visible:ring-2 focus-visible:ring-ring'
// data-fleet-chat-tab-chips: tab-owner-resolve.ts skips clicks here; the chips link tabs themselves.
const SHELL = 'my-3 rounded-lg border border-border/70 px-2.5 py-2'

/** A chat drawn over a terminal pane has no chat-tab context; its pane names the tab. */
function terminalChatTab(element: HTMLElement): ChatTabRef | null {
  const id = element.closest('[data-terminal-tab-id]')?.getAttribute('data-terminal-tab-id')
  if (!id) {
    return null
  }
  for (const [worktreeId, tabs] of Object.entries(useAppStore.getState().unifiedTabsByWorktree)) {
    const tab = tabs.find(
      (candidate) =>
        candidate.id === id || (candidate.contentType === 'terminal' && candidate.entityId === id)
    )
    if (tab) {
      return { tabId: tab.id, worktreeId }
    }
  }
  return null
}

/**
 * Forca fork: the tabs this chat opened, at the end of its transcript. Draws nothing when the
 * chat owns no tabs. See fleet/plans/spaces-rooms.md, "Chats (not rooms): chips at the end".
 */
export function ChatTabChips({
  trailing = openAsRoomTrailing
}: {
  trailing?: ChatTabChipsTrailing
}) {
  const viewTab = useContext(NativeChatViewTabContext)
  const [coverTab, setCoverTab] = useState<ChatTabRef | null>(null)
  const probe = useCallback((element: HTMLSpanElement | null) => {
    if (element) {
      setCoverTab(terminalChatTab(element))
    }
  }, [])
  const ref = viewTab ?? coverTab
  if (!ref) {
    return <span ref={probe} hidden />
  }
  return <ChatTabChipList chatTab={ref} trailing={trailing} />
}

function ChatTabChipList({
  chatTab,
  trailing
}: {
  chatTab: ChatTabRef
  trailing?: ChatTabChipsTrailing
}): React.JSX.Element | null {
  const { worktreeId, tabId: chatTabId } = chatTab
  const tabs = useAppStore((s) => s.unifiedTabsByWorktree[worktreeId])
  const browserTabs = useAppStore((s) => s.browserTabsByWorktree[worktreeId])
  const groups = useAppStore((s) => s.groupsByWorktree[worktreeId])
  const owners = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId))
  const chatTabEntry = tabs?.find((tab) => tab.id === chatTabId)
  const chat = chatTabEntry ? chatKeyForTab(chatTabEntry) : null
  const chips = useMemo(
    () =>
      chat
        ? chatChips({
            owners,
            chat,
            tabs: tabs ?? [],
            browserTabs,
            groups: groups ?? [],
            chatGroupId: chatTabEntry?.groupId
          })
        : [],
    [owners, chat, tabs, browserTabs, groups, chatTabEntry?.groupId]
  )
  const style = useChatChipsStyle((s) => s.style)
  const [expanded, setExpanded] = useState(false)
  const t = useTranslate()
  // A room lists its tabs on its right side and in the tree, not here.
  const isRoom = useIsChatRoom(chat)
  if (!chat || chips.length === 0 || isRoom) {
    return null
  }
  const onOpen = (chip: ChatChip): void => {
    if (chip.open) {
      showTabBesideChat(worktreeId, chatTabId, chip.tabId)
      return
    }
    const record = owners.closed.find((entry) => entry.tabId === chip.tabId)
    if (record) {
      reopenClosedChip(worktreeId, chatTabId, chat, record)
    }
  }
  const onClose = (chip: ChatChip): void => closeChipTab(worktreeId, chip.tabId)
  const openCount = chips.filter((chip) => chip.open).length
  const renderChip = (chip: ChatChip) => (
    <ChatTabChip key={chip.tabId} chip={chip} onOpen={onOpen} onClose={onClose} />
  )
  const extra = trailing?.(chat, chips)
  const label = t('fleet.chatRooms.chips.region', 'Tabs from this chat')

  if (style === 'full') {
    return (
      <section data-fleet-chat-tab-chips="" aria-label={label} className={SHELL}>
        <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{label}</span>
          <span>
            {t('fleet.chatRooms.chips.fullCounts', '{{open}} open · {{closed}} closed', {
              open: openCount,
              closed: chips.length - openCount
            })}
          </span>
          {extra ? <span className="ml-auto">{extra}</span> : null}
        </div>
        <div className="flex flex-wrap gap-1.5">{chips.map(renderChip)}</div>
      </section>
    )
  }

  const { visible, hidden } = oneLineChips(chips)
  const shown = expanded ? chips : visible
  const toggleHint = expanded
    ? t('fleet.chatRooms.chips.showFewer', 'Show fewer')
    : t('fleet.chatRooms.chips.showAll', 'Show all tabs')
  return (
    <section data-fleet-chat-tab-chips="" aria-label={label} className={SHELL}>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          title={toggleHint}
          aria-expanded={expanded}
          onClick={() => setExpanded((value) => !value)}
          className={cn(
            'flex h-6 items-center gap-1 rounded-md px-1.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground',
            FOCUS_RING
          )}
        >
          {t('fleet.chatRooms.chips.summary', '{{count}} tabs · {{open}} open', {
            count: chips.length,
            open: openCount
          })}
          <ChevronDown
            aria-hidden
            className={cn('size-3 transition-transform', expanded && 'rotate-180')}
          />
        </button>
        {shown.map(renderChip)}
        {!expanded && hidden > 0 ? (
          <button
            type="button"
            title={toggleHint}
            onClick={() => setExpanded(true)}
            className={cn(
              'h-6 rounded-md px-1.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground',
              FOCUS_RING
            )}
          >
            {t('fleet.chatRooms.chips.more', '+{{count}} more', { count: hidden })}
          </button>
        ) : null}
        {extra ? <span className="ml-auto">{extra}</span> : null}
      </div>
    </section>
  )
}
