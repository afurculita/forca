import { ArrowRight, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { translate } from '@/i18n/i18n'
import { structuredAgentSessionDraftScopeKey } from '@/components/native-chat/drafts/native-chat-draft-scope'
import { returnMessageToComposer } from '@/components/native-chat/session/structured/delivery/structured-agent-session-message-hand-back'
import type { NativeChatMessage } from '../../../../shared/native-chat/native-chat-types'
import type { NextStepAction } from '../../../../shared/fleet/next-steps/next-steps-prompt'
import { setNextStepsEntry, useNextStepsChat, type NextStepsChat } from './next-steps-store'
import { useNextSteps } from './use-next-steps'

function toComposer(scope: string, messageId: string, text: string): void {
  returnMessageToComposer(scope, `next-step-${messageId}`, [{ type: 'text', text }])
}

function sendAction(
  chat: NextStepsChat,
  scope: string,
  messageId: string,
  action: NextStepAction,
  edit: boolean
): void {
  setNextStepsEntry(messageId, { phase: 'done' })
  if (edit) {
    toComposer(scope, messageId, action.message)
    return
  }
  const fallBack = (): void => {
    toComposer(scope, messageId, action.message)
    toast.message(
      translate(
        'fleet.nextSteps.inComposer',
        'The message is in the message box. Press Enter to send it.'
      )
    )
  }
  try {
    const sent = chat.send(action.message, [])
    if (sent instanceof Promise) {
      void sent.then((ok) => (ok ? undefined : fallBack()), fallBack)
    } else if (sent === false) {
      fallBack()
    }
  } catch {
    fallBack()
  }
}

/** Forca fork: buttons for the next steps or options the agent's last reply ended with. */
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
  const { messageId, entry } = useNextSteps({ sessionId, target: chat?.target, messages, working })
  if (!chat || !scope || !messageId || entry?.phase !== 'ready' || entry.actions.length === 0) {
    return null
  }
  return (
    <div
      data-fleet-next-steps=""
      role="group"
      aria-label={t('fleet.nextSteps.label', 'Suggested next steps')}
      className="group/next-steps mt-2 flex flex-wrap items-center gap-1.5"
    >
      {entry.actions.map((action) => (
        <Button
          key={action.label}
          size="xs"
          variant="outline"
          className="max-w-full rounded-full"
          title={t(
            'fleet.nextSteps.actionTitle',
            'Sends: {{message}}\nAlt-click to edit it first.',
            { message: action.message }
          )}
          onClick={(event) => sendAction(chat, scope, messageId, action, event.altKey)}
        >
          <ArrowRight aria-hidden />
          <span className="truncate">{action.label}</span>
        </Button>
      ))}
      <Button
        size="icon-xs-round"
        variant="ghost"
        className="opacity-0 group-hover/next-steps:opacity-100 focus-visible:opacity-100"
        aria-label={t('fleet.nextSteps.dismiss', 'Hide suggestions')}
        onClick={() => setNextStepsEntry(messageId, { phase: 'done' })}
      >
        <X />
      </Button>
    </div>
  )
}
