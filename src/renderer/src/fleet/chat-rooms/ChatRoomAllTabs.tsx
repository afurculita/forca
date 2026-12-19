import { useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { closeChipTab } from './chat-chips-actions'
import { liveTabTitle } from './chat-chips-model'
import { selectChatRoomTab } from './chat-room-actions'
import {
  ROOM_TAB_SECTIONS,
  matchesTabSearch,
  roomTabSection,
  type ChatRoomView,
  type RoomTabSection
} from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { useTabRunning } from './chat-room-status'
import { KIND_ICONS } from './tab-kind-icons'
import { ChatRoomNewButtons } from './ChatRoomNewButtons'
import { ROOM_FOCUS_RING } from './ChatRoomHeaderControls'
import { useRoomSectionLabels } from './use-room-section-labels'

type Card = { tab: Tab; title: string; detail: string; section: RoomTabSection }

/** Every tab of the room as a card, grouped by kind, with a search box. Esc closes it. */
export function ChatRoomAllTabs({
  view,
  tabIds,
  activeTabId
}: {
  view: ChatRoomView
  tabIds: readonly string[]
  activeTabId: string | null
}): React.JSX.Element {
  const t = useTranslate()
  const labels = useRoomSectionLabels()
  const [query, setQuery] = useState('')
  const tabs = useAppStoreKey('unifiedTabsByWorktree', (byWorktree) => byWorktree[view.worktreeId])
  const pages = useAppStoreKey('browserTabsByWorktree', (byWorktree) => byWorktree[view.worktreeId])
  const close = (): void => useChatRooms.getState().setAllTabsFor(null)
  const rootRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // Capture phase, so upstream's own Esc handlers do not see it; only Esc pressed in this view.
    const onKey = (event: KeyboardEvent): void => {
      const root = rootRef.current
      if (event.key === 'Escape' && event.target instanceof Node && root?.contains(event.target)) {
        event.preventDefault()
        event.stopPropagation()
        useChatRooms.getState().setAllTabsFor(null)
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])
  const cards = useMemo(() => {
    const result: Card[] = []
    for (const id of tabIds) {
      const tab = tabs?.find((entry) => entry.id === id)
      const section = tab ? roomTabSection(tab.contentType) : null
      if (!tab || !section) {
        continue
      }
      const page = pages?.find((entry) => entry.id === tab.entityId)
      const detail = tab.contentType === 'browser' ? (page?.url ?? '') : tab.entityId
      result.push({ tab, title: liveTabTitle(tab, pages), detail, section })
    }
    return result
  }, [pages, tabIds, tabs])
  const shown = cards.filter(
    (card) => matchesTabSearch(card.title, query) || matchesTabSearch(card.detail, query)
  )
  const pick = (card: Card): void => selectChatRoomTab(view.worktreeId, view.chatTabId, card.tab.id)
  // The cards in the order they are drawn: by section, then strip order.
  const top = ROOM_TAB_SECTIONS.flatMap((section) =>
    shown.filter((card) => card.section === section)
  )[0]
  return (
    <div
      ref={rootRef}
      onKeyDown={(event) => {
        if (rootRef.current && moveCardFocus(rootRef.current, event.key, event.target)) {
          event.preventDefault()
        }
      }}
      data-chat-room-all-tabs=""
      role="dialog"
      aria-label={t('fleet.chatRooms.allTabs.title', 'All tabs in this room')}
      className="scrollbar-sleek flex flex-1 flex-col gap-1 overflow-y-auto px-3.5 py-3"
    >
      <div className="flex items-center gap-2">
        <input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && top && !event.nativeEvent.isComposing) {
              event.preventDefault()
              pick(top)
            }
          }}
          placeholder={t('fleet.chatRooms.allTabs.search', 'Find a tab in this room…')}
          aria-label={t('fleet.chatRooms.allTabs.search', 'Find a tab in this room…')}
          className={cn(
            'h-7 flex-1 rounded-md bg-muted px-2.5 text-xs text-foreground placeholder:text-muted-foreground',
            ROOM_FOCUS_RING
          )}
        />
        <button
          type="button"
          aria-label={t('fleet.chatRooms.allTabs.close', 'Close (Esc)')}
          title={t('fleet.chatRooms.allTabs.close', 'Close (Esc)')}
          onClick={close}
          className={cn(
            'grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground',
            ROOM_FOCUS_RING
          )}
        >
          <X aria-hidden className="size-3.5" />
        </button>
      </div>
      {ROOM_TAB_SECTIONS.map((section) => {
        const group = shown.filter((card) => card.section === section)
        return group.length === 0 ? null : (
          <section key={section} aria-label={labels[section]}>
            <h3 className="mx-0.5 mt-3 mb-1.5 text-3xs font-semibold tracking-wider text-muted-foreground uppercase">
              {labels[section]} · {group.length}
            </h3>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2">
              {group.map((card) => (
                <AllTabsCard
                  key={card.tab.id}
                  card={card}
                  active={card.tab.id === activeTabId}
                  onPick={() => pick(card)}
                />
              ))}
            </div>
          </section>
        )
      })}
      {shown.length === 0 ? (
        <p className="mt-4 text-xs text-muted-foreground">
          {t('fleet.chatRooms.allTabs.noMatch', 'No tab matches.')}
        </p>
      ) : null}
      <div className="mt-3">
        <ChatRoomNewButtons worktreeId={view.worktreeId} />
      </div>
    </div>
  )
}

