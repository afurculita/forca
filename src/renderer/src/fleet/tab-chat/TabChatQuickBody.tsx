import { Fragment, useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { askAboutTab, refreshTabChatContext } from './tab-chat-ask-client'
import { KIND_ICON } from './tab-chat-frame'
import { HudComposer } from './HudComposer'
import {
  lastTabAttachmentAt,
  tabAttachmentPending,
  type TabChatAttachment
} from './tab-chat-attachments'
import { useTabChat, useTabChatThread } from './tab-chat-store'
import { contextChipLabel, selectionLineCount } from './tab-context-build'
import { tabChatKind } from './tab-context-read'
import { VideoAwareAnswer } from '../video/VideoAwareAnswer'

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
  const listRef = useRef<HTMLDivElement>(null)

  // Read the tab when it changes, so the chips show what a question sends.
  useEffect(() => {
    void refreshTabChatContext(tab)
  }, [tab])
  useEffect(() => {
    const list = listRef.current
    if (list) {
      list.scrollTop = list.scrollHeight
    }
  }, [thread.turns.length, thread.busy])

  const patchThread = useTabChat((s) => s.patchThread)

  if (!kind) {
    return null
  }
  const KindIcon = KIND_ICON[kind]
  const context = thread.context
  // The tab rides on the first question: before it, its chip sits in the box; after, on the
  // message, where × still stops sending it. A new page or folder gets a new chip in the box.
  const pending = tabAttachmentPending(thread)
  const liveTabAt = pending ? -1 : lastTabAttachmentAt(thread.turns)
  const tabChip = thread.contextOff ? (
    <Chip
      key="tab"
      off
      label={context ? contextChipLabel(context) : tab.label}
      action={`${t('fleet.tabChat.contextOff', 'Tab content off')}. ${t('fleet.tabChat.contextOn', 'Send the tab again')}`}
      onClick={() => patchThread(tab.id, { contextOff: false })}
    >
      <KindIcon aria-hidden className="size-3" />
    </Chip>
  ) : (
    <Chip
      key="tab"
      label={context ? contextChipLabel(context) : tab.label}
      action={t('fleet.tabChat.contextRemove', 'Ask without this tab')}
      onClick={() => patchThread(tab.id, { contextOff: true })}
    >
      <KindIcon aria-hidden className="size-3" />
    </Chip>
  )
  const selectionChip =
    !thread.contextOff && !thread.selectionOff && context?.selection ? (
      <Chip
        key="selection"
        label={t('fleet.tabChat.selection', 'Selection · {{count}} lines', {
          count: selectionLineCount(context.selection)
        })}
        action={t('fleet.tabChat.selectionRemove', 'Ask without the selection')}
        onClick={() => patchThread(tab.id, { selectionOff: true })}
      />
    ) : null
  const boxChips =
    pending || selectionChip ? (
      <>
        {pending ? tabChip : null}
        {selectionChip}
      </>
    ) : null

  return (
    <>
      <div
        ref={listRef}
        className="scrollbar-sleek flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-2 text-[13px] leading-relaxed"
      >
        {thread.turns.length === 0 && !thread.busy ? (
          <p className="text-xs opacity-70">
            {t(
              'fleet.tabChat.empty',
              'Ask anything about this tab. Answers come from a fast model; nothing is clicked or run.'
            )}
          </p>
        ) : null}
        {thread.turns.map((turn, index) =>
          turn.role === 'user' ? (
            <Fragment key={index}>
              {turn.attached?.length ? (
                <div data-hud-part="attachments sent" data-tab-chat-attachments={index}>
                  {turn.attached.map((item) =>
                    item.kind === 'tab' && index === liveTabAt ? (
                      tabChip
                    ) : (
                      <SentChip key={item.kind} item={item}>
                        {item.kind === 'tab' ? <KindIcon aria-hidden className="size-3" /> : null}
                      </SentChip>
                    )
                  )}
                </div>
              ) : null}
              <div data-tab-chat-turn="user" data-hud-part="user">
                {turn.text}
              </div>
            </Fragment>
          ) : (
            <div key={index} data-tab-chat-turn="assistant" className="max-w-full select-text">
              {/* Forca: [m:ss] times in an answer about a video jump the video. */}
              <VideoAwareAnswer tab={tab} text={turn.text} />
            </div>
          )
        )}
        {thread.busy ? (
          <div data-tab-chat-busy="" className="text-xs opacity-70">
            {t('fleet.tabChat.thinking', 'Thinking…')}
          </div>
        ) : null}
        {thread.error ? (
          <div data-tab-chat-error="" className="text-xs text-destructive">
            {thread.error}
          </div>
        ) : null}
      </div>

      {footer}
      <HudComposer
        tabId={tab.id}
        worktreeId={tab.worktreeId}
        kind={kind}
        hasSelection={!thread.contextOff && !thread.selectionOff && Boolean(context?.selection)}
        hasTurns={thread.turns.length > 0}
        busy={thread.busy}
        attachments={boxChips}
        onSend={(text) => void askAboutTab(tab, text)}
      />
      <div data-hud-part="foot">
        <span className="flex-1">
          {t('fleet.tabChat.footModel', 'Answers only; nothing is clicked or run')}
        </span>
        <span>{t('fleet.tabChat.keysHud', '↵ ask · ⇧↵ new line · ⌥Space hide')}</span>
      </div>
    </>
  )
}

/** An attachment a message was sent with; only the live tab chip can be switched off. */
function SentChip({
  item,
  children
}: {
  item: TabChatAttachment
  children?: React.ReactNode
}): React.JSX.Element {
  return (
    <span data-hud-part="chip" data-tab-chat-attachment={item.kind}>
      {children}
      <span className="truncate">{item.label}</span>
    </span>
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
      data-hud-part="chip"
      title={action}
      aria-label={`${label}. ${action}`}
      onClick={onClick}
    >
      {children}
      <span className="truncate">{label}</span>
      {off ? null : <X aria-hidden className="size-3 opacity-60" />}
    </button>
  )
}
