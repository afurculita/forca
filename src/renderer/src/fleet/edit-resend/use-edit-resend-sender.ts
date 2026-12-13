// Forca fork: sends an edited message once its rewind has landed (see `edit-resend-store.ts`).
import { useEffect, useLayoutEffect, useRef } from 'react'
import { toast } from 'sonner'
import type { AgentJournalMessageItem } from '../../../../shared/agent-session/journal/agent-session-journal-types'
import { claimReadyEditResend, returnEditToComposer, useEditResendEntry } from './edit-resend-store'

type EditResendSend = (
  text: string,
  attachments: readonly never[],
  request?: { skills?: NonNullable<AgentJournalMessageItem['skills']> }
) => boolean | 'queued' | Promise<boolean>

/**
 * Watches this chat's edit. A rewind refuses sends until the host shows the new conversation
 * (`pending`), so the edited text waits for that, then goes out like a typed message. A refused
 * send puts the text in the composer, so it is never lost.
 */
export function useEditResendSender(
  scope: string | undefined,
  chat: { rewind: { pending: boolean }; send: EditResendSend }
): void {
  const entry = useEditResendEntry(scope)
  const sendRef = useRef(chat.send)
  useLayoutEffect(() => {
    sendRef.current = chat.send
  }, [chat.send])
  const rewindPending = chat.rewind.pending
  useEffect(() => {
    if (!scope || entry?.phase !== 'ready' || rewindPending) {
      return
    }
    const claimed = claimReadyEditResend(scope, entry.itemId)
    if (!claimed) {
      return
    }
    const fallBack = (): void => {
      returnEditToComposer(scope, claimed.itemId, claimed.text, claimed.skills)
      toast.message('The edited message is in the message box. Press Enter to send it.')
    }
    try {
      const sent = sendRef.current(
        claimed.text,
        [],
        claimed.skills?.length ? { skills: claimed.skills } : undefined
      )
      if (sent instanceof Promise) {
        void sent.then((ok) => (ok ? undefined : fallBack()), fallBack)
      } else if (sent === false) {
        fallBack()
      }
    } catch {
      fallBack()
    }
  }, [scope, entry, rewindPending])
}
