// Forca fork: one topic's facts, newest first, each with where it came from and Forget; an add box
// that saves into this topic; and, for You, whether every session reads the topic.
import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { useTranslate } from '@/i18n/use-translate'
import {
  memoryErrorMessage,
  memorySettingsRpc
} from '@/components/settings/memory/memory-settings-rpc'
import type {
  AgentMemoryTopicGroup,
  AgentMemoryTopicLoads
} from '../../../../shared/agent-memory/agent-memory-topics'
import { memoryDayLabel, memoryFactBody, type MemoryShelf } from './memory-page-shelves'
import { memoryPageRpc } from './memory-page-rpc'

// A project fact's kind is its topic, so adding into "Lessons" saves a lesson.
const PROJECT_KIND: Record<string, string> = {
  conventions: 'rule',
  lessons: 'lesson',
  facts: 'fact',
  decisions: 'decided'
}

export function MemoryTopicFacts({
  shelf,
  topic,
  onBack,
  onChanged
}: {
  shelf: MemoryShelf
  topic: AgentMemoryTopicGroup
  onBack: () => void
  onChanged: () => Promise<void>
}): React.JSX.Element {
  const t = useTranslate()
  const [draft, setDraft] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)

  const run = async (work: () => Promise<unknown>): Promise<void> => {
    try {
      setError(null)
      await work()
      await onChanged()
    } catch (caught) {
      setError(memoryErrorMessage(caught))
    }
  }
  const add = (): void => {
    const fact = draft.trim()
    if (!fact) {
      return
    }
    const into =
      shelf.kind === 'you' ? { topic: topic.id } : { kind: PROJECT_KIND[topic.id] ?? 'fact' }
    void run(async () => {
      const result = await memoryPageRpc.add(shelf.key, fact, into)
      const status =
        typeof result === 'object' && result && 'status' in result ? result.status : null
      setNote(
        status === 'refused'
          ? t('fleet.memoryPage.refused', 'Not saved: it repeats a fact, or looks like a secret.')
          : null
      )
      setDraft('')
    })
  }
  // "Rule", "Prefers", "Decided" stay as a small label; "Fact" and "Lesson" say nothing the topic doesn't.
  const body = (text: string) =>
    memoryFactBody(text, {
      rule: t('fleet.memoryPage.kindRule', 'Rule'),
      preference: t('fleet.memoryPage.kindPrefers', 'Prefers'),
      decision: t('fleet.memoryPage.kindDecided', 'Decided')
    })
  const setLoads = (loads: AgentMemoryTopicLoads): void => {
    void run(() => memoryPageRpc.setTopic(topic.id, { loads }))
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-1.5 text-[15px] font-medium">
        <button type="button" onClick={onBack} className="text-muted-foreground hover:underline">
          {shelf.kind === 'you' ? t('fleet.memoryPage.you', 'You') : shelf.label}
        </button>
        <span className="text-muted-foreground">/</span>
        <span>{topic.name}</span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">{topic.about}</p>
        {topic.sensitive ? (
          <p className="text-xs text-muted-foreground">
            {t(
              'fleet.memoryPage.privateNote',
              'Only on this Mac. Never synced or sent to memory layers. Agents find these facts only by search.'
            )}
          </p>
        ) : shelf.kind === 'you' ? (
          <Select
            value={topic.loads}
            onValueChange={(value) => setLoads(value === 'asked' ? 'asked' : 'always')}
          >
            <SelectTrigger
              size="sm"
              className="w-fit"
              aria-label={t('fleet.memoryPage.loads', 'When agents read it')}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="end">
              <SelectItem value="always">
                {t('fleet.memoryPage.loadsAlways', 'Every session reads it')}
              </SelectItem>
              <SelectItem value="asked">
                {t('fleet.memoryPage.loadsAsked', 'Only when an agent searches')}
              </SelectItem>
            </SelectContent>
          </Select>
        ) : null}
      </div>
      <Input
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
            add()
          }
        }}
        placeholder={t('fleet.memoryPage.addTo', 'Add to {{topic}}…', { topic: topic.name })}
      />
      {error || note ? <p className="text-xs text-muted-foreground">{error ?? note}</p> : null}
      <ul className="flex flex-col">
        {topic.facts.map((fact) => {
          const day = memoryDayLabel(fact.date)
          const meta = [
            day,
            fact.source
              ? t('fleet.memoryPage.from', 'From {{source}}', { source: fact.source })
              : null
          ]
            .filter(Boolean)
            .join(' · ')
          return (
            <li
              key={`${fact.date ?? ''}${fact.text}`}
              className="group flex items-start gap-3 border-b border-border/60 px-2 py-2.5 text-[13px]"
            >
              <div className="min-w-0 flex-1">
                <p className="break-words">
                  {body(fact.text).label ? (
                    <span className="mr-1.5 rounded border border-border px-1 py-px text-2xs text-muted-foreground">
                      {body(fact.text).label}
                    </span>
                  ) : null}
                  {body(fact.text).text}
                </p>
                {meta ? <p className="mt-0.5 text-xs text-muted-foreground">{meta}</p> : null}
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                aria-label={t('fleet.memoryPage.forget', 'Forget')}
                onClick={() => void run(() => memorySettingsRpc.forget(shelf.key, fact.words))}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </li>
          )
        })}
      </ul>
      {topic.facts.length === 0 ? (
        <p className="px-2 text-xs text-muted-foreground">
          {t('fleet.memoryPage.noFacts', 'Nothing here yet.')}
        </p>
      ) : null}
    </div>
  )
}
