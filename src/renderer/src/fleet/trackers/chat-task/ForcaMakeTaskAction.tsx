// Forca fork: "Make task" in a message's hover actions: a small form prefilled from the message,
// linked to the chat (fleet/plans/tasks-redesign.md, In a chat).
import type React from 'react'
import { ListPlus } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { askMakeTask } from './chat-task-bridge'

export function ForcaMakeTaskAction({
  text,
  className
}: {
  text: string
  className?: string
}): React.JSX.Element {
  const t = useTranslate()
  const label = t('fleet.chatTask.makeTask', 'Make task')
  return (
    <button
      type="button"
      data-forca-make-task=""
      aria-label={label}
      title={label}
      onClick={(event) => {
        if (!askMakeTask(event.currentTarget, text)) {
          toast.message(t('fleet.chatTask.unavailable', 'Tasks are not available in this chat.'))
        }
      }}
      className={cn(
        'flex size-6 shrink-0 items-center justify-center rounded-md text-chat-foreground-faint transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        // A subagent's transcript has no task bar of its own.
        '[[data-native-chat-subagent-view]_&]:hidden',
        className
      )}
    >
      <ListPlus className="size-3.5" />
    </button>
  )
}
