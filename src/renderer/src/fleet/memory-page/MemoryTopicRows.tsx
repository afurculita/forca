// Forca fork: one row per topic: its name, what it holds, when sessions read it, and when it last
// changed. Click a row to see its facts.
import { useTranslate } from '@/i18n/use-translate'
import type { AgentMemoryTopicGroup } from '../../../../shared/agent-memory/agent-memory-topics'
import { memoryDayLabel } from './memory-page-shelves'

export function MemoryTopicRows({
  topics,
  onOpen
}: {
  topics: readonly AgentMemoryTopicGroup[]
  onOpen: (id: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="flex flex-col">
      {topics.map((topic) => {
        const day = memoryDayLabel(topic.updated)
        return (
          <button
            key={topic.id}
            type="button"
            onClick={() => onOpen(topic.id)}
            className="grid grid-cols-[minmax(120px,180px)_1fr_auto] items-center gap-4 border-b border-border/60 px-2 py-2.5 text-left text-[13px] hover:bg-foreground/[0.04]"
          >
            <span className="truncate font-medium">{topic.name}</span>
            <span className="truncate text-muted-foreground">
              {topic.facts.length === 0
                ? t('fleet.memoryPage.empty', 'Nothing yet. {{about}}', { about: topic.about })
                : topic.about}
            </span>
            <span className="flex items-center gap-3 text-xs text-muted-foreground">
              {topic.sensitive ? (
                <span className="rounded-full border border-border px-1.5 py-px">
                  {t('fleet.memoryPage.thisMachine', 'This Mac only')}
                </span>
              ) : topic.loads === 'asked' ? (
                <span className="rounded-full border border-border px-1.5 py-px">
                  {t('fleet.memoryPage.searchOnly', 'By search')}
                </span>
              ) : null}
              <span className="w-8 text-right tabular-nums">{topic.facts.length}</span>
              <span className="w-28 text-right">
                {day ? t('fleet.memoryPage.updated', 'Updated {{day}}', { day }) : ''}
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
