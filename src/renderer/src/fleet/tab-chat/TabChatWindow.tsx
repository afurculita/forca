import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FileText, GitCompare, Globe, RotateCcw, Sparkles, SquareTerminal, X } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { tabGroupBodyAnchorName } from '@/components/tab-group/retained-pane/tab-group-body-anchor'
import { CommentMarkdownAsync } from '@/components/comment-markdown/comment-markdown-lazy'
import type { TabChatKind } from '../../../../shared/fleet/tab-chat/tab-chat-prompt'
import { ROOM_FOCUS_RING } from '../chat-rooms/ChatRoomHeaderControls'
import { askAboutTab, refreshTabChatContext } from './tab-chat-ask-client'
import { tabChatTabIn } from './tab-chat-actions'
import {
  DEFAULT_TAB_CHAT_OFFSET,
  useTabChat,
  useTabChatThread,
  type TabChatOffset,
  type TabChatPane
} from './tab-chat-store'
import { contextChipLabel, selectionLineCount } from './tab-context-build'
import { tabChatKind } from './tab-context-read'

const KIND_ICON: Record<TabChatKind, typeof Globe> = {
  page: Globe,
  terminal: SquareTerminal,
  file: FileText,
  diff: GitCompare
}

const EDGE = 8

/**
 * The floating tab chat (fleet/plans/tab-chat.md, step 2): quick answers about the tab active in
 * a pane. Placed over the pane's body by its CSS anchor, from its bottom-right corner; drag the
 * header to move it.
 */
export function TabChatWindow({ pane }: { pane: TabChatPane }): React.JSX.Element | null {
  const t = useTranslate()
  const tab = useAppStoreFields(['groupsByWorktree', 'unifiedTabsByWorktree'], (state) =>
    tabChatTabIn(state, pane)
  )
  const kind = tabChatKind(tab)
  const thread = useTabChatThread(tab?.id ?? null)
  const offset = useTabChat((s) => s.offsets[pane.worktreeId] ?? DEFAULT_TAB_CHAT_OFFSET)
  const [draft, setDraft] = useState('')
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const anchor = tabGroupBodyAnchorName(pane.groupId)

  // Read the tab when it changes, so the chips show what a question sends.
  const tabId = tab?.id ?? null
  useEffect(() => {
    const current = tabId ? tabChatTabIn(useAppStore.getState(), pane) : null
    if (current) {
      void refreshTabChatContext(current)
    }
  }, [tabId, pane])

  useEffect(() => {
    inputRef.current?.focus()
  }, [tabId])

  useEffect(() => {
    const list = listRef.current
    if (list) {
      list.scrollTop = list.scrollHeight
    }
  }, [thread.turns.length, thread.busy])

  const style = useMemo<React.CSSProperties>(
    () => ({
      position: 'absolute',
      positionAnchor: anchor,
      right: `calc(anchor(${anchor} right) + ${offset.right}px)`,
      bottom: `calc(anchor(${anchor} bottom) + ${offset.bottom}px)`,
      maxHeight: `calc(anchor-size(${anchor} height) - ${2 * EDGE}px)`,
      maxWidth: `calc(anchor-size(${anchor} width) - ${2 * EDGE}px)`,
      zIndex: 40
    }),
    [anchor, offset.right, offset.bottom]
  )

  const startDrag = useDrag(pane.worktreeId, offset)

  const send = useCallback(() => {
    if (!tab || !draft.trim() || thread.busy) {
      return
    }
    void askAboutTab(tab, draft)
    setDraft('')
  }, [tab, draft, thread.busy])

  if (!tab || !kind) {
    return null
  }
  const KindIcon = KIND_ICON[kind]
  const { patchThread, clearThread, close } = useTabChat.getState()
  const context = thread.context
  const title = {
    page: t('fleet.tabChat.titlePage', 'Ask this page'),
    terminal: t('fleet.tabChat.titleTerminal', 'Ask this terminal'),
    file: t('fleet.tabChat.titleFile', 'Ask this file'),
    diff: t('fleet.tabChat.titleDiff', 'Ask these changes')
  }[kind]

  return (
    <div
      data-tab-chat-window={kind}
      role="dialog"
      aria-label={title}
      style={style}
      className="flex w-[360px] min-w-[260px] min-h-[180px] resize flex-col overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-2xl"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          close()
        }
      }}
    >
      <div
        className="flex shrink-0 cursor-grab items-center gap-1.5 border-b border-border px-2.5 py-1.5 text-xs active:cursor-grabbing"
        onPointerDown={startDrag}
      >
        <Sparkles aria-hidden className="size-3.5 text-primary" />
        <span className="flex-1 truncate font-medium">{title}</span>
        <span className="rounded-full bg-accent px-2 py-px text-[11px] text-muted-foreground">
          {t('fleet.tabChat.quick', 'Quick')}
        </span>
        {thread.turns.length > 0 ? (
          <button
            type="button"
            data-tab-chat-clear=""
            aria-label={t('fleet.tabChat.clear', 'Start over')}
            title={t('fleet.tabChat.clear', 'Start over')}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => clearThread(tab.id)}
            className={cn(
              'rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground',
              ROOM_FOCUS_RING
            )}
          >
            <RotateCcw aria-hidden className="size-3.5" />
          </button>
        ) : null}
        <button
          type="button"
          data-tab-chat-close=""
          aria-label={t('fleet.tabChat.close', 'Close (Esc)')}
          title={t('fleet.tabChat.close', 'Close (Esc)')}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={close}
          className={cn(
            'rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground',
            ROOM_FOCUS_RING
          )}
        >
          <X aria-hidden className="size-3.5" />
        </button>
      </div>

      <div
        ref={listRef}
        className="scrollbar-sleek flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2.5 py-2 text-[13px]"
      >
        {thread.turns.length === 0 && !thread.busy ? (
          <p className="text-xs text-muted-foreground">
            {t(
              'fleet.tabChat.empty',
              'Ask anything about this tab. Answers come from a fast model; nothing is clicked or run.'
            )}
          </p>
        ) : null}
        {thread.turns.map((turn, index) =>
          turn.role === 'user' ? (
            <div
              key={index}
              data-tab-chat-turn="user"
              className="max-w-[85%] self-end whitespace-pre-wrap rounded-lg rounded-br-sm bg-accent px-2.5 py-1.5"
            >
              {turn.text}
            </div>
          ) : (
            <div
              key={index}
              data-tab-chat-turn="assistant"
              className="max-w-[95%] select-text rounded-lg rounded-bl-sm bg-muted px-2.5 py-1.5"
            >
              <CommentMarkdownAsync content={turn.text} />
            </div>
          )
        )}
        {thread.busy ? (
          <div data-tab-chat-busy="" className="text-xs text-muted-foreground">
            {t('fleet.tabChat.thinking', 'Thinking…')}
          </div>
        ) : null}
        {thread.error ? (
          <div data-tab-chat-error="" className="text-xs text-destructive">
            {thread.error}
          </div>
        ) : null}
      </div>

      <div className="flex shrink-0 flex-wrap gap-1 px-2.5 pb-1.5">
        {thread.contextOff ? (
          <Chip
            off
            label={t('fleet.tabChat.contextOff', 'Tab content off')}
            action={t('fleet.tabChat.contextOn', 'Send the tab again')}
            onClick={() => patchThread(tab.id, { contextOff: false })}
          >
            <KindIcon aria-hidden className="size-3" />
          </Chip>
        ) : (
          <Chip
            label={context ? contextChipLabel(context) : tab.label}
            action={t('fleet.tabChat.contextRemove', 'Ask without this tab')}
            onClick={() => patchThread(tab.id, { contextOff: true })}
          >
            <KindIcon aria-hidden className="size-3" />
          </Chip>
        )}
        {!thread.contextOff && !thread.selectionOff && context?.selection ? (
          <Chip
            label={t('fleet.tabChat.selection', 'Selection · {{count}} lines', {
              count: selectionLineCount(context.selection)
            })}
            action={t('fleet.tabChat.selectionRemove', 'Ask without the selection')}
            onClick={() => patchThread(tab.id, { selectionOff: true })}
          />
        ) : null}
      </div>

      <div className="shrink-0 px-2.5 pb-2.5">
        <textarea
          ref={inputRef}
          data-tab-chat-input=""
          rows={2}
          value={draft}
          placeholder={
            thread.turns.length > 0
              ? t('fleet.tabChat.followUp', 'Ask a follow-up…')
              : t('fleet.tabChat.placeholder', 'Ask about this tab…')
          }
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              send()
            }
          }}
          className="w-full resize-none rounded-md border border-input bg-background px-2 py-1.5 text-[13px] outline-none placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring"
        />
        <div className="mt-1 text-[11px] text-muted-foreground">
          {t('fleet.tabChat.keys', '⏎ ask · ⇧⏎ new line · esc close')}
        </div>
      </div>
    </div>
  )
}

