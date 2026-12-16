import { useEffect, useRef, useState } from 'react'
import { ArrowUp, ChevronDown, Slash, Sparkle } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { NativeChatDictationButton } from '@/components/native-chat/composer/controls/NativeChatDictationButton'
import { useBotItemOtherDictation } from '@/components/bots/items/use-bot-item-other-dictation'
import type { TabChatKind } from '../../../../shared/fleet/tab-chat/tab-chat-prompt'
import { quickActionsFor } from './hud-quick-actions'
import { QUICK_MODELS, useTabChat, type QuickModel } from './tab-chat-store'

const MODEL_LABEL: Record<QuickModel, string> = { haiku: 'Haiku', sonnet: 'Sonnet', opus: 'Opus' }

/**
 * The floating chat's composer, shaped like the chat page's: the field, "/" quick actions, the
 * model for quick answers, dictation, and send. Enter sends, Shift+Enter adds a line, and "/" in
 * an empty field opens the actions.
 */
export function HudComposer({
  tabId,
  kind,
  hasSelection,
  hasTurns,
  busy,
  attachments,
  onSend
}: {
  tabId: string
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
  const model = useTabChat((s) => s.model)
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
                {t(action.label[0], action.label[1])}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <span className="flex-1" />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              data-hud-part="pill"
              data-tab-chat-model={model}
              aria-label={t('fleet.tabChat.model', 'Model for quick answers')}
            >
              <Sparkle aria-hidden className="size-3" />
              {MODEL_LABEL[model]}
              <ChevronDown aria-hidden className="size-3 opacity-60" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="end" className="min-w-[200px]">
            <DropdownMenuLabel>
              {t('fleet.tabChat.model', 'Model for quick answers')}
            </DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={model}
              onValueChange={(value) => {
                const next = QUICK_MODELS.find((name) => name === value)
                if (next) {
                  useTabChat.getState().setModel(next)
                }
              }}
            >
              <DropdownMenuRadioItem value="haiku">
                {t('fleet.tabChat.modelHaiku', 'Haiku · fastest')}
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="sonnet">
                {t('fleet.tabChat.modelSonnet', 'Sonnet · smarter')}
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="opus">
                {t('fleet.tabChat.modelOpus', 'Opus · deepest')}
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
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