function AllTabsCard({
  card,
  active,
  onPick
}: {
  card: Card
  active: boolean
  onPick: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const running = useTabRunning(card.tab)
  const Icon = KIND_ICONS[card.tab.contentType]
  return (
    <div
      data-chat-room-card={card.tab.id}
      className={cn(
        'group/card relative overflow-hidden rounded-lg border bg-card',
        active ? 'border-ring ring-1 ring-ring' : 'border-border hover:border-ring/50'
      )}
    >
      <button
        type="button"
        data-chat-room-card-button=""
        onClick={onPick}
        className={cn('flex w-full flex-col text-left', ROOM_FOCUS_RING)}
      >
        <div className="h-16 w-full overflow-hidden bg-muted/50 px-2 py-1.5 font-mono text-3xs text-muted-foreground">
          <div className="line-clamp-3 break-all">{card.detail}</div>
        </div>
        <div className="flex items-center gap-1.5 px-2 py-1.5 pr-7 text-xs text-foreground">
          <Icon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 truncate">{card.title}</span>
          {running ? (
            <span
              aria-label={t('fleet.chatRooms.running', 'Still running')}
              className="size-1.5 shrink-0 rounded-full bg-primary"
            />
          ) : null}
        </div>
      </button>
      <button
        type="button"
        aria-label={t('fleet.chatRooms.closeTab', 'Close {{title}}', { title: card.title })}
        onClick={() => closeChipTab(card.tab.worktreeId, card.tab.id)}
        className={cn(
          'absolute right-1.5 bottom-1.5 grid size-5 place-items-center rounded text-muted-foreground opacity-0 group-hover/card:opacity-100 hover:bg-accent hover:text-foreground focus-visible:opacity-100',
          ROOM_FOCUS_RING
        )}
      >
        <X aria-hidden className="size-3" />
      </button>
    </div>
  )
}

const CARD_BUTTON = '[data-chat-room-card-button]'

/**
 * Arrow keys between cards: left and right step through them in order, up and down go to the
 * nearest card above or below. Down from the search box goes to the first card.
 */
function moveCardFocus(root: HTMLElement, key: string, target: EventTarget): boolean {
  const cards = [...root.querySelectorAll<HTMLElement>(CARD_BUTTON)]
  if (!(target instanceof HTMLElement) || cards.length === 0) {
    return false
  }
  if (target instanceof HTMLInputElement) {
    if (key !== 'ArrowDown') {
      return false
    }
    cards[0]?.focus()
    return true
  }
  const index = cards.indexOf(target)
  if (index === -1) {
    return false
  }
  let next: HTMLElement | undefined
  if (key === 'ArrowRight' || key === 'ArrowLeft') {
    next = cards[index + (key === 'ArrowRight' ? 1 : -1)]
  } else if (key === 'ArrowDown' || key === 'ArrowUp') {
    const from = target.getBoundingClientRect()
    const down = key === 'ArrowDown'
    let best = Number.POSITIVE_INFINITY
    for (const card of cards) {
      const box = card.getBoundingClientRect()
      const dy = down ? box.top - from.bottom : from.top - box.bottom
      if (card === target || dy < -1) {
        continue
      }
      const score = dy * 1000 + Math.abs(box.left - from.left)
      if (score < best) {
        best = score
        next = card
      }
    }
  } else {
    return false
  }
  next?.focus()
  return next !== undefined
}