function Chip({
  label,
  action,
  off = false,
  onClick,
  children
}: {
  label: string
  action: string
  off?: boolean
  onClick: () => void
  children?: React.ReactNode
}): React.JSX.Element {
  return (
    <button
      type="button"
      data-tab-chat-chip={off ? 'off' : 'on'}
      title={action}
      aria-label={`${label}. ${action}`}
      onClick={onClick}
      className={cn(
        'flex max-w-full items-center gap-1 rounded-full border border-border px-2 py-px text-[11px] text-muted-foreground hover:bg-accent hover:text-foreground',
        off && 'border-dashed line-through',
        ROOM_FOCUS_RING
      )}
    >
      {children}
      <span className="truncate">{label}</span>
      {off ? null : <X aria-hidden className="size-3 opacity-60" />}
    </button>
  )
}

/** Drag by the header: moves the window's distance from the pane's bottom-right corner. */
function useDrag(
  worktreeId: string,
  offset: TabChatOffset
): (event: React.PointerEvent<HTMLElement>) => void {
  return useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (event.button !== 0) {
        return
      }
      const header = event.currentTarget
      const box = header.parentElement?.getBoundingClientRect()
      const start = { x: event.clientX, y: event.clientY, ...offset }
      header.setPointerCapture(event.pointerId)
      const move = (next: PointerEvent): void => {
        const right = start.right - (next.clientX - start.x)
        const bottom = start.bottom - (next.clientY - start.y)
        // Keep the window on screen: its left and top edges stop at the app window's edges.
        const maxRight = box ? start.right + box.left - EDGE : right
        const maxBottom = box ? start.bottom + box.top - EDGE : bottom
        useTabChat.getState().setOffset(worktreeId, {
          right: Math.round(Math.min(Math.max(EDGE, right), maxRight)),
          bottom: Math.round(Math.min(Math.max(EDGE, bottom), maxBottom))
        })
      }
      const end = (): void => {
        header.removeEventListener('pointermove', move)
        header.removeEventListener('pointerup', end)
        header.removeEventListener('pointercancel', end)
      }
      header.addEventListener('pointermove', move)
      header.addEventListener('pointerup', end)
      header.addEventListener('pointercancel', end)
    },
    [worktreeId, offset]
  )
}
