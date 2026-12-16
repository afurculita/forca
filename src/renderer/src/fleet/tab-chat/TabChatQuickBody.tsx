import { useCallback, useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { CommentMarkdownAsync } from '@/components/comment-markdown/comment-markdown-lazy'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { ROOM_FOCUS_RING } from '../chat-rooms/ChatRoomHeaderControls'
import { askAboutTab, refreshTabChatContext } from './tab-chat-ask-client'
import { KIND_ICON } from './tab-chat-frame'
import { useTabChat, useTabChatThread } from './tab-chat-store'
import { contextChipLabel, selectionLineCount } from './tab-context-build'
import { tabChatKind } from './tab-context-read'

/** Quick answers about one tab: the thread, the chips that say what is sent, and the input. */
export function TabChatQuickBody({
  tab,
  footer
}: {
  tab: Tab
  footer?: React.ReactNode
}): React.JSX.Element | null {
  const t = useTranslate()
  const kind = tabChatKind(tab)
  const thread = useTabChatThread(tab.id)
  const [draft, setDraft] = useState('')
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  // Read the tab when it changes, so the chips show what a question sends.
  useEffect(() => {
    void refreshTabChatContext(tab)
  }, [tab])
  const tabId = tab.id
  useEffect(() => {
    if (tabId) {
      inputRef.current?.focus()
    }
  }, [tabId])

  useEffect(() => {
    const list = listRef.current
    if (list) {
      list.scrollTop = list.scrollHeight
    }
  }, [thread.turns.length, thread.busy])

  const send = useCallback(() => {
    if (!draft.trim() || thread.busy) {
      return
    }
    void askAboutTab(tab, draft)
    setDraft('')
  }, [tab, draft, thread.busy])

  if (!kind) {
    return null
  }
  const KindIcon = KIND_ICON[kind]
  const { patchThread } = useTabChat.getState()
  const context = thread.context

  return (
    <>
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

      {footer}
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
    </>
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
