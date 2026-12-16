// Forca fork: the key of the task a chat works on, on its tab and its sidebar row; a green dot
// while the task is in progress, the title and status on hover (fleet/plans/tasks-in-chat.md, 3).
import type React from 'react'
import { cn } from '@/lib/class-names'
import { useChatTask } from './chat-task-index'

export function ChatTaskKey({
  sessionId,
  onClick,
  className
}: {
  sessionId: string | null
  onClick?: () => void
  className?: string
}): React.JSX.Element | null {
  const task = useChatTask(sessionId)
  if (!task) {
    return null
  }
  const working = task.status?.category === 'doing'
  const hover = [task.key, task.title, task.status?.label].filter(Boolean).join(' · ')
  const body = (
    <>
      {working ? (
        <span className="size-1.5 shrink-0 animate-pulse rounded-full bg-status-success" />
      ) : null}
      {task.key}
    </>
  )
  const look = cn(
    'flex shrink-0 items-center gap-1 rounded bg-muted px-1 font-mono text-[10px] text-muted-foreground',
    className
  )
  return onClick ? (
    <button
      type="button"
      title={hover}
      data-forca-chat-task-key={task.key}
      onClick={onClick}
      className={cn(look, 'hover:bg-accent hover:text-accent-foreground')}
    >
      {body}
    </button>
  ) : (
    <span title={hover} data-forca-chat-task-key={task.key} className={look}>
      {body}
    </span>
  )
}
