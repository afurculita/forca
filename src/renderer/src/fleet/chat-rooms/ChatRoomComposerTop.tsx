import { useEffect, useState } from 'react'
import { LayoutPanelLeft, X } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useShallow } from '@/store/shallow'
import { Button } from '@/components/ui/button'
import { useTranslate, useIntlLocale } from '@/i18n/use-translate'
import type { NativeChatComposerProps } from '@/components/native-chat/composer/native-chat-composer-types'
import type { TabContentType } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import type { RoomTabSection } from './chat-room-model'
import { setChatRoomMode } from './chat-room-actions'
import { makeChatRoomUndoable, undoChatRoom } from './chat-room-undo'
import {
  countTabsBySection,
  isFreshChatTab,
  shouldApplyRunDefault,
  shouldOfferRoom,
  tabCountsPhrase
} from './chat-room-start-model'
import { useChatRoomStart, useChatRunDefault } from './chat-room-start-store'
import { useChatRooms, useIsChatRoom } from './chat-room-store'
import type { ChatKey } from './tab-owner-model'
import { useChatOpenTabIds } from './tab-owner-store'
import { useChatOfTab, useChatTabRef } from './use-chat-tab-ref'

// How long a new chat's prompt box shows no message before the default mode applies.
const DEFAULT_SETTLE_MS = 800
// The composer's own column, so the line lines up with the prompt box below it.
// The chat dock lets clicks through to the transcript scrolling behind it, so each line opts back
// in and hides the messages under it, as upstream's own dock rows do.
const LINE =
  'pointer-events-auto mx-auto flex w-full max-w-(--chat-content-max-width) flex-wrap items-center gap-x-2 gap-y-1 rounded-md bg-chat-canvas px-2 pb-1.5 text-xs text-muted-foreground'

/**
 * Prompt-box seam, above the message box. Notes when the chat has its first message (the Chat/Room
 * switch goes away), starts a new chat in the default mode, and shows the room offer at 3 tabs.
 * It draws nothing for a composer that is not the chat's own prompt: editing a queued message, or
 * an agent's launch panel.
 */
export function ChatRoomComposerTop({
  composer
}: {
  composer: Pick<NativeChatComposerProps, 'recallSource' | 'editSession' | 'launchPrompt'>
}): React.JSX.Element | null {
  const isChatPrompt = !composer.editSession && !composer.launchPrompt
  const { chatTab, probe } = useChatTabRef()
  const { chat, createdAt } = useChatOfTab(chatTab)
  const messageCount = composer.recallSource?.messages.length ?? 0
  const started = useChatRoomStart((s) => chat !== null && s.started[chat] === true)
  const markStarted = useChatRoomStart((s) => s.markStarted)
  const mode = useChatRunDefault()
  const hasRoomEntry = useChatRooms(
    (s) => chat !== null && (s.rooms[chat] !== undefined || s.decided[chat] === true)
  )
  useEffect(() => {
    if (chat && messageCount > 0) {
      markStarted(chat)
    }
  }, [chat, messageCount, markStarted])
  useEffect(() => {
    if (
      chat === null ||
      !shouldApplyRunDefault({
        mode,
        hasRoomEntry,
        started: started || messageCount > 0,
        fresh: isFreshChatTab(createdAt, performance.timeOrigin)
      })
    ) {
      return
    }
    // A chat's saved messages can arrive just after its prompt box; one that gets them is not new.
    const timer = setTimeout(() => setChatRoomMode(chat, true), DEFAULT_SETTLE_MS)
    return () => clearTimeout(timer)
  }, [chat, mode, hasRoomEntry, started, messageCount, createdAt])
  if (!isChatPrompt) {
    return null
  }
  if (!chatTab) {
    return <span ref={probe} hidden />
  }
  if (!chat) {
    return null
  }
  return (
    <ChatRoomOfferLine chat={chat} worktreeId={chatTab.worktreeId} messageCount={messageCount} />
  )
}

