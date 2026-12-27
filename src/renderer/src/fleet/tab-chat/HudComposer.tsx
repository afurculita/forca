import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Slash } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { NativeChatDictationButton } from '@/components/native-chat/composer/controls/NativeChatDictationButton'
import { useBotItemOtherDictation } from '@/components/bots/items/questions/use-bot-item-other-dictation'
import { useTabChatSeed } from './tab-chat-seed'
import type { TabChatKind } from '../../../../shared/fleet/tab-chat/tab-chat-prompt'
import { quickActionsFor } from './hud-quick-actions'
import { TabChatModelPicker } from './TabChatModelPicker'

/**
 * The floating chat's composer, shaped like the chat page's: the field, "/" quick actions, the
 * chat page's agent and model picker, dictation, and send. Enter sends, Shift+Enter adds a line, and "/" in
 * an empty field opens the actions.
 */
export function HudComposer({
  tabId,
  worktreeId,
  kind,
  hasSelection,
  hasTurns,
  busy,
  attachments,
  onSend
}: {
  tabId: string
  /** The tab's workspace: the picker lists the agents its host has. */
  worktreeId: string
  kind: TabChatKind
  hasSelection: boolean
  hasTurns: boolean
  busy: boolean
  /** Chips for what the next question carries, shown inside the box like attachments. */
  attachments?: React.ReactNode
  onSend: (text: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [draft, setDraft] = useState('')
  const [actionsOpen, setActionsOpen] = useState(false)
  const rowRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const { dictation, showButton, recordSelection } = useBotItemOtherDictation({
    rowRef,
    fieldRef: inputRef,
    value: draft,
    onChange: setDraft,
    active: true
  })

  useEffect(() => {
    if (tabId) {
      inputRef.current?.focus()
    }
  }, [tabId])

  // Text another tool put in for this tab (the video transcript's "Ask"): taken once.
  const seed = useTabChatSeed((s) => (s.seed?.tabId === tabId ? s.seed.text : null))
  useEffect(() => {
    if (seed !== null) {
      setDraft(seed)
      useTabChatSeed.getState().clear()
      inputRef.current?.focus()
    }
  }, [seed])

  const send = (text: string): void => {
    if (!text.trim() || busy) {
      return
    }
    onSend(text)
    setDraft('')
  }
  const actions = quickActionsFor(kind, hasSelection)

  return (
    <div ref={rowRef} data-hud-part="composer">
      {attachments ? <div data-hud-part="attachments">{attachments}</div> : null}
      <textarea
        ref={inputRef}
        data-tab-chat-input=""
        rows={2}
        value={draft}
        placeholder={
          hasTurns
            ? t('fleet.tabChat.followUp', 'Ask a follow-up…')
            : t(
                'fleet.tabChat.placeholderTools',
                'Ask anything about this tab, / for quick actions'
              )
        }
        onChange={(event) => setDraft(event.target.value)}
        onSelect={(event) => recordSelection(event.currentTarget)}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) {
            return
          }
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault()
            send(draft)
          } else if (event.key === '/' && draft === '' && actions.length > 0) {
            event.preventDefault()
            setActionsOpen(true)
          }
        }}
      />
      <div className="flex items-center gap-1.5">
        <DropdownMenu open={actionsOpen} onOpenChange={setActionsOpen}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              data-hud-part="tool"
              data-tab-chat-actions=""
              aria-label={t('fleet.tabChat.actions.open', 'Quick actions (/)')}
              title={t('fleet.tabChat.actions.open', 'Quick actions (/)')}
            >
              <Slash aria-hidden className="size-3.5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="min-w-[220px]">
            <DropdownMenuLabel>
              {t('fleet.tabChat.actions.title', 'Quick actions')}
            </DropdownMenuLabel>
            {actions.map((action) => (
              <DropdownMenuItem
                key={action.id}
                data-tab-chat-action={action.id}
                onSelect={() => send(action.prompt)}
              >
                {t(action.labelKey, action.labelDefault)}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <span className="flex-1" />
        <TabChatModelPicker worktreeId={worktreeId} variant="hud" />
        {showButton ? (
          <NativeChatDictationButton
            compact
            disabled={dictation.dictationDisabled}
            isDictating={dictation.isDictating}
            isHoldMode={dictation.isDictationHoldMode}
            onToggle={dictation.toggleDictation}
            onHoldStart={dictation.startHoldDictation}
            onHoldEnd={dictation.stopHoldDictation}
          />
        ) : null}
        <button
          type="button"
          data-hud-part="send"
          data-tab-chat-send=""
          aria-label={t('fleet.tabChat.send', 'Ask')}
          disabled={busy || !draft.trim()}
          onClick={() => send(draft)}
        >
          <ArrowUp aria-hidden className="size-4" />
        </button>
      </div>
    </div>
  )
}
