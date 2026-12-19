import { useState } from 'react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { useTranslate } from '@/i18n/use-translate'
import { startQuickChat } from './quick-chat-launch'
import { quickChatKeyAction } from './quick-chat-model'
import { useQuickChat } from './quick-chat-store'

/**
 * The quick prompt (fleet/plans/spaces-rooms.md, "Starting a chat"): a small box over the chat on
 * screen. Nothing moves until Enter. ⌥Enter starts the chat in the background; Esc cancels.
 */
export function QuickChatPrompt(): React.JSX.Element {
  const worktreeId = useQuickChat((s) => s.worktreeId)
  const close = useQuickChat((s) => s.close)
  return (
    <Dialog open={worktreeId !== null} onOpenChange={(open) => (open ? null : close())}>
      {worktreeId ? (
        <DialogContent
          size="flush"
          showCloseButton={false}
          aria-describedby={undefined}
          data-forca-quick-chat=""
          className="top-[30%] w-[min(560px,calc(100vw-4rem))] max-w-none overflow-hidden sm:max-w-none"
        >
          <QuickChatBody worktreeId={worktreeId} onDone={close} />
        </DialogContent>
      ) : null}
    </Dialog>
  )
}

function QuickChatBody({
  worktreeId,
  onDone
}: {
  worktreeId: string
  onDone: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [text, setText] = useState('')
  const start = (background: boolean): void => {
    onDone()
    startQuickChat({ worktreeId, text, background })
  }
  return (
    <div className="flex flex-col gap-3 p-4">
      <DialogTitle className="sr-only">{t('fleet.quickChat.title', 'New chat')}</DialogTitle>
      <textarea
        autoFocus
        rows={3}
        value={text}
        data-forca-quick-chat-input=""
        placeholder={t('fleet.quickChat.placeholder', 'What should the new chat work on?')}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          const action = quickChatKeyAction({
            key: event.key,
            altKey: event.altKey,
            shiftKey: event.shiftKey,
            metaKey: event.metaKey,
            ctrlKey: event.ctrlKey,
            isComposing: event.nativeEvent.isComposing
          })
          if (action) {
            event.preventDefault()
            start(action === 'background')
          }
        }}
        className="max-h-60 min-h-16 w-full resize-none bg-transparent text-sm outline-none placeholder:text-muted-foreground"
      />
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span className="ml-auto">
          {t('fleet.quickChat.keys', '⏎ open · ⌥⏎ start in background · ⇧⏎ new line · esc cancel')}
        </span>
      </div>
    </div>
  )
}
