// Forca fork: the Edit button on a sent message, and the text box that replaces its bubble.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type React from 'react'
import { Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { NativeChatRewindSurface } from '@/components/native-chat/messages/actions/use-native-chat-rewind-host'
import { nativeChatReplyQuoteOf } from '@/components/native-chat/composer/reply/native-chat-reply-quote'
import { setEditingMessage, useEditingMessage } from './edit-resend-store'

/** Offered where rewind is, on the person's own text: not a reply (its quote is hidden), not a send in flight. */
export function editResendOffered(
  rewind: NativeChatRewindSurface | undefined,
  markdown: string,
  sending: boolean
): rewind is NativeChatRewindSurface & {
  resendEdited: NonNullable<NativeChatRewindSurface['resendEdited']>
} {
  return (
    Boolean(rewind?.resendEdited) &&
    markdown.trim() !== '' &&
    !sending &&
    nativeChatReplyQuoteOf(markdown) === null
  )
}

export function ForcaEditResendAction({
  messageId,
  rewind
}: {
  messageId: string
  rewind: NativeChatRewindSurface
}): React.JSX.Element {
  const label = 'Edit and send again'
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="flex size-6 shrink-0 items-center justify-center rounded-md text-chat-foreground-faint transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-disabled:opacity-50"
          aria-label={label}
          aria-description={rewind.disabledReason ?? undefined}
          aria-disabled={Boolean(rewind.disabledReason)}
          onClick={() => {
            if (!rewind.disabledReason) {
              setEditingMessage(messageId, true)
            }
          }}
        >
          <Pencil className="size-3.5" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={4}>
        {rewind.disabledReason ?? label}
      </TooltipContent>
    </Tooltip>
  )
}

/** Whether the row hides its bubble: true only while the text box shows in its place. */
export { useEditingMessage }

/** The text box under a hidden bubble while this message is being edited. */
export function ForcaEditResendEditorFor({
  messageId,
  markdown,
  rewind,
  sending
}: {
  messageId: string
  markdown: string
  rewind: NativeChatRewindSurface | undefined
  sending: boolean
}): React.JSX.Element | null {
  const editing = useEditingMessage(messageId)
  const offered = editResendOffered(rewind, markdown, sending)
  // A chat that stops offering it (closed, host gone) shows the bubble again.
  useEffect(() => {
    if (editing && !offered) {
      setEditingMessage(messageId, false)
    }
  }, [editing, offered, messageId])
  if (!editing || !editResendOffered(rewind, markdown, sending)) {
    return null
  }
  return (
    <ForcaEditResendEditor
      messageId={messageId}
      initialText={markdown}
      disabledReason={rewind.disabledReason}
      resend={rewind.resendEdited}
    />
  )
}

function ForcaEditResendEditor({
  messageId,
  initialText,
  disabledReason,
  resend
}: {
  messageId: string
  initialText: string
  disabledReason: string | null
  resend: (itemId: string, text: string) => Promise<boolean>
}): React.JSX.Element {
  const [text, setText] = useState(initialText)
  const [sending, setSending] = useState(false)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const input = inputRef.current
    if (!input) {
      return
    }
    input.focus()
    input.setSelectionRange(input.value.length, input.value.length)
  }, [])
  useLayoutEffect(() => {
    const input = inputRef.current
    if (input) {
      input.style.height = 'auto'
      input.style.height = `${Math.min(input.scrollHeight, 320)}px`
    }
  }, [text])
  const cancel = (): void => setEditingMessage(messageId, false)
  const canSend = text.trim() !== '' && !sending && !disabledReason
  const send = async (): Promise<void> => {
    if (!canSend) {
      return
    }
    setSending(true)
    // True: the rewind took the message and this row goes away. False: it failed and said why.
    const taken = await resend(messageId, text)
    if (!taken) {
      setSending(false)
    }
  }
  return (
    <div className="flex w-full max-w-[80%] flex-col gap-2 rounded-xl border border-ring/60 bg-chat-user-surface px-3 py-2.5 text-sm text-chat-foreground-strong">
      <textarea
        ref={inputRef}
        value={text}
        rows={1}
        aria-label="Edit message"
        disabled={sending}
        className="max-h-80 min-h-6 w-full resize-none bg-transparent leading-relaxed outline-none placeholder:text-chat-foreground-faint"
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) {
            return
          }
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            cancel()
          } else if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault()
            void send()
          }
        }}
      />
      <div className="flex items-center justify-end gap-2">
        <span className="mr-auto text-2xs text-chat-foreground-faint">
          {disabledReason ??
            'Replies after this message are removed. Files on disk stay as they are.'}
        </span>
        <Button type="button" variant="ghost" size="xs" onClick={cancel} disabled={sending}>
          Cancel
        </Button>
        <Button type="button" size="xs" onClick={() => void send()} disabled={!canSend}>
          {sending ? 'Sending…' : 'Send'}
        </Button>
      </div>
    </div>
  )
}
