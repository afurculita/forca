// Forca fork: a small card in the transcript for each task the agent changed with
// `orca fleet-tasks`: started, finished with its handoff note, a question asked, side work logged.
// The cards are timed rows, so they show while the turn is folded; a card opens the task right
// here (fleet/plans/tasks-in-chat.md, phase 2).
import { useMemo, useState } from 'react'
import type React from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { CommentMarkdownAsync } from '@/components/comment-markdown/comment-markdown-lazy'
import { useNativeChatFileOpen } from '@/components/native-chat/links/actions/native-chat-link-click-context'
import { useWorktreeRuntimeTarget } from '@/runtime/rpc/targets/use-worktree-runtime-target'
import type {
  FleetTaskEvent,
  FleetTaskEventKind
} from '../../../../../shared/fleet/trackers/fleet-task-tool-events'
import { fleetTrackersClient, type FleetTrackersClient } from '../fleet-trackers-client'
import { ChatTaskDetail } from '../../session-recap/ChatGoalTaskList'

const DOT: Record<FleetTaskEventKind, string> = {
  started: 'bg-status-success animate-pulse',
  finished: 'bg-status-success',
  asked: 'bg-status-warning',
  check: 'bg-status-warning',
  'follow-up': 'bg-muted-foreground/60',
  created: 'bg-muted-foreground/60',
  updated: 'bg-muted-foreground/60',
  commented: 'bg-muted-foreground/60'
}

function useVerb(): (kind: FleetTaskEventKind) => string {
  const t = useTranslate()
  return (kind) => {
    switch (kind) {
      case 'started':
        return t('fleet.taskEvents.started', 'Started')
      case 'finished':
        return t('fleet.taskEvents.finished', 'Finished')
      case 'asked':
        return t('fleet.taskEvents.asked', 'Asked')
      case 'check':
        return t('fleet.taskEvents.check', 'Logged a check')
      case 'follow-up':
        return t('fleet.taskEvents.followUp', 'Logged a follow-up')
      case 'created':
        return t('fleet.taskEvents.created', 'Created')
      case 'updated':
        return t('fleet.taskEvents.updated', 'Updated')
      case 'commented':
        return t('fleet.taskEvents.commented', 'Commented on')
    }
  }
}

/** The task client for the chat's own host. */
function useChatTasksClient(): FleetTrackersClient {
  const worktreeId = useNativeChatFileOpen()?.worktreeId ?? null
  const target = useWorktreeRuntimeTarget(worktreeId)
  return useMemo(() => fleetTrackersClient(target ?? { kind: 'local' }), [target])
}

export function FleetTaskEventCard({ event }: { event: FleetTaskEvent }): React.JSX.Element {
  const verb = useVerb()
  const client = useChatTasksClient()
  const [open, setOpen] = useState(false)
  const canOpen = event.ref !== null || event.note !== null
  const Chevron = open ? ChevronDown : ChevronRight
  return (
    <div data-forca-task-event={event.kind} className="w-full">
      <button
        type="button"
        disabled={!canOpen}
        aria-expanded={canOpen ? open : undefined}
        onClick={() => setOpen((was) => !was)}
        className={cn(
          'flex w-full min-w-0 items-center gap-2 rounded-lg border px-3 py-2 text-left text-[13px] text-foreground',
          event.kind === 'asked' || event.kind === 'check'
            ? 'border-status-warning-border bg-status-warning-background'
            : 'border-border bg-chat-canvas bg-[linear-gradient(var(--chat-composer-surface),var(--chat-composer-surface))]',
          canOpen && 'hover:bg-accent hover:bg-none hover:text-accent-foreground'
        )}
      >
        <span className={cn('size-1.5 shrink-0 rounded-full', DOT[event.kind])} />
        <span className="shrink-0 text-xs text-muted-foreground">{verb(event.kind)}</span>
        {event.key ? (
          <span className="shrink-0 font-mono text-[11px] text-muted-foreground">{event.key}</span>
        ) : null}
        <span className="min-w-0 flex-1 truncate font-medium">{event.title ?? ''}</span>
        {canOpen ? <Chevron className="size-4 shrink-0 text-muted-foreground" /> : null}
      </button>
      {open ? (
        <div className="mt-1 flex flex-col gap-1">
          {event.note && !event.ref ? (
            <div className="ms-5 text-[12px] text-foreground/90">
              <CommentMarkdownAsync content={event.note} />
            </div>
          ) : null}
          {event.ref ? (
            <ChatTaskDetail client={client} taskRef={event.ref} onAnswered={() => setOpen(false)} />
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
