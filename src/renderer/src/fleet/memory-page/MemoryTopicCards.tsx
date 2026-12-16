// Forca fork: You's topics that hold facts, as small cards: name, count, the newest fact, how
// agents reach it, and when it changed. Topics with nothing yet sit in one line underneath, with
// "Add a topic", so they never crowd the ones in use.
import { useState } from 'react'
import { Eye, Lock, Plus, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { AgentMemoryTopicGroup } from '../../../../shared/agent-memory/agent-memory-topics'
import { MemoryTopicIcon } from './MemoryTopicIcon'
import { memoryDayLabel, memoryFactBody } from './memory-page-shelves'

/** How agents reach a topic: in every new session, by search, or (private) stored on this device. */
export function MemoryReachLabel({
  topic
}: {
  topic: Pick<AgentMemoryTopicGroup, 'loads' | 'sensitive'>
}): React.JSX.Element {
  const t = useTranslate()
  const [Icon, label] = topic.sensitive
    ? [Lock, t('fleet.memoryPage.storedHere', 'Stored on this device')]
    : topic.loads === 'asked'
      ? [Search, t('fleet.memoryPage.bySearch', 'Available through search')]
      : [Eye, t('fleet.memoryPage.inSessions', 'Added to new sessions')]
  return (
    <span className="inline-flex items-center gap-1 text-[11px] whitespace-nowrap text-muted-foreground">
      <Icon className="size-3" />
      {label}
    </span>
  )
}

export function MemoryTopicCards({
  topics,
  open,
  onOpen,
  onNewTopic
}: {
  topics: readonly AgentMemoryTopicGroup[]
  open: string | null
  onOpen: (id: string, from: HTMLElement) => void
  onNewTopic: (name: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [naming, setNaming] = useState<string | null>(null)
  const used = topics.filter((topic) => topic.facts.length > 0)
  const empty = topics.filter((topic) => topic.facts.length === 0)
  const create = (): void => {
    const name = naming?.trim()
    setNaming(null)
    if (name) {
      onNewTopic(name)
    }
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(210px,100%),1fr))] gap-2.5">
        {used.map((topic) => {
          const day = memoryDayLabel(topic.updated)
          return (
            <button
              key={topic.id}
              type="button"
              aria-pressed={open === topic.id}
              onClick={(event) => onOpen(topic.id, event.currentTarget)}
              className={cn(
                'flex flex-col gap-1 rounded-lg border border-border bg-card px-3 py-2.5 text-left hover:border-foreground/30',
                open === topic.id && 'border-ring bg-accent/50'
              )}
            >
              <span className="flex items-center gap-2 text-[13px] font-medium">
                <MemoryTopicIcon
                  id={topic.id}
                  className="size-3.5 shrink-0 text-muted-foreground"
                />
                <span className="truncate">{topic.name}</span>
                <span className="ml-auto text-xs font-normal tabular-nums text-muted-foreground">
                  {topic.facts.length}
                </span>
              </span>
              <span className="truncate text-xs text-muted-foreground">
                {memoryFactBody(topic.facts[0]?.text ?? '', {}).text}
              </span>
              <span className="flex items-center gap-2">
                <MemoryReachLabel topic={topic} />
                <span className="ml-auto text-[11px] text-muted-foreground">{day ?? ''}</span>
              </span>
            </button>
          )
        })}
      </div>
      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        {empty.length > 0 ? (
          <span>{t('fleet.memoryPage.emptyTopics', 'Nothing yet in')}</span>
        ) : null}
        {empty.map((topic) => (
          <button
            key={topic.id}
            type="button"
            aria-pressed={open === topic.id}
            onClick={(event) => onOpen(topic.id, event.currentTarget)}
            className={cn(
              'rounded-full border border-dashed border-border px-2 py-0.5 hover:border-foreground/30 hover:text-foreground',
              open === topic.id && 'border-ring text-foreground'
            )}
          >
            {topic.name}
          </button>
        ))}
        {naming === null ? (
          <button
            type="button"
            onClick={() => setNaming('')}
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 hover:text-foreground"
          >
            <Plus className="size-3" />
            {t('fleet.memoryPage.addTopic', 'Add a topic')}
          </button>
        ) : (
          <Input
            autoFocus
            aria-label={t('fleet.memoryPage.topicName', 'Name of the new topic')}
            value={naming}
            onChange={(event) => setNaming(event.target.value)}
            onBlur={create}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                create()
              }
              if (event.key === 'Escape') {
                setNaming(null)
              }
            }}
            placeholder={t('fleet.memoryPage.topicNamePlaceholder', 'e.g. Reading')}
            className="h-7 w-40"
          />
        )}
      </div>
    </div>
  )
}
