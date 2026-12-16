// Forca fork: the Memory page's add box. The text and an Add button first; under it, where the
// fact goes (it stays put until the person changes it) and, optionally, what kind it is. The text
// is kept until a save lands, so a refusal or a trip to another view never loses it.
import { forwardRef, useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { useTranslate } from '@/i18n/use-translate'
import type { AgentMemoryTopic } from '../../../../shared/agent-memory/agent-memory-topics'
import { memoryChange, queuedForInbox, useMemoryBusy } from './memory-page-actions'
import { dropMemoryDraft, keepMemoryDraft, memoryDraft } from './memory-page-drafts'
import { memoryPageRpc } from './memory-page-rpc'

export type MemoryComposerKind = { id: string; label: string }

export const MemoryComposer = forwardRef<
  HTMLInputElement,
  {
    scopeKey: string
    label: string
    placeholder: string
    kinds: readonly MemoryComposerKind[]
    kind: string
    onKind: (kind: string) => void
    /** Where a You fact goes, and the topics it may go to; none for a project. */
    topic?: string
    topics?: readonly AgentMemoryTopic[]
    onTopic?: (topic: string) => void
    /** What the kind choice is called ("as" for You, "in" for a project). */
    kindLabel: string
    refresh: () => Promise<void>
  }
>(function MemoryComposer(
  { scopeKey, label, placeholder, kinds, kind, onKind, topic, topics, onTopic, kindLabel, refresh },
  ref
) {
  const t = useTranslate()
  const id = useId()
  const draftKey = `add:${scopeKey}`
  const [text, setText] = useState(() => memoryDraft(draftKey) ?? '')
  const [note, setNote] = useState<{ error: boolean; text: string } | null>(null)
  const { busy, run } = useMemoryBusy()

  const type = (next: string): void => {
    setText(next)
    if (next) {
      keepMemoryDraft(draftKey, next)
    } else {
      dropMemoryDraft(draftKey)
    }
  }
  const add = (): void => {
    const fact = text.trim()
    if (!fact) {
      return
    }
    void run(async () => {
      const done = await memoryChange(
        () => memoryPageRpc.add(scopeKey, fact, { kind, ...(topic ? { topic } : {}) }),
        refresh
      )
      if (!done.ok) {
        setNote({ error: true, text: done.error })
        return
      }
      type('')
      setNote(
        queuedForInbox(done.value)
          ? {
              error: false,
              text: t('fleet.memoryPage.queued', 'Waiting in your inbox for your OK.')
            }
          : null
      )
    })
  }

  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-border bg-card p-2 focus-within:border-ring">
      <div className="flex items-center gap-2">
        <input
          ref={ref}
          id={id}
          aria-label={label}
          value={text}
          onChange={(event) => type(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
              add()
            }
          }}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent px-1.5 py-1 text-[13px] outline-none placeholder:text-muted-foreground"
        />
        <Button size="sm" onClick={add} disabled={busy || text.trim() === ''}>
          {t('fleet.memoryPage.add', 'Add')}
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-1.5 text-xs text-muted-foreground">
        {topics && topic && onTopic ? (
          <span className="flex items-center gap-1.5">
            {t('fleet.memoryPage.saveTo', 'Save to')}
            <Select value={topic} onValueChange={onTopic}>
              <SelectTrigger
                size="sm"
                className="w-fit"
                aria-label={t('fleet.memoryPage.saveTo', 'Save to')}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                {topics.map((entry) => (
                  <SelectItem key={entry.id} value={entry.id}>
                    {entry.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </span>
        ) : null}
        <span className="flex items-center gap-1.5">
          {kindLabel}
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            value={kind}
            onValueChange={(value) => {
              if (value) {
                onKind(value)
              }
            }}
            aria-label={kindLabel}
          >
            {kinds.map((entry) => (
              <ToggleGroupItem key={entry.id} value={entry.id}>
                {entry.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </span>
        {note ? (
          <span role="status" className={note.error ? 'basis-full text-destructive' : 'basis-full'}>
            {note.text}
          </span>
        ) : null}
      </div>
    </div>
  )
})