function useTabCountsPhrase(worktreeId: string, ids: readonly string[]): string {
  const intlLocale = useIntlLocale()
  const t = useTranslate()
  const kinds = useAppStore(
    useShallow((s) => {
      const tabs = s.unifiedTabsByWorktree[worktreeId] ?? []
      return ids.flatMap((id): TabContentType[] => {
        const tab = tabs.find((entry) => entry.id === id)
        return tab ? [tab.contentType] : []
      })
    })
  )
  const word = (section: RoomTabSection, count: number): string => {
    switch (section) {
      case 'pages':
        return t('fleet.chatRooms.offer.pages', '{{count}} pages', {
          count,
          defaultValue_one: 'a page'
        })
      case 'terminals':
        return t('fleet.chatRooms.offer.terminals', '{{count}} terminals', {
          count,
          defaultValue_one: 'a terminal'
        })
      case 'changes':
        return t('fleet.chatRooms.offer.changes', '{{count}} change views', {
          count,
          defaultValue_one: 'a change view'
        })
      case 'files':
        return t('fleet.chatRooms.offer.files', '{{count}} files', {
          count,
          defaultValue_one: 'a file'
        })
    }
  }
  return tabCountsPhrase(countTabsBySection(kinds), word, (parts) =>
    new Intl.ListFormat(intlLocale, { type: 'conjunction' }).format(parts)
  )
}

/** "This chat opened 2 pages and a terminal. Keep them together in a room?", asked once per chat. */
function ChatRoomOfferLine({
  chat,
  worktreeId,
  messageCount
}: {
  chat: ChatKey
  worktreeId: string
  messageCount: number
}): React.JSX.Element | null {
  const t = useTranslate()
  const isRoom = useIsChatRoom(chat)
  const openIds = useChatOpenTabIds(worktreeId, chat)
  const offer = useChatRoomStart((s) => s.offer)
  const moved = useChatRoomStart((s) => s.moved[chat])
  const markAsked = useChatRoomStart((s) => s.markAsked)
  const setMoved = useChatRoomStart((s) => s.setMoved)
  const phrase = useTabCountsPhrase(worktreeId, openIds)
  if (moved !== undefined && isRoom) {
    return (
      <ChatRoomMovedLine
        count={moved}
        messageCount={messageCount}
        onUndo={() => {
          setMoved(chat, null)
          undoChatRoom(chat)
        }}
        onDismiss={() => setMoved(chat, null)}
      />
    )
  }
  if (!shouldOfferRoom({ isRoom, openTabCount: openIds.length, offer, chat })) {
    return null
  }
  return (
    <div data-chat-room-offer="" className={LINE}>
      <LayoutPanelLeft aria-hidden className="size-3.5 shrink-0" />
      <span className="min-w-0">
        {t(
          'fleet.chatRooms.offer.question',
          'This chat opened {{tabs}}. Keep them together in a room?',
          { tabs: phrase }
        )}
      </span>
      <span className="ml-auto flex items-center gap-1">
        <Button
          type="button"
          variant="outline"
          size="xs"
          onClick={() => {
            markAsked(chat)
            setMoved(chat, openIds.length)
            makeChatRoomUndoable(worktreeId, chat, openIds)
          }}
        >
          {t('fleet.chatRooms.makeRoom', 'Make it a room')}
        </Button>
        <Button type="button" variant="ghost" size="xs" onClick={() => markAsked(chat)}>
          {t('fleet.chatRooms.offer.decline', 'Keep as chat')}
        </Button>
      </span>
    </div>
  )
}

/** "Moved 3 tabs into this room · Undo". Goes away with the next message or its ×. */
function ChatRoomMovedLine({
  count,
  messageCount,
  onUndo,
  onDismiss
}: {
  count: number
  messageCount: number
  onUndo: () => void
  onDismiss: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [shownAt] = useState(messageCount)
  useEffect(() => {
    if (messageCount !== shownAt) {
      onDismiss()
    }
  }, [messageCount, shownAt, onDismiss])
  return (
    <div data-chat-room-moved="" role="status" className={LINE}>
      <LayoutPanelLeft aria-hidden className="size-3.5 shrink-0" />
      <span>
        {t('fleet.chatRooms.offer.moved', 'Moved {{count}} tabs into this room', {
          count,
          defaultValue_one: 'Moved {{count}} tab into this room'
        })}
      </span>
      <span aria-hidden>·</span>
      <Button type="button" variant="link" size="inlineText" onClick={onUndo}>
        {t('fleet.chatRooms.offer.undo', 'Undo')}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        className="ml-auto"
        aria-label={t('fleet.chatRooms.offer.dismiss', 'Dismiss')}
        onClick={onDismiss}
      >
        <X aria-hidden className="size-3.5" />
      </Button>
    </div>
  )
}
