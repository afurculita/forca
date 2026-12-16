// Forca fork: You's topics as cards: icon, how many facts, the first two, when agents read it,
// and when it last changed. An empty topic is a dashed card that says what belongs there.
import { Eye, Lock, Search } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { AgentMemoryTopicGroup } from '../../../../shared/agent-memory/agent-memory-topics'
import { memoryTopicLook, memoryToneStyle } from './memory-page-look'
import { memoryDayLabel, memoryFactBody } from './memory-page-shelves'

export function MemoryLoadsPill({
  topic
}: {
  topic: Pick<AgentMemoryTopicGroup, 'loads' | 'sensitive'>
}): React.JSX.Element {
  const t = useTranslate()
  const [Icon, label] = topic.sensitive
    ? [Lock, t('fleet.memoryPage.thisMachine', 'This Mac only')]
    : topic.loads === 'asked'
      ? [Search, t('fleet.memoryPage.searchOnly', 'By search')]
      : [Eye, t('fleet.memoryPage.everySession', 'Every session')]
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-px text-[11px] whitespace-nowrap text-muted-foreground">
      <Icon className="size-3" />
      {label}
    </span>
  )
}

export function MemoryTopicCards({
  topics,
  onOpen
}: {
  topics: readonly AgentMemoryTopicGroup[]
  onOpen: (id: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3">
      {topics.map((topic) => {
        const look = memoryTopicLook(topic.id)
        const empty = topic.facts.length === 0
        const day = memoryDayLabel(topic.updated)
        return (
          <button
            key={topic.id}
            type="button"
            onClick={() => onOpen(topic.id)}
            className={cn(
              'flex min-h-[132px] flex-col gap-2 rounded-xl border border-border p-3.5 text-left transition hover:-translate-y-px hover:border-foreground/30',
              empty ? 'border-dashed' : 'bg-card'
            )}
          >
            <span className="flex items-center gap-2 text-[13.5px] font-semibold">
              <span
                className="grid size-[26px] place-items-center rounded-md"
                style={memoryToneStyle(look.tone)}
              >
                <look.icon className="size-3.5" />
              </span>
              <span className="truncate">{topic.name}</span>
              <span className="ml-auto text-xs font-normal tabular-nums text-muted-foreground">
                {topic.facts.length}
              </span>
            </span>
            <span className="flex min-w-0 flex-col gap-0.5 text-xs leading-snug text-muted-foreground">
              {empty ? (
                <span className="italic">
                  {t('fleet.memoryPage.emptyTopic', 'Nothing yet. {{about}}', {
                    about: topic.about
                  })}
                </span>
              ) : (
                topic.facts.slice(0, 2).map((fact) => (
                  <span key={fact.words} className="truncate">
                    {memoryFactBody(fact.text, {}).text}
                  </span>
                ))
              )}
            </span>
            <span className="mt-auto flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <MemoryLoadsPill topic={topic} />
              <span className="ml-auto">
                {day ? t('fleet.memoryPage.updated', 'Updated {{day}}', { day }) : ''}
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
