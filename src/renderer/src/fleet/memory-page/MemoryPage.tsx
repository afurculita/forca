// Forca fork: the Memory page. One list on the left (search, You, projects, General notes, Inbox,
// History); on the right the chosen one. It opens on the project of the workspace in use.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { RailPage } from '@/components/rail-page/RailPage'
import { RailPageHeader } from '@/components/rail-page/RailPageHeader'
import { useTranslate } from '@/i18n/use-translate'
import { MemoryInboxList } from '@/components/settings/memory/MemoryInboxList'
import {
  memoryErrorMessage,
  memorySettingsRpc
} from '@/components/settings/memory/memory-settings-rpc'
import type { AgentMemoryOverview } from '../../../../shared/agent-memory/agent-memory-overview-types'
import type { AgentMemoryHistoryRowView } from '../../../../shared/agent-memory/agent-memory-overview-types'
import { closeMemoryPage, type MemoryPageTab, useMemoryPageTarget } from './memory-page-open'
import type { MemoryKnowledgeRpc } from './memory-page-rpc'
import { memoryShelves } from './memory-page-shelves'
import { MemoryHistoryView } from './MemoryHistoryView'
import { MemoryKnowledge } from './MemoryKnowledge'
import { MemoryNav, type MemoryView } from './MemoryNav'
import { MemoryProjectView } from './MemoryProjectView'
import { MemorySearchResults } from './MemorySearchResults'
import { MemoryYouView } from './MemoryYouView'

export function MemoryPageBody({
  overview,
  refresh,
  initialTopic = null,
  initialTab = 'memory',
  initialView,
  knowledgeRpc,
  historyLoad
}: {
  overview: AgentMemoryOverview
  refresh: () => Promise<void>
  /** A You topic to open first. */
  initialTopic?: string | null
  initialTab?: MemoryPageTab
  /** Fixtures: where to start. */
  initialView?: MemoryView
  /** Fixtures: the notes' and history's calls. */
  knowledgeRpc?: MemoryKnowledgeRpc
  historyLoad?: () => Promise<AgentMemoryHistoryRowView[]>
}): React.JSX.Element {
  const t = useTranslate()
  const [view, setView] = useState<MemoryView>(
    initialView ??
      (initialTab === 'knowledge'
        ? { kind: 'notes' }
        : { kind: 'shelf', key: overview.current ?? 'you', topic: initialTopic })
  )
  const [query, setQuery] = useState('')
  const shelves = useMemo(() => memoryShelves(overview), [overview])
  const labels = useMemo(
    () => new Map(overview.scopes.map((scope) => [scope.key, scope.label])),
    [overview]
  )
  const notes = overview.knowledge ?? []
  const version = overview.scopes.map((entry) => entry.text).join('\n')
  const go = (next: MemoryView): void => {
    setQuery('')
    setView(next)
  }
  const shelf =
    view.kind === 'shelf' ? (shelves.find((entry) => entry.key === view.key) ?? shelves[0]) : null

  const main = (): React.ReactNode => {
    if (query.trim()) {
      return (
        <MemorySearchResults query={query.trim()} shelves={shelves} notes={notes} onOpen={go} />
      )
    }
    switch (view.kind) {
      case 'notes':
        return (
          <MemoryKnowledge
            key={view.note ?? ''}
            rpc={knowledgeRpc}
            initialNote={view.note ?? null}
            refresh={refresh}
          />
        )
      case 'inbox':
        return (
          <>
            <h1 className="mb-4 text-[21px] font-semibold tracking-tight">
              {t('fleet.memoryPage.inbox', 'Inbox')}
            </h1>
            <MemoryInboxList entries={overview.inbox} labels={labels} onChanged={refresh} />
          </>
        )
      case 'history':
        return (
          <MemoryHistoryView
            labels={labels}
            version={version}
            refresh={refresh}
            {...(historyLoad ? { load: historyLoad } : {})}
          />
        )
      case 'shelf':
        if (!shelf) {
          return null
        }
        return shelf.kind === 'you' ? (
          <MemoryYouView
            key={`you:${view.topic ?? ''}`}
            topics={shelf.topics}
            inbox={overview.inbox}
            initialTopic={view.topic ?? null}
            onSeeInbox={() => go({ kind: 'inbox' })}
            refresh={refresh}
          />
        ) : (
          <MemoryProjectView
            key={shelf.key}
            shelf={shelf}
            current={shelf.key === overview.current}
            refresh={refresh}
          />
        )
    }
  }

  return (
    <RailPage as="main" className="outline-none">
      <RailPageHeader
        title={t('fleet.memoryPage.title', 'Memory')}
        close={{
          label: t('fleet.memoryPage.close', 'Close'),
          tooltip: t('fleet.memoryPage.close', 'Close'),
          onClose: closeMemoryPage
        }}
      />
      <div className="flex min-h-0 flex-1 overflow-hidden border-t border-border">
        <MemoryNav
          shelves={shelves}
          current={overview.current ?? null}
          notes={notes.length}
          inbox={overview.inbox.length}
          view={view}
          onView={go}
          query={query}
          onQuery={setQuery}
        />
        <section className="relative min-w-0 flex-1 overflow-y-auto px-7 pt-5 pb-8">
          <div className="max-w-5xl">{main()}</div>
        </section>
      </div>
    </RailPage>
  )
}

export default function MemoryPage(): React.JSX.Element {
  const t = useTranslate()
  const target = useMemoryPageTarget()
  const [loaded, setLoaded] = useState<{ seq: number; overview: AgentMemoryOverview } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const refresh = useCallback(async () => {
    try {
      const overview = await memorySettingsRpc.overview(target.workspaceId ?? undefined)
      setLoaded({ seq: target.seq, overview })
      setError(null)
    } catch (caught) {
      setError(memoryErrorMessage(caught))
    }
  }, [target])
  useEffect(() => {
    void refresh()
  }, [refresh])
  if (!loaded) {
    return (
      <RailPage as="main">
        <p className="p-6 text-sm text-muted-foreground">
          {error ?? t('settings.memory.loading', 'Reading the memory…')}
        </p>
      </RailPage>
    )
  }
  // A new opening (another project, or the notes) starts the page afresh.
  return (
    <MemoryPageBody
      key={loaded.seq}
      overview={loaded.overview}
      refresh={refresh}
      initialTab={target.tab}
    />
  )
}
