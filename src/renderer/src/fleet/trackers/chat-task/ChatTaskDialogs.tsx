// Forca fork: the task bar's two small forms: Finish with a handoff note, and a new task made from
// the chat (New follow-up, New task from this chat, Make task from a message).
import { useState } from 'react'
import type React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { useTranslate } from '@/i18n/use-translate'
import type { FleetTaskSummary } from '../../../../../shared/fleet/trackers/tracker-types'
import { errorText } from '../fleet-trackers-client'

const TITLE_MAX = 80

/** A message's first line, at most 80 characters: the title of a task made from it. */
export function titleFromMessage(text: string): string {
  const line =
    text
      .split('\n')
      .map((part) => part.replace(/^[#>*\-\s]+/, '').trim())
      .find(Boolean) ?? ''
  return line.length > TITLE_MAX ? `${line.slice(0, TITLE_MAX - 1).trimEnd()}…` : line
}

function useSubmit(run: () => Promise<void>) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      await run()
    } catch (caught) {
      setError(errorText(caught))
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, submit }
}

export function ChatTaskFinishDialog({
  task,
  onFinish,
  onClose
}: {
  task: FleetTaskSummary
  onFinish: (note: string) => Promise<void>
  onClose: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [note, setNote] = useState('')
  const { busy, error, submit } = useSubmit(() => onFinish(note.trim()))
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md" data-forca-chat-task-finish="">
        <DialogHeader>
          <DialogTitle>
            {t('fleet.chatTask.finishTitle', 'Finish {{key}}', { key: task.key })}
          </DialogTitle>
          <DialogDescription>
            {t(
              'fleet.chatTask.finishHint',
              'Marks it done and saves the note for the next phase: what shipped, what is left, what to watch for.'
            )}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault()
            void submit()
          }}
        >
          <Textarea
            autoFocus
            rows={5}
            value={note}
            aria-label={t('fleet.chatTask.handoff', 'Handoff note')}
            placeholder={t('fleet.chatTask.handoff', 'Handoff note')}
            onChange={(event) => setNote(event.target.value)}
          />
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              {t('fleet.chatTask.cancel', 'Cancel')}
            </Button>
            <Button type="submit" disabled={busy || !note.trim()}>
              {t('fleet.chatTask.finish', 'Finish')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export type ChatTaskCreateRequest = {
  title: string
  body: string
  /** Work on it now: In progress and the chat's task (New task from this chat). */
  start: boolean
}

export function ChatTaskCreateDialog({
  initial,
  from,
  onCreate,
  onClose
}: {
  initial: ChatTaskCreateRequest
  /** The chat's task, which the new one follows up. */
  from: FleetTaskSummary | null
  onCreate: (request: ChatTaskCreateRequest) => Promise<void>
  onClose: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [title, setTitle] = useState(initial.title)
  const [body, setBody] = useState(initial.body)
  const { busy, error, submit } = useSubmit(() =>
    onCreate({ title: title.trim(), body, start: initial.start })
  )
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg" data-forca-chat-task-create="">
        <DialogHeader>
          <DialogTitle>
            {from
              ? t('fleet.chatTask.newFollowUp', 'New follow-up')
              : t('fleet.chatTask.newTask', 'New task')}
          </DialogTitle>
          <DialogDescription>
            {from
              ? t('fleet.chatTask.createFrom', 'Comes from {{key}}, linked to this chat.', {
                  key: from.key
                })
              : t('fleet.chatTask.createLinked', 'Linked to this chat.')}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault()
            void submit()
          }}
        >
          <Input
            autoFocus
            value={title}
            aria-label={t('fleet.chatTask.titleLabel', 'Title')}
            placeholder={t('fleet.chatTask.titleLabel', 'Title')}
            onChange={(event) => setTitle(event.target.value)}
          />
          <Textarea
            rows={6}
            value={body}
            aria-label={t('fleet.chatTask.bodyLabel', 'Description')}
            placeholder={t('fleet.chatTask.bodyLabel', 'Description')}
            onChange={(event) => setBody(event.target.value)}
          />
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              {t('fleet.chatTask.cancel', 'Cancel')}
            </Button>
            <Button type="submit" disabled={busy || !title.trim()}>
              {initial.start
                ? t('fleet.chatTask.createAndWork', 'Create and work on it')
                : t('fleet.chatTask.create', 'Create task')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
