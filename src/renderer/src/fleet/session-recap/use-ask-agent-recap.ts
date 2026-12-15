// Forca fork: "Ask <agent> what it remembers" (the idea of upstream PR #65958). Orca's side chat,
// the one `/btw` opens, copies this chat and asks the question there, so this chat stays as it is.
// It costs one turn of the agent, and the button says so before you click.
import { useCallback, useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { tuiAgentDisplayName } from '../../../../shared/agent-launch/catalog/tui-agent-display-names'

/** The part of the chat's side chat this needs; absent where Orca cannot copy the chat. */
export type SessionRecapSideChat = {
  open: (question: string) => Promise<{ refused: string } | { started: boolean }>
  notReadyReason: string | null
  opening: boolean
}

export const ASK_AGENT_RECAP_QUESTION =
  'Without running any tools or changing any files, give me a short recap of this conversation: ' +
  'what we set out to do, what is done, what is still open, and anything I need to decide.'

export type AskAgentRecap = {
  label: string
  /** What clicking does and costs. */
  hint: string
  /** Why it cannot run now, or null. */
  blocked: string | null
  error: string | null
  run: () => void
}

export function useAskAgentRecap(
  agent: string,
  sideChat: SessionRecapSideChat | undefined
): AskAgentRecap | null {
  const t = useTranslate()
  const [error, setError] = useState<string | null>(null)
  const open = sideChat?.open
  const run = useCallback(() => {
    if (!open) {
      return
    }
    setError(null)
    void open(ASK_AGENT_RECAP_QUESTION).then(
      (result) => setError('refused' in result ? result.refused : null),
      (reason: unknown) => setError(reason instanceof Error ? reason.message : String(reason))
    )
  }, [open])
  if (!sideChat) {
    return null
  }
  const name = tuiAgentDisplayName(agent) ?? agent
  return {
    label: t('fleet.sessionRecap.askAgent', 'Ask {{agent}} what it remembers', { agent: name }),
    hint: t(
      'fleet.sessionRecap.askAgentHint',
      'Opens a side chat that copies this chat and asks {{agent}} for a recap. Uses one turn of {{agent}}. This chat stays as it is.',
      { agent: name }
    ),
    blocked: sideChat.opening
      ? t('fleet.sessionRecap.askAgentOpening', 'Opening the side chat…')
      : sideChat.notReadyReason,
    error,
    run
  }
}
