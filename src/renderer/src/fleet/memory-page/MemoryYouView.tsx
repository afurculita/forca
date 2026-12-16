// Forca fork: You on the Memory page: what agents know about the person. Proposals waiting for an
// OK, one add box, the topics in use as cards and the empty ones in a line; a topic opens in a
// column beside the cards (on a narrow page, in their place).
import { useRef, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { AgentMemoryInboxEntry } from '../../../../shared/agent-memory/agent-memory-inbox'
import {
  type AgentMemoryTopicGroup,
  agentMemoryTopicId
} from '../../../../shared/agent-memory/agent-memory-topics'
import { MemoryComposer, type MemoryComposerKind } from './MemoryComposer'
import { MemoryInboxBanner } from './MemoryInboxBanner'
import { MemoryTopicCards } from './MemoryTopicCards'
import { MemoryTopicColumn } from './MemoryTopicColumn'

export function MemoryYouView({
  topics,
  inbox,
  labels,
  initialTopic = null,
  highlight = null,
  refresh
}: {
  topics: readonly AgentMemoryTopicGroup[]
  inbox: readonly AgentMemoryInboxEntry[]
  labels: ReadonlyMap<string, string>
  initialTopic?: string | null
  highlight?: string | null
  refresh: () => Promise<void>
}): React.JSX.Element {
  const t = useTranslate()
  const opener = useRef<HTMLElement | null>(null)
  const [open, setOpen] = useState<string | null>(initialTopic)
  // A topic the person named that has no fact yet: it is created by its first fact.
  const [named, setNamed] = useState<AgentMemoryTopicGroup | null>(null)
  const [kind, setKind] = useState('fact')
  const [chosen, setChosen] = useState<string | null>(null)
  const all = named && !topics.some((topic) => topic.id === named.id) ? [...topics, named] : topics
  const topic = all.find((entry) => entry.id === open) ?? null
  const destinations = all.filter((entry) => entry.id !== 'unsorted')
  const saveTo = chosen ?? topic?.id ?? 'profile'
  const kinds: MemoryComposerKind[] = [
    { id: 'fact', label: t('fleet.memoryPage.kindFact', 'Fact') },
    { id: 'rule', label: t('fleet.memoryPage.kindRule', 'Rule') },
    { id: 'prefers', label: t('fleet.memoryPage.kindPrefers', 'Prefers') }
  ]
  const show = (id: string | null, from?: HTMLElement): void => {
    opener.current = from ?? opener.current
    setOpen(id)
    setChosen(null)
  }
  const close = (): void => {
    show(null)
    opener.current?.focus()
  }
  const inSessions = topics.filter((entry) => entry.loads === 'always' && !entry.sensitive).length

  return (
    <>
      <header className="mb-4">
        <h1 className="text-[21px] font-semibold tracking-tight">
          {t('fleet.memoryPage.you', 'You')}
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          {t(
            'fleet.memoryPage.youExplain',
            'What your agents know about you. {{count}} topics are added to every new session; agents find the rest by searching.',
            { count: inSessions }
          )}
        </p>
      </header>
      <div className="flex flex-col gap-4">
        <MemoryInboxBanner
          entries={inbox}
          scopeKey="you"
          labels={labels}
          topics={topics}
          refresh={refresh}
        />
        <MemoryComposer
          scopeKey="you"
          label={t('fleet.memoryPage.tellYouLabel', 'Something every agent should know about you')}
          placeholder={t(
            'fleet.memoryPage.tellYou',
            'Something every agent should know about you, e.g. “Never push without asking”'
          )}
          kinds={kinds}
          kind={kind}
          onKind={setKind}
          topic={saveTo}
          topics={destinations}
          onTopic={setChosen}
          kindLabel={t('fleet.memoryPage.as', 'as')}
          refresh={refresh}
        />
        <div
          className={cn(
            'grid gap-4',
            topic && 'grid-cols-[minmax(0,1fr)_minmax(0,26rem)] @max-[60rem]/rail-page:grid-cols-1'
          )}
        >
          <div className={cn(topic && '@max-[60rem]/rail-page:hidden')}>
            <MemoryTopicCards
              topics={topics}
              open={open}
              onOpen={(id, from) => show(open === id ? null : id, from)}
              onNewTopic={(name) => {
                const id = agentMemoryTopicId(name)
                if (!id) {
                  return
                }
                setNamed({ id, name, about: '', loads: 'always', facts: [], updated: null })
                show(id)
              }}
            />
          </div>
          {topic ? (
            <div className="flex flex-col gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="hidden w-fit @max-[60rem]/rail-page:inline-flex"
                onClick={close}
              >
                <ArrowLeft className="size-3.5" />
                {t('fleet.memoryPage.allTopics', 'All topics')}
              </Button>
              <MemoryTopicColumn
                topic={topic}
                topics={topics}
                highlight={highlight}
                onClose={close}
                refresh={refresh}
              />
            </div>
          ) : null}
        </div>
      </div>
    </>
  )
}
