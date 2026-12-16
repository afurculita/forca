// Forca fork: one You topic, open in a column beside the cards: how agents reach it (the person's
// choice), what it holds, and its facts. Escape closes it and focus goes back to its card.
import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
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
import { MemoryTopicIcon } from './MemoryTopicIcon'
import { memoryPageRpc } from './memory-page-rpc'
import { MemoryFactRow } from './MemoryFactRow'
import { MemoryReachLabel } from './MemoryTopicCards'

export function MemoryTopicColumn({
  topic,
  topics,
  highlight,
  onClose,
  refresh
}: {
  topic: AgentMemoryTopicGroup
  /** Every You topic, for Move. */
  topics: readonly AgentMemoryTopicGroup[]
  /** The fact a search led to. */
  highlight?: string | null
  onClose: () => void
  refresh: () => Promise<void>
}): React.JSX.Element {
  const t = useTranslate()
  const heading = useRef<HTMLHeadingElement>(null)
  // Facts never move into or out of the private store from here.
  const moveTo = topic.sensitive
    ? []
    : topics.filter((other) => other.id !== topic.id && !other.sensitive && other.id !== 'unsorted')

  useEffect(() => {
    heading.current?.focus()
  }, [topic.id])

  const setReach = (value: string): void => {
    void memoryChange(
      () => memoryPageRpc.setTopic(topic.id, { loads: value === 'asked' ? 'asked' : 'always' }),
      refresh
    ).then((done) => {
      if (!done.ok) {
        toast.error(done.error)
      }
    })
  }

  return (
    <section
      aria-label={topic.name}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.defaultPrevented) {
          onClose()
        }
      }}
      className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4"
    >
      <div className="flex items-center gap-2">
        <MemoryTopicIcon id={topic.id} className="size-4 shrink-0 text-muted-foreground" />
        <h2 ref={heading} tabIndex={-1} className="text-[15px] font-semibold outline-none">
          {topic.name}
        </h2>
        <Button
          variant="ghost"
          size="icon-sm"
          className="ml-auto"
          onClick={onClose}
          aria-label={t('fleet.memoryPage.closeTopic', 'Close topic')}
        >
          <X className="size-4" />
        </Button>
      </div>
      {topic.sensitive ? (
        <div className="flex flex-col gap-1">
          <MemoryReachLabel topic={topic} />
          <p className="text-xs text-muted-foreground">
            {t(
              'fleet.memoryPage.privateExplain',
              'Kept on this device only: never synced, never sent to memory layers, and not added to sessions. An agent can still find these by searching, and what it reads goes to that agent’s provider.'
            )}
          </p>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {topic.about ? <span className="flex-1">{topic.about}</span> : null}
          <Select value={topic.loads} onValueChange={setReach}>
            <SelectTrigger
              size="sm"
              className="w-fit"
              aria-label={t('fleet.memoryPage.reach', 'How agents reach it')}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="end">
              <SelectItem value="always">
                {t('fleet.memoryPage.inSessions', 'Added to new sessions')}
              </SelectItem>
              <SelectItem value="asked">
                {t('fleet.memoryPage.bySearch', 'Available through search')}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}
      {topic.facts.length > 0 ? (
        <ul className="flex flex-col">
          {topic.facts.map((fact) => (
            <MemoryFactRow
              key={fact.words}
              scopeKey="you"
              fact={fact}
              moveTo={moveTo}
              refresh={refresh}
              highlighted={highlight === fact.words}
            />
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted-foreground">
          {t('fleet.memoryPage.noFactsYet', 'Nothing yet. Add the first fact above.')}
        </p>
      )}
    </section>
  )
}
