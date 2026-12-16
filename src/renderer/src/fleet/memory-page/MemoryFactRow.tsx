// Forca fork: one fact on the Memory page: what kind it is, the text, when and where it came from,
// and a menu (always there, not only on hover) to Edit in place, Move to another topic, or Forget
// with Undo. An edit stays open until the memory confirms it.
import { useEffect, useRef, useState } from 'react'
import { MoreHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type {
  AgentMemoryTopic,
  AgentMemoryTopicFact
} from '../../../../shared/agent-memory/agent-memory-topics'
import { forgetWithUndo, memoryChange, useMemoryBusy } from './memory-page-actions'
import { dropMemoryDraft, keepMemoryDraft, memoryDraft } from './memory-page-drafts'
import { memoryPageRpc } from './memory-page-rpc'
import { memoryDayLabel, memoryFactBody } from './memory-page-shelves'

export function MemoryFactRow({
  scopeKey,
  fact,
  moveTo,
  refresh,
  showKind = true,
  highlighted = false,
  onSaveAsFile
}: {
  scopeKey: string
  fact: AgentMemoryTopicFact
  /** Topics the fact may move to; none hides Move. */
  moveTo?: readonly AgentMemoryTopic[]
  refresh: () => Promise<void>
  /** Off where the fact's box already names its kind. */
  showKind?: boolean
  /** A search led here: scroll to it and mark it. */
  highlighted?: boolean
  /** Forca fork: a project decision may become a file in the repo's knowledge base. */
  onSaveAsFile?: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const row = useRef<HTMLLIElement>(null)
  const draftKey = `fact:${scopeKey}:${fact.words}`
  const [draft, setDraft] = useState<string | null>(() => memoryDraft(draftKey) ?? null)
  const [error, setError] = useState<string | null>(null)
  const { busy, run } = useMemoryBusy()
  const body = memoryFactBody(fact.text, {
    rule: t('fleet.memoryPage.kindRule', 'Rule'),
    preference: t('fleet.memoryPage.kindPrefers', 'Prefers'),
    decision: t('fleet.memoryPage.kindDecided', 'Decided'),
    lesson: t('fleet.memoryPage.kindLesson', 'Lesson'),
    fact: t('fleet.memoryPage.kindFact', 'Fact')
  })
  // The kind word stays as it was when the text is rewritten.
  const prefix = fact.text.slice(0, fact.text.length - body.text.length)
  const meta = [
    memoryDayLabel(fact.date),
    fact.source ? t('fleet.memoryPage.from', 'from {{source}}', { source: fact.source }) : null
  ]
    .filter(Boolean)
    .join(' · ')

  useEffect(() => {
    if (highlighted) {
      row.current?.scrollIntoView({ block: 'center' })
    }
  }, [highlighted])

  const edit = (next: string | null): void => {
    setDraft(next)
    setError(null)
    if (next === null) {
      dropMemoryDraft(draftKey)
    } else {
      keepMemoryDraft(draftKey, next)
    }
  }
  const save = (): void => {
    const next = draft?.trim()
    if (!next || next === body.text) {
      edit(null)
      return
    }
    void run(async () => {
      const done = await memoryChange(
        () => memoryPageRpc.replace(scopeKey, fact.words, `${prefix}${next}`),
        refresh
      )
      if (done.ok) {
        edit(null)
      } else {
        setError(done.error)
      }
    })
  }
  const move = (topic: string): void => {
    void run(async () => {
      const done = await memoryChange(
        () => memoryPageRpc.replace(scopeKey, fact.words, fact.text, topic),
        refresh
      )
      setError(done.ok ? null : done.error)
    })
  }

  return (
    <li
      ref={row}
      className={cn(
        'grid items-start gap-2.5 rounded-lg border-b border-border/50 px-2 py-2 text-[13px]',
        showKind ? 'grid-cols-[auto_1fr_auto]' : 'grid-cols-[1fr_auto]',
        highlighted && 'bg-accent/60 ring-1 ring-ring'
      )}
    >
      {showKind ? (
        <span className="mt-0.5 rounded border border-border px-1.5 text-[10.5px] text-muted-foreground">
          {body.label ?? t('fleet.memoryPage.kindFact', 'Fact')}
        </span>
      ) : null}
      <div className="min-w-0">
        {draft === null ? (
          <p className="leading-snug [overflow-wrap:anywhere]">{body.text}</p>
        ) : (
          <div className="flex items-center gap-1.5">
            <Input
              autoFocus
              aria-label={t('fleet.memoryPage.editFact', 'Edit the fact')}
              value={draft}
              onChange={(event) => edit(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                  save()
                }
                if (event.key === 'Escape') {
                  edit(null)
                }
              }}
              className="h-7"
            />
            <Button size="sm" onClick={save} disabled={busy}>
              {t('fleet.memoryPage.save', 'Save')}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => edit(null)} disabled={busy}>
              {t('fleet.memoryPage.cancel', 'Cancel')}
            </Button>
          </div>
        )}
        {error ? (
          <p role="alert" className="mt-0.5 text-xs text-destructive">
            {error}
          </p>
        ) : meta ? (
          <p className="mt-0.5 text-xs text-muted-foreground">{meta}</p>
        ) : null}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={busy}
            aria-label={t('fleet.memoryPage.factActions', 'Actions for this fact')}
          >
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => edit(body.text)}>
            {t('fleet.memoryPage.edit', 'Edit')}
          </DropdownMenuItem>
          {moveTo && moveTo.length > 0 ? (
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                {t('fleet.memoryPage.move', 'Move to')}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                {moveTo.map((topic) => (
                  <DropdownMenuItem key={topic.id} onSelect={() => move(topic.id)}>
                    {topic.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          ) : null}
          {onSaveAsFile ? (
            <DropdownMenuItem onSelect={onSaveAsFile}>
              {t('fleet.memoryPage.saveAsDecision', 'Save as decision file…')}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() =>
              void run(() =>
                forgetWithUndo(scopeKey, { words: fact.words, text: body.text }, refresh)
              )
            }
          >
            {t('fleet.memoryPage.forget', 'Forget')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  )
}
