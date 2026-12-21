// Continue on an error row whose turn ended because the agent could not reach its API.
import { useTranslate } from '@/i18n/use-translate'
import { NativeChatInterruptedContinueButton } from '../../usage/NativeChatInterruptedContinue'
import type { NativeChatOrcaStopView } from './native-chat-orca-stop-context'

/** The Continue for this row, when it is the latest turn's lost-connection error. */
export function nativeChatNetworkContinueOf(
  view: NativeChatOrcaStopView,
  messageId: string | undefined
): ((hadFocus?: boolean) => void) | null {
  return messageId !== undefined && messageId === view.networkFailureRowId
    ? (view.continueNetworkFailure ?? null)
    : null
}

export function NativeChatNetworkContinueButton({
  onContinue
}: {
  onContinue: (hadFocus?: boolean) => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <NativeChatInterruptedContinueButton
      onContinue={onContinue}
      explanation={t(
        'components.native-chat.interruptedContinue.networkExplanation',
        'Asks the agent to continue where it left off.'
      )}
    />
  )
}

export function NativeChatNetworkAutoNote(): React.JSX.Element {
  const t = useTranslate()
  return (
    <p className="text-xs text-muted-foreground">
      {t(
        'components.native-chat.interruptedContinue.networkAutoWaiting',
        'This chat continues by itself when the internet is back.'
      )}
    </p>
  )
}
