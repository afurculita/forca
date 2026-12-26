// Forca fork (FOR-549): what a working chat is doing, shown in place: its recap line, files changed,
// workers, the last few messages, and a box that sends it a message (fleet/plans/tasks-redesign.md,
// "Live view of the work"). Data comes in as props, so fixtures can show it without a host.
import { useState } from 'react'
import type React from 'react'
import { ArrowUp, Loader2, MessageSquare, Square, Wrench } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { ActorBadge } from '../ui/task-glyphs'
import type { TailLine } from './live-tail'

export type LiveWorker = {
  id: string
  title: string
  agent: string | null
  state: 'working' | 'waiting' | 'done' | 'failed'
}

export type LiveFiles = {
  count: number
  added: number
  removed: number
  /** The first few paths, newest edits first. */
  paths: string[]
}

export type TaskLivePeekData = {
  title: string | null
  agent: string | null
  /** What it is doing now, from the recap; null when the recap has nothing. */
  now: string | null
  files: LiveFiles | null
  workers: LiveWorker[]
  tail: TailLine[]
  /** The chat's own read has not loaded yet. */
  loading: boolean
  /** The host said it waits on the person, and for what. */
  waitingFor: string | null
}

function Workers({ workers }: { workers: LiveWorker[] }): React.JSX.Element {
  const t = useTranslate()
  return (
    <ul className="flex flex-col gap-0.5">
      {workers.map((worker) => (
        <li key={worker.id} className="flex min-w-0 items-center gap-2 text-xs">
          <ActorBadge actor={worker.agent ? { type: 'agent', agent: worker.agent } : null} />
          <span className="min-w-0 flex-1 truncate text-foreground">{worker.title}</span>
          <span
            className={cn(
              'shrink-0 text-2xs text-muted-foreground',
              worker.state === 'waiting' && 'text-status-warning-text',
              worker.state === 'failed' && 'text-destructive'
            )}
          >
            {worker.state === 'working' ? (
              <Loader2
                className="size-3 animate-spin"
                aria-label={t('fleet.live.working', 'working')}
              />
            ) : worker.state === 'waiting' ? (
              t('fleet.live.waiting', 'waits')
            ) : worker.state === 'failed' ? (
              t('fleet.live.failed', 'failed')
            ) : (
              t('fleet.live.done', 'done')
            )}
          </span>
        </li>
      ))}
    </ul>
  )
}

function Tail({ lines }: { lines: TailLine[] }): React.JSX.Element {
  return (
    <ol className="flex flex-col gap-1 border-s border-border ps-2.5" data-forca-live-tail>
      {lines.map((line) => (
        <li
          key={line.id}
          className={cn(
            'flex min-w-0 items-start gap-1.5 text-xs',
            line.kind === 'assistant' && 'text-foreground',
            line.kind === 'user' && 'text-foreground',
            line.kind === 'tool' && 'text-muted-foreground'
          )}
        >
          {line.kind === 'tool' ? (
            <Wrench className="mt-0.5 size-3 shrink-0" aria-hidden />
          ) : line.kind === 'user' ? (
            <span className="shrink-0 font-medium text-muted-foreground">›</span>
          ) : null}
          <span className={cn('min-w-0', line.kind === 'tool' ? 'truncate' : 'line-clamp-2')}>
            {line.text}
          </span>
        </li>
      ))}
    </ol>
  )
}

export function TaskLivePeekView({
  data,
  compact = false,
  stopping,
  onSend,
  onOpen,
  onStop
}: {
  data: TaskLivePeekData
  compact?: boolean
  stopping: boolean
  /** Resolves true once the chat took the message. */
  onSend: (text: string) => Promise<boolean>
  onOpen: () => void
  onStop: (() => void) | null
}): React.JSX.Element {
  const t = useTranslate()
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const send = () => {
    const text = draft.trim()
    if (!text || sending) {
      return
    }
    setSending(true)
    void onSend(text).then((sent) => {
      setSending(false)
      if (sent) {
        setDraft('')
      }
    })
  }
  const tail = compact ? data.tail.slice(-3) : data.tail
  return (
    <section
      data-forca-live-peek
      className="flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-card p-3"
    >
      <div className="flex min-w-0 items-center gap-2">
        <ActorBadge actor={data.agent ? { type: 'agent', agent: data.agent } : null} />
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
          {data.title ?? t('fleet.live.chat', 'Chat')}
        </span>
        <Button variant="ghost" size="xs" onClick={onOpen}>
          <MessageSquare />
          {t('fleet.live.open', 'Open chat')}
        </Button>
        {onStop ? (
          <Button variant="ghost" size="xs" disabled={stopping} onClick={onStop}>
            {stopping ? <Loader2 className="animate-spin" /> : <Square />}
            {stopping ? t('fleet.live.stopping', 'Stopping…') : t('fleet.live.stop', 'Stop')}
          </Button>
        ) : null}
      </div>
      {data.waitingFor ? (
        <p className="text-xs text-status-warning-text">
          {t('fleet.live.waitsFor', 'Waits on you: {{what}}', { what: data.waitingFor })}
        </p>
      ) : data.now ? (
        <p className="flex items-start gap-1.5 text-sm text-foreground">
          <Loader2 className="mt-0.5 size-3.5 shrink-0 animate-spin text-muted-foreground" />
          <span className="min-w-0">{data.now}</span>
        </p>
      ) : null}
      {data.files?.count ? (
        <p className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
          <span className="shrink-0">
            {data.files.count === 1
              ? t('fleet.live.oneFile', '1 file changed')
              : t('fleet.live.files', '{{count}} files changed', { count: data.files.count })}
          </span>
          <span className="shrink-0 font-mono tabular-nums">
            <span className="text-[var(--git-decoration-added)]">+{data.files.added}</span>{' '}
            <span className="text-[var(--git-decoration-deleted)]">−{data.files.removed}</span>
          </span>
          {compact ? null : (
            <span className="min-w-0 truncate font-mono">{data.files.paths.join(', ')}</span>
          )}
        </p>
      ) : null}
      {data.workers.length && !compact ? <Workers workers={data.workers} /> : null}
      {data.loading && tail.length === 0 ? (
        <Loader2 className="size-4 animate-spin text-muted-foreground" />
      ) : tail.length ? (
        <Tail lines={tail} />
      ) : null}
      <form
        className="flex items-center gap-1.5"
        onSubmit={(event) => {
          event.preventDefault()
          send()
        }}
      >
        <Input
          value={draft}
          disabled={sending}
          aria-label={t('fleet.live.message', 'Message this chat')}
          placeholder={t('fleet.live.messagePlaceholder', 'Message this chat…')}
          className="h-8 text-sm"
          onChange={(event) => setDraft(event.target.value)}
        />
        <Button
          type="submit"
          variant="outline"
          size="icon-sm"
          disabled={sending || !draft.trim()}
          aria-label={t('fleet.live.send', 'Send')}
        >
          {sending ? <Loader2 className="animate-spin" /> : <ArrowUp />}
        </Button>
      </form>
    </section>
  )
}
