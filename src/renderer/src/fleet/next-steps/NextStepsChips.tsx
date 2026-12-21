import { useState } from 'react'
import { ArrowRight, Check, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { translate } from '@/i18n/i18n'
import { structuredAgentSessionDraftScopeKey } from '@/components/native-chat/drafts/native-chat-draft-scope'
import { returnMessageToComposer } from '@/components/native-chat/session/structured/delivery/structured-agent-session-message-hand-back'
import type { NativeChatMessage } from '../../../../shared/native-chat/native-chat-types'
import { combinedNextSteps } from '../../../../shared/fleet/next-steps/next-steps-prompt'
import {
  markNextStepsUsed,
  setNextStepsEntry,
  useNextStepsChat,
  type NextStepsChat
} from './next-steps-store'
import { useNextSteps } from './use-next-steps'

function toComposer(scope: string, key: string, text: string): void {
  returnMessageToComposer(scope, `next-step-${key}`, [{ type: 'text', text }])
}

/** Sends the button texts as one message; `edit` puts it in the message box instead. */
function sendActions(
  chat: NextStepsChat,
  scope: string,
  key: string,
  texts: readonly string[],
  edit: boolean
): void {
  markNextStepsUsed(key, texts)
  const message = combinedNextSteps(texts)
  if (edit) {
    toComposer(scope, key, message)
    return
  }
  const fallBack = (): void => {
    toComposer(scope, key, message)
    toast.message(
      translate(
        'fleet.nextSteps.inComposer',
        'The message is in the message box. Press Enter to send it.'
      )
    )
  }
  try {
    const sent = chat.send(message, [])
    if (sent instanceof Promise) {
      void sent.then((ok) => (ok ? undefined : fallBack()), fallBack)
    } else if (sent === false) {
      fallBack()
    }
  } catch {
    fallBack()
  }
}

/**
 * Forca fork: buttons for the next steps or options the agent's last reply ended with. A click sends
 * the button's text; Shift-click picks several, sent together as one message.
 */
export function NextStepsChips({
  sessionId,
  messages,
  working
}: {
  sessionId: string | null
  messages: readonly NativeChatMessage[]
  working: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  const scope = sessionId ? structuredAgentSessionDraftScopeKey(sessionId) : null
  const chat = useNextStepsChat(scope)
  const { key, actions } = useNextSteps({ sessionId, target: chat?.target, messages, working })
  // Picked texts belong to one reply's buttons; other buttons start with none picked.
  const [picks, setPicks] = useState<{ key: string; texts: readonly string[] } | null>(null)
  if (!chat || !scope || !key || actions.length === 0) {
    return null
  }
  const picked =
    picks?.key === key
      ? picks.texts.filter((text) => actions.some((action) => action.text === text))
      : []
  const toggle = (text: string): void =>
    setPicks({
      key,
      texts: picked.includes(text) ? picked.filter((item) => item !== text) : [...picked, text]
    })
  return (
    <div
      data-fleet-next-steps=""
      role="group"
      aria-label={t('fleet.nextSteps.label', 'Suggested next steps')}
      className="group/next-steps mt-2 flex flex-wrap items-center gap-1.5"
    >
      {actions.map((action) => {
        const isPicked = picked.includes(action.text)
        return (
          <Button
            key={action.text}
            size="xs"
            variant={isPicked ? 'secondary' : 'outline'}
            className="max-w-full rounded-full"
            aria-pressed={picked.length > 0 ? isPicked : undefined}
            title={t(
              'fleet.nextSteps.actionTitle',
              '{{text}}\nShift-click to pick more than one. Alt-click to edit it first.',
              { text: action.text }
            )}
            onClick={(event) => {
              if (event.shiftKey || picked.length > 0) {
                toggle(action.text)
                return
              }
              sendActions(chat, scope, key, [action.text], event.altKey)
            }}
          >
            {isPicked ? <Check aria-hidden /> : <ArrowRight aria-hidden />}
            <span className="truncate">{action.text}</span>
          </Button>
        )
      })}
      {picked.length > 0 ? (
        <Button
          size="xs"
          title={t('fleet.nextSteps.sendPickedTitle', 'Alt-click to edit it first.')}
          onClick={(event) => {
            setPicks(null)
            sendActions(chat, scope, key, picked, event.altKey)
          }}
        >
          {t('fleet.nextSteps.sendPicked', 'Send {{number}}', { number: picked.length })}
        </Button>
      ) : null}
      <Button
        size="icon-xs-round"
        variant="ghost"
        className="opacity-0 group-hover/next-steps:opacity-100 focus-visible:opacity-100"
        aria-label={t('fleet.nextSteps.dismiss', 'Hide suggestions')}
        onClick={() => {
          setPicks(null)
          setNextStepsEntry(key, { phase: 'done' })
        }}
      >
        <X />
      </Button>
    </div>
  )
}
