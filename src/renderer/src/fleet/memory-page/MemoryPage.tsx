// Forca fork: the Memory page. Shelves on the left (You, each project); on the right a shelf's
// topics, one row each, or one topic's facts. Inbox and History sit in the header.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { History, Inbox } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { RailPage } from '@/components/rail-page/RailPage'
import { RailPageHeader } from '@/components/rail-page/RailPageHeader'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { BotMemoryHistory } from '@/components/settings/bots/BotMemoryHistory'
import { MemoryInboxList } from '@/components/settings/memory/MemoryInboxList'
import {
  memoryErrorMessage,
  memorySettingsRpc
} from '@/components/settings/memory/memory-settings-rpc'
import type { AgentMemoryOverview } from '../../../../shared/agent-memory/agent-memory-overview-types'
import { closeMemoryPage } from './memory-page-open'
import { memoryShelves } from './memory-page-shelves'
import { MemoryShelfNav } from './MemoryShelfNav'
import { MemoryTopicFacts } from './MemoryTopicFacts'
import { MemoryTopicRows } from './MemoryTopicRows'
import { useMemoryHistory } from './use-memory-history'

type Panel = 'memory' | 'inbox' | 'history'

export function MemoryPageBody({
  overview,
  refresh,
  initialTopic = null
}: {
  overview: AgentMemoryOverview
  refresh: () => Promise<void>
  /** A topic of You to open first (fixtures). */
  initialTopic?: string | null
}): React.JSX.Element {
  const t = useTranslate()
  const [shelfKey, setShelfKey] = useState('you')
  const [topicId, setTopicId] = useState<string | null>(initialTopic)
  const [panel, setPanel] = useState<Panel>('memory')
  const shelves = useMemo(() => memoryShelves(overview), [overview])
  const labels = useMemo(
    () => new Map(overview.scopes.map((scope) => [scope.key, scope.label])),
    [overview]
  )
  const history = useMemoryHistory(labels)
  const shelf = shelves.find((entry) => entry.key === shelfKey) ?? shelves[0]
  const topic = shelf?.topics.find((entry) => entry.id === topicId) ?? null
  const version = overview.scopes.map((entry) => entry.text).join('\n')

  const toggle = (next: Panel): void => setPanel((current) => (current === next ? 'memory' : next))
  const headerButton = (id: Panel, label: string, icon: React.ReactNode, count?: number) => (
    <Button
      variant="outline"
      size="sm"
      aria-pressed={panel === id}
      className={cn(panel === id && 'bg-accent text-accent-foreground')}
      onClick={() => toggle(id)}
    >
      {icon}
      {label}
      {count ? <span className="tabular-nums text-muted-foreground">{count}</span> : null}
    </Button>
  )

  return (
    <RailPage as="main" className="outline-none">
      <RailPageHeader
        title={t('fleet.memoryPage.title', 'Memory')}
        close={{
          label: t('fleet.memoryPage.close', 'Close'),
          tooltip: t('fleet.memoryPage.close', 'Close'),
          onClose: closeMemoryPage
        }}
        actions={
          <div className="flex items-center gap-1.5">
            {headerButton(
              'inbox',
              t('fleet.memoryPage.inbox', 'Inbox'),
              <Inbox className="size-3.5" />,
              overview.inbox.length
            )}
            {headerButton(
              'history',
              t('fleet.memoryPage.history', 'History'),
              <History className="size-3.5" />
            )}
          </div>
        }
      />
      <div className="flex min-h-0 flex-1 gap-6 overflow-hidden px-[var(--rail-page-gutter)] pt-2 pb-6">
        {panel === 'memory' ? (
          <MemoryShelfNav
            shelves={shelves}
            selected={shelf?.key ?? 'you'}
            onSelect={(key) => {
              setShelfKey(key)
              setTopicId(null)
            }}
          />
        ) : null}
        <div className="min-w-0 max-w-4xl flex-1 overflow-y-auto">
          {panel === 'inbox' ? (
            <MemoryInboxList entries={overview.inbox} labels={labels} onChanged={refresh} />
          ) : panel === 'history' ? (
            <BotMemoryHistory
              load={history.load}
              undo={history.undo}
              version={version}
              onChanged={refresh}
            />
          ) : shelf && topic ? (
            <MemoryTopicFacts
              shelf={shelf}
              topic={topic}
              onBack={() => setTopicId(null)}
              onChanged={refresh}
            />
          ) : shelf ? (
            <MemoryTopicRows topics={shelf.topics} onOpen={setTopicId} />
          ) : null}
        </div>
      </div>
    </RailPage>
  )
}

export default function MemoryPage(): React.JSX.Element {
  const t = useTranslate()
  const [overview, setOverview] = useState<AgentMemoryOverview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const refresh = useCallback(async () => {
    try {
      setOverview(await memorySettingsRpc.overview())
      setError(null)
    } catch (caught) {
      setError(memoryErrorMessage(caught))
    }
  }, [])
  useEffect(() => {
    void refresh()
  }, [refresh])
  if (!overview) {
    return (
      <RailPage as="main">
        <p className="p-6 text-sm text-muted-foreground">
          {error ?? t('settings.memory.loading', 'Reading the memory…')}
        </p>
      </RailPage>
    )
  }
  return <MemoryPageBody overview={overview} refresh={refresh} />
}
