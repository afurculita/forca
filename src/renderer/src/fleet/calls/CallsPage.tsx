// Forca fork (fleet/plans/calls.md, phases 1 to 3): the Calls page. Every call Forca took in
// (Krisp, imported files), the inbox with project guesses, transcript search and the prep card.
import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { RailPage } from '@/components/rail-page/RailPage'
import { RailPageHeader } from '@/components/rail-page/RailPageHeader'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useClosePageHere } from '../forca-url/page-tab/page-tab-context'
import { CALL_FILE_EXTENSIONS } from '../../../../shared/fleet/calls/parse-call-file'
import { callsClient } from './calls-client'
import { closeCallsPage, selectCall, useCallsPage } from './calls-page-store'
import { CallDetail } from './CallDetail'
import { CallList, type CallFilter, filterCalls } from './CallList'
import { CallGuessBanner } from './CallGuessBanner'
import { CallSearchResults } from './CallSearch'
import { CallPrepNav, CallPrepPanel } from './CallPrep'
import { useCalls } from './use-calls'

export default function CallsPage(): React.JSX.Element {
  const t = useTranslate()
  const closeHere = useClosePageHere(closeCallsPage)
  const { calls, error } = useCalls()
  const selectedId = useCallsPage((state) => state.selectedId)
  const repos = useAppStoreFields(['repos'], (state) => state.repos)
  const projects = useMemo(
    () => repos.map((repo) => ({ id: repo.id, name: repo.displayName })),
    [repos]
  )
  const [filter, setFilter] = useState<CallFilter>('inbox')
  const [query, setQuery] = useState('')
  const [prepOwner, setPrepOwner] = useState<string | null>(null)
  const searching = query.trim().length > 0
  const fileInput = useRef<HTMLInputElement>(null)

  const inboxCount = calls ? filterCalls(calls, 'inbox').length : 0
  // Open on the inbox only when it has something; otherwise show every call.
  const effectiveFilter = filter === 'inbox' && calls && inboxCount === 0 ? 'all' : filter
  const shown = useMemo(
    () => (calls ? filterCalls(calls, effectiveFilter) : []),
    [calls, effectiveFilter]
  )
  const firstShownId = shown[0]?.id ?? null

  useEffect(() => {
    if (!selectedId && firstShownId) {
      selectCall(firstShownId)
    }
  }, [selectedId, firstShownId])

  const importFiles = async (files: FileList | null): Promise<void> => {
    for (const file of Array.from(files ?? [])) {
      try {
        const result = await callsClient.importFile(file.name, await file.text())
        selectCall(result.meta.id)
        toast(
          result.added
            ? t('fleet.calls.imported', 'Imported {{title}}', { title: result.meta.title })
            : t('fleet.calls.alreadyImported', 'Already here: {{title}}', {
                title: result.meta.title
              })
        )
      } catch (cause) {
        toast.error(cause instanceof Error ? cause.message : String(cause))
      }
    }
  }

  const checkKrisp = async (): Promise<void> => {
    try {
      const { krisp } = await callsClient.scan()
      toast(
        krisp.found
          ? t('fleet.calls.scanResult', '{{count}} new Krisp calls', { count: krisp.added.length })
          : t('fleet.calls.scanMissing', 'No Krisp folder at {{folder}}', { folder: krisp.folder })
      )
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : String(cause))
    }
  }

  const tabs: { id: CallFilter; label: string }[] = [
    { id: 'inbox', label: t('fleet.calls.filter.inbox', 'Needs a project') },
    { id: 'all', label: t('fleet.calls.filter.all', 'All') },
    { id: 'ignored', label: t('fleet.calls.filter.ignored', 'Ignored') },
    { id: 'prep', label: t('fleet.calls.filter.prep', 'Prep') }
  ]
  const selected = calls?.find((call) => call.id === selectedId)

  return (
    <RailPage as="main" className="outline-none" data-testid="fleet-calls-page">
      <RailPageHeader
        title={t('fleet.calls.title', 'Calls')}
        actions={
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => void checkKrisp()}>
              {t('fleet.calls.scan', 'Check Krisp')}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInput.current?.click()}
            >
              {t('fleet.calls.import', 'Import transcript…')}
            </Button>
            <input
              ref={fileInput}
              type="file"
              multiple
              hidden
              accept={CALL_FILE_EXTENSIONS.join(',')}
              onChange={(event) => {
                void importFiles(event.target.files)
                event.target.value = ''
              }}
            />
          </div>
        }
        close={{
          label: t('fleet.calls.close', 'Close'),
          tooltip: t('fleet.calls.close', 'Close'),
          onClose: closeHere
        }}
      />
      <div className="flex min-h-0 flex-1 border-t border-border">
        <nav className="flex w-80 shrink-0 flex-col border-r border-border">
          <div className="flex gap-1 px-3 pt-3 pb-2" role="tablist">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={effectiveFilter === tab.id}
                onClick={() => setFilter(tab.id)}
                className={cn(
                  'rounded-md px-2 py-1 text-xs text-muted-foreground hover:text-foreground',
                  effectiveFilter === tab.id && 'bg-accent text-foreground'
                )}
              >
                {tab.label}
                {tab.id === 'inbox' && inboxCount > 0 ? ` ${inboxCount}` : ''}
              </button>
            ))}
          </div>
          <div className="px-3 pb-2">
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('fleet.calls.search.placeholder', 'Search what was said')}
              aria-label={t('fleet.calls.search.label', 'Search calls')}
              data-testid="fleet-calls-search"
            />
          </div>
          <div className="scrollbar-sleek min-h-0 flex-1 overflow-y-auto px-2 pb-4">
            {searching ? <CallSearchResults query={query.trim()} /> : null}
            {!searching && effectiveFilter === 'prep' ? (
              <CallPrepNav projects={projects} owner={prepOwner} onPick={setPrepOwner} />
            ) : null}
            {!searching && effectiveFilter !== 'prep' ? (
              <>
                {error ? <p className="px-3 text-sm text-destructive">{error}</p> : null}
                {calls && shown.length === 0 ? (
                  <p className="px-3 py-2 text-sm text-muted-foreground">
                    {t(
                      'fleet.calls.empty',
                      'No calls yet. Krisp calls show up here by themselves, or import a transcript.'
                    )}
                  </p>
                ) : null}
                <CallList
                  calls={shown}
                  selectedId={selectedId}
                  projects={projects}
                  onSelect={selectCall}
                />
              </>
            ) : null}
          </div>
        </nav>
        {effectiveFilter === 'prep' && !searching ? (
          <CallPrepPanel
            owner={prepOwner}
            name={projects.find((project) => project.id === prepOwner)?.name ?? ''}
          />
        ) : selectedId ? (
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <CallGuessBanner call={selected} projects={projects} />
            <CallDetail key={selectedId} callId={selectedId} projects={projects} />
          </div>
        ) : (
          <div className="flex-1" />
        )}
      </div>
    </RailPage>
  )
}
