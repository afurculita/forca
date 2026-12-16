// Forca fork: You on the Memory page: what every agent knows about the person. The waiting fact,
// an add box, and the topics as cards; a card opens its topic in a panel.
import { useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import type { AgentMemoryInboxEntry } from '../../../../shared/agent-memory/agent-memory-inbox'
import type { AgentMemoryTopicGroup } from '../../../../shared/agent-memory/agent-memory-topics'
import { MemoryComposer, type MemoryComposerKind } from './MemoryComposer'
import { MemoryInboxBanner } from './MemoryInboxBanner'
import { MemoryTopicCards } from './MemoryTopicCards'
import { MemoryTopicPanel } from './MemoryTopicPanel'

export function MemoryYouView({
  topics,
  inbox,
  initialTopic = null,
  onSeeInbox,
  refresh
}: {
  topics: readonly AgentMemoryTopicGroup[]
  inbox: readonly AgentMemoryInboxEntry[]
  initialTopic?: string | null
  onSeeInbox: () => void
  refresh: () => Promise<void>
}): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState<string | null>(initialTopic)
  const [kind, setKind] = useState('fact')
  const kinds: MemoryComposerKind[] = [
    { id: 'fact', label: t('fleet.memoryPage.kindFact', 'Fact'), topic: 'profile' },
    { id: 'rule', label: t('fleet.memoryPage.kindRule', 'Rule'), topic: 'rules' },
    { id: 'prefers', label: t('fleet.memoryPage.kindPrefers', 'Prefers'), topic: 'working-style' }
  ]
  const topic = topics.find((entry) => entry.id === open) ?? null
  const always = topics.filter((entry) => entry.loads === 'always' && !entry.sensitive).length
  return (
    <>
      <header className="mb-4">
        <h1 className="text-[21px] font-semibold tracking-tight">
          {t('fleet.memoryPage.you', 'You')}
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          {t(
            'fleet.memoryPage.youAbout',
            'What every agent knows about you. {{count}} topics load in every session; the rest are found by search.',
            { count: always }
          )}
        </p>
      </header>
      <div className="flex flex-col gap-4">
        <MemoryInboxBanner entries={inbox} onSeeAll={onSeeInbox} refresh={refresh} />
        <MemoryComposer
          scopeKey="you"
          placeholder={t(
            'fleet.memoryPage.tellYou',
            'Tell every agent something about you…  e.g. “Never push without asking”'
          )}
          kinds={kinds}
          kind={kind}
          onKind={setKind}
          topics={topics.filter((entry) => entry.id !== 'unsorted')}
          refresh={refresh}
        />
        <MemoryTopicCards topics={topics} onOpen={setOpen} />
      </div>
      {topic ? (
        <MemoryTopicPanel
          topic={topic}
          topics={topics}
          kinds={kinds}
          kind={kind}
          onKind={setKind}
          onClose={() => setOpen(null)}
          refresh={refresh}
        />
      ) : null}
    </>
  )
}
