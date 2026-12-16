// Forca fork: one You topic, open in a panel over the cards: what it holds, when agents read it
// (the person's choice), an add box for it, and its facts.
import { X } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { useTranslate } from '@/i18n/use-translate'
import type { AgentMemoryTopicGroup } from '../../../../shared/agent-memory/agent-memory-topics'
import { memoryChange } from './memory-page-actions'
import { memoryTopicLook, memoryToneStyle } from './memory-page-look'
import { memoryPageRpc } from './memory-page-rpc'
import { MemoryComposer, type MemoryComposerKind } from './MemoryComposer'
import { MemoryFactRow } from './MemoryFactRow'
import { MemoryLoadsPill } from './MemoryTopicCards'

export function MemoryTopicPanel({
  topic,
  topics,
  kinds,
  kind,
  onKind,
  onClose,
  refresh
}: {
  topic: AgentMemoryTopicGroup
  /** Every You topic, for Move. */
  topics: readonly AgentMemoryTopicGroup[]
  kinds: readonly MemoryComposerKind[]
  kind: string
  onKind: (kind: string) => void
  onClose: () => void
  refresh: () => Promise<void>
}): React.JSX.Element {
  const t = useTranslate()
  const look = memoryTopicLook(topic.id)
  // Facts never move into or out of the private store from here.
  const moveTo = topic.sensitive
    ? []
    : topics.filter((other) => other.id !== topic.id && !other.sensitive && other.id !== 'unsorted')
  return (
    <aside className="absolute inset-y-0 right-0 z-10 flex w-[min(480px,100%)] flex-col gap-3 overflow-y-auto border-l border-border bg-background px-5 py-5 shadow-floating">
      <div className="flex items-center gap-2.5">
        <span
          className="grid size-7 place-items-center rounded-md"
          style={memoryToneStyle(look.tone)}
        >
          <look.icon className="size-4" />
        </span>
        <h2 className="text-[17px] font-semibold">{topic.name}</h2>
        {topic.sensitive ? (
          <MemoryLoadsPill topic={topic} />
        ) : (
          <Select
            value={topic.loads}
            onValueChange={(value) =>
              void memoryChange(
                () =>
                  memoryPageRpc.setTopic(topic.id, {
                    loads: value === 'asked' ? 'asked' : 'always'
                  }),
                refresh
              )
            }
          >
            <SelectTrigger
              size="sm"
              className="w-fit"
              aria-label={t('fleet.memoryPage.loads', 'When agents read it')}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="start">
              <SelectItem value="always">
                {t('fleet.memoryPage.loadsAlways', 'Every session reads it')}
              </SelectItem>
              <SelectItem value="asked">
                {t('fleet.memoryPage.loadsAsked', 'Only when an agent searches')}
              </SelectItem>
            </SelectContent>
          </Select>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label={t('fleet.memoryPage.closeTopic', 'Close topic')}
          className="ml-auto grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        >
          <X className="size-4" />
        </button>
      </div>
      <p className="text-xs text-muted-foreground">
        {topic.sensitive
          ? t(
              'fleet.memoryPage.privateNote',
              'Only on this Mac. Never synced or sent to memory layers. Agents find these facts only by search.'
            )
          : topic.about}
      </p>
      <MemoryComposer
        scopeKey="you"
        placeholder={t('fleet.memoryPage.addTo', 'Add to {{topic}}…', { topic: topic.name })}
        kinds={kinds}
        kind={kind}
        onKind={onKind}
        topic={topic.id}
        refresh={refresh}
      />
      <ul className="flex flex-col">
        {topic.facts.map((fact) => (
          <MemoryFactRow
            key={fact.words}
            scopeKey="you"
            fact={fact}
            moveTo={moveTo}
            refresh={refresh}
          />
        ))}
      </ul>
      {topic.facts.length === 0 ? (
        <p className="px-2 text-xs text-muted-foreground">
          {t('fleet.memoryPage.noFactsYet', 'Nothing yet. Add the first fact above.')}
        </p>
      ) : null}
    </aside>
  )
}
