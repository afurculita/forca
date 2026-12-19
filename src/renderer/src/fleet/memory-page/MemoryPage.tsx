// Forca fork: the Memory page. One list on the left (search, You, projects, General notes, Inbox,
// History); on the right the chosen one. It opens on the project of the workspace in use.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { RailPage } from '@/components/rail-page/RailPage'
import { RailPageHeader } from '@/components/rail-page/RailPageHeader'
import { useTranslate } from '@/i18n/use-translate'
import {
  memoryErrorMessage,
  memorySettingsRpc
} from '@/components/settings/memory/memory-settings-rpc'
import type { AgentMemoryOverview } from '../../../../shared/agent-memory/agent-memory-overview-types'
import type { AgentMemoryHistoryRowView } from '../../../../shared/agent-memory/agent-memory-overview-types'
import {
  closeMemoryPage,
  type MemoryPageTab,
  type MemoryPageTarget,
  useMemoryPageTarget
} from './memory-page-open'
import { useClosePageHere, usePageTabAddress } from '../forca-url/page-tab/page-tab-context'
import { memoryViewLink } from './memory-page-link'
import type {
  MemoryImportRpc,
  MemoryKnowledgeRpc,
  MemoryProjectKnowledgeRpc
} from './memory-page-rpc'
import { memoryShelves } from './memory-page-shelves'
import { MemoryHistoryView } from './MemoryHistoryView'
import { MemoryInboxBanner } from './MemoryInboxBanner'
import { MemoryKnowledge } from './MemoryKnowledge'
import { MemoryImportView } from './MemoryImportView'
import { MemoryNav, type MemoryView } from './MemoryNav'
import { MemoryProjectView } from './MemoryProjectView'
import { MemorySearchResults } from './MemorySearchResults'
import { MemoryYouView } from './MemoryYouView'

export function MemoryPageBody({
  overview,
  refresh,
  error = null,
  initialTab = 'memory',
  initialView,
  initialQuery = '',
  knowledgeRpc,
  projectKnowledgeRpc,
  historyLoad,
  importRpc
}: {
  overview: AgentMemoryOverview
  refresh: () => Promise<void>
  /** Why the last refresh failed; the page keeps what it had and offers to try again. */
  error?: string | null
  initialTab?: MemoryPageTab
  /** Fixtures: where to start. */
  initialView?: MemoryView
  initialQuery?: string
  /** Fixtures: the notes' and history's calls. */
  knowledgeRpc?: MemoryKnowledgeRpc
  projectKnowledgeRpc?: MemoryProjectKnowledgeRpc
  historyLoad?: () => Promise<AgentMemoryHistoryRowView[]>
  importRpc?: MemoryImportRpc
}): React.JSX.Element {
  const t = useTranslate()
  const [view, setView] = useState<MemoryView>(
    initialView ??
      (initialTab === 'knowledge'
        ? { kind: 'notes' }
        : { kind: 'shelf', key: overview.current ?? 'you' })
  )
  const [query, setQuery] = useState(initialQuery)
  // The search a result was opened from, so the person can go back to it.
  const [fromSearch, setFromSearch] = useState<string | null>(null)
  const shelves = useMemo(() => memoryShelves(overview), [overview])
  const labels = useMemo(
    () => new Map(overview.scopes.map((scope) => [scope.key, scope.label])),
    [overview]
  )
  const notes = overview.knowledge ?? []
  const version = overview.scopes.map((entry) => entry.text).join('\n')
  const go = (next: MemoryView): void => {
    setQuery('')
    setFromSearch(null)
    setView(next)
  }
  const openResult = (next: MemoryView): void => {
    setFromSearch(query.trim())
    setQuery('')
    setView(next)
  }
  const synced = overview.sync.remote !== null
  const shelf =
    view.kind === 'shelf' ? (shelves.find((entry) => entry.key === view.key) ?? shelves[0]) : null

  const closeHere = useClosePageHere(closeMemoryPage)
  usePageTabAddress(memoryViewLink(view, overview.current ?? null))

  const main = (): React.ReactNode => {
    if (query.trim()) {
      return (
        <MemorySearchResults
          query={query.trim()}
          shelves={shelves}
          onOpen={openResult}
          {...(knowledgeRpc ? { rpc: knowledgeRpc } : {})}
        />
      )
    }
    switch (view.kind) {
      case 'notes':
        return (
          <MemoryKnowledge
            key={view.note ?? ''}
            rpc={knowledgeRpc}
            initialNote={view.note ?? null}
            synced={synced}
            refresh={refresh}
          />
        )
      case 'inbox':
        return (
          <>
            <h1 className="mb-4 text-[21px] font-semibold tracking-tight">
              {t('fleet.memoryPage.inbox', 'Inbox')}
            </h1>
            {overview.inbox.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t('fleet.memoryPage.inboxEmpty', 'Nothing is waiting for your OK.')}
              </p>
            ) : (
              <MemoryInboxBanner
                entries={overview.inbox}
                labels={labels}
                topics={overview.topics}
                refresh={refresh}
              />
            )}
          </>
        )
      case 'import':
        return (
          <MemoryImportView
            refresh={refresh}
            onOpenInbox={() => go({ kind: 'inbox' })}
            {...(importRpc ? { rpc: importRpc } : {})}
          />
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
            key={`you:${view.topic ?? ''}:${view.highlight ?? ''}`}
            topics={shelf.topics}
            inbox={overview.inbox}
            labels={labels}
            initialTopic={view.topic ?? null}
            highlight={view.highlight ?? null}
            refresh={refresh}
          />
        ) : (
          <MemoryProjectView
            key={shelf.key}
            shelf={shelf}
            current={shelf.key === overview.current}
            inbox={overview.inbox}
            labels={labels}
            topics={overview.topics}
            highlight={view.highlight ?? null}
            {...(projectKnowledgeRpc ? { knowledgeRpc: projectKnowledgeRpc } : {})}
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
          onClose: closeHere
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
          <div className="max-w-5xl">
            {error ? (
              <div
                role="alert"
                className="mb-4 flex items-center gap-3 rounded-lg border border-destructive/40 px-3 py-2 text-[13px] text-destructive"
              >
                <span className="min-w-0 flex-1">
                  {t('fleet.memoryPage.stale', 'Could not read the memory again: {{error}}', {
                    error
                  })}
                </span>
                <Button size="sm" variant="outline" onClick={() => void refresh()}>
                  {t('fleet.memoryPage.retry', 'Try again')}
                </Button>
              </div>
            ) : null}
            {fromSearch && !query ? (
              <Button
                size="sm"
                variant="ghost-muted"
                className="mb-3 -ml-2"
                onClick={() => {
                  setQuery(fromSearch)
                  setFromSearch(null)
                }}
              >
                <ArrowLeft className="size-3.5" />
                {t('fleet.memoryPage.backToResults', 'Back to results for “{{query}}”', {
                  query: fromSearch
                })}
              </Button>
            ) : null}
            {main()}
          </div>
        </section>
      </div>
    </RailPage>
  )
}

/** `target`: the project and tab a Memory page tab opens on (FOR-430); else the last opened. */
export default function MemoryPage({
  target: given
}: { target?: MemoryPageTarget } = {}): React.JSX.Element {
  const t = useTranslate()
  const opened = useMemoryPageTarget()
  const target = given ?? opened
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
      error={error}
      initialTab={target.tab}
    />
  )
}
