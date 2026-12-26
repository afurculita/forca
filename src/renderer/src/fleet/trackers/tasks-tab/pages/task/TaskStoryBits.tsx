// Forca fork (FOR-545): the story's entry icons and its comment box.
import { useState } from 'react'
import type React from 'react'
import {
  ArrowRight,
  CircleCheck,
  CornerDownRight,
  Diamond,
  FolderInput,
  GitCommitHorizontal,
  ListChecks,
  Loader2,
  MessageSquare,
  MessageSquareText,
  Play,
  Plus,
  Undo2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { StoryEntry } from './task-story-entry'

export function EntryIcon({ entry }: { entry: StoryEntry }): React.JSX.Element {
  const tone =
    entry.kind === 'finished' || (entry.kind === 'check' && entry.outcome === 'passed')
      ? 'text-status-success'
      : entry.kind === 'asked' && !entry.answer
        ? 'text-status-warning'
        : 'text-muted-foreground'
  const Icon =
    entry.kind === 'created'
      ? Plus
      : entry.kind === 'status'
        ? entry.move === 'started'
          ? Play
          : entry.move === 'tidy'
            ? Undo2
            : ArrowRight
        : entry.kind === 'chat'
          ? MessageSquare
          : entry.kind === 'asked' || entry.kind === 'answered'
            ? Diamond
            : entry.kind === 'check'
              ? ListChecks
              : entry.kind === 'follow-up'
                ? CornerDownRight
                : entry.kind === 'commits'
                  ? GitCommitHorizontal
                  : entry.kind === 'comment'
                    ? MessageSquareText
                    : entry.kind === 'finished'
                      ? CircleCheck
                      : FolderInput
  return (
    <span
      aria-hidden
      className={cn(
        'relative z-10 grid size-5 shrink-0 place-items-center rounded-full border border-border bg-background',
        tone
      )}
    >
      <Icon className="size-3" />
    </span>
  )
}

/** Who did it; "you" mid-sentence, "You" when it opens one. */

export function CommentBox({ onComment }: { onComment: (body: string) => Promise<boolean> }) {
  const t = useTranslate()
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = () => {
    if (!draft.trim()) {
      return
    }
    setBusy(true)
    void onComment(draft).then((saved) => {
      setBusy(false)
      if (saved) {
        setDraft('')
      }
    })
  }
  return (
    <div className="mt-2 flex flex-col gap-1.5">
      <Textarea
        value={draft}
        rows={2}
        aria-label={t('fleet.story.comment', 'Comment')}
        placeholder={t('fleet.story.writeComment', 'Write a comment…')}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
            event.preventDefault()
            submit()
          }
        }}
      />
      {draft.trim() ? (
        <div className="flex justify-end">
          <Button size="sm" variant="outline" disabled={busy} onClick={submit}>
            {busy ? <Loader2 className="animate-spin" /> : null}
            {t('fleet.story.comment', 'Comment')}
          </Button>
        </div>
      ) : null}
    </div>
  )
}
