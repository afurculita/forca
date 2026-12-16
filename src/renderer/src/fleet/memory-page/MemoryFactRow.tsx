// Forca fork: one fact on the Memory page: its kind as a colored label, the text, when and where it
// came from; on hover, Edit (in place), Move to another topic (You only) and Forget, with Undo.
import { useState } from 'react'
import { ArrowRight, Pencil, Trash2 } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { botMemoryLineKind } from '../../../../shared/bot-memory-line-kinds'
import type {
  AgentMemoryTopic,
  AgentMemoryTopicFact
} from '../../../../shared/agent-memory/agent-memory-topics'
import { forgetWithUndo, memoryChange } from './memory-page-actions'
import { memoryKindTone, memoryToneStyle } from './memory-page-look'
import { memoryPageRpc } from './memory-page-rpc'
import { memoryDayLabel, memoryFactBody } from './memory-page-shelves'

const iconButton =
  'grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground'

export function MemoryFactRow({
  scopeKey,
  fact,
  moveTo,
  refresh,
  showKind = true
}: {
  scopeKey: string
  fact: AgentMemoryTopicFact
  /** Topics the fact may move to; none hides Move. */
  moveTo?: readonly AgentMemoryTopic[]
  refresh: () => Promise<void>
  /** Off where the fact's box already names its kind. */
  showKind?: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const [draft, setDraft] = useState<string | null>(null)
  const { kind } = botMemoryLineKind(fact.text)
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

  const save = (): void => {
    const next = draft?.trim()
    setDraft(null)
    if (next && next !== body.text) {
      void memoryChange(
        () => memoryPageRpc.replace(scopeKey, fact.words, `${prefix}${next}`),
        refresh
      )
    }
  }

  return (
    <li
      className={cn(
        'group grid items-start gap-2.5 rounded-lg border-b border-border/50 px-2 py-2.5 text-[13px] hover:bg-accent/40',
        showKind ? 'grid-cols-[auto_1fr_auto]' : 'grid-cols-[1fr_auto]'
      )}
    >
      {showKind ? (
        <span
          className="mt-px rounded px-1.5 py-px text-[10.5px] font-semibold"
          style={memoryToneStyle(memoryKindTone(kind))}
        >
          {body.label ?? t('fleet.memoryPage.kindFact', 'Fact')}
        </span>
      ) : null}
      <div className="min-w-0">
        {draft === null ? (
          <p className="break-words leading-snug">{body.text}</p>
        ) : (
          <Input
            autoFocus
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={save}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                save()
              }
              if (event.key === 'Escape') {
                setDraft(null)
              }
            }}
            className="h-7"
          />
        )}
        {meta ? <p className="mt-0.5 text-xs text-muted-foreground">{meta}</p> : null}
      </div>
      <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100">
        <button
          type="button"
          className={iconButton}
          aria-label={t('fleet.memoryPage.edit', 'Edit')}
          onClick={() => setDraft(body.text)}
        >
          <Pencil className="size-3.5" />
        </button>
        {moveTo && moveTo.length > 0 ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={iconButton}
                aria-label={t('fleet.memoryPage.move', 'Move to another topic')}
              >
                <ArrowRight className="size-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {moveTo.map((topic) => (
                <DropdownMenuItem
                  key={topic.id}
                  onSelect={() =>
                    void memoryChange(
                      () => memoryPageRpc.replace(scopeKey, fact.words, fact.text, topic.id),
                      refresh
                    )
                  }
                >
                  {topic.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
        <button
          type="button"
          className={iconButton}
          aria-label={t('fleet.memoryPage.forget', 'Forget')}
          onClick={() =>
            void forgetWithUndo(scopeKey, { words: fact.words, text: body.text }, refresh)
          }
        >
          <Trash2 className="size-3.5" />
        </button>
      </div>
    </li>
  )
}
