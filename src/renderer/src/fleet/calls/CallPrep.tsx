// Forca fork: the prep card (fleet/plans/calls.md, phase 3): what is still open from a project's
// earlier calls, and the next calendar events when a Google account is connected in Orca.
import { useEffect, useState } from 'react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import type {
  CallPrep,
  CallPrepItem,
  CallUpcomingResult
} from '../../../../shared/fleet/calls/call-find-types'
import { formatCallTime } from '../../../../shared/fleet/calls/call-types'
import { callsClient } from './calls-client'
import { openCallsPage } from './calls-page-store'
import type { OwnerChoice } from './call-labels'

type Loaded<T> = { key: string; value: T | null; error: string }

function errorText(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause)
}

function useUpcoming(): CallUpcomingResult | null {
  const [upcoming, setUpcoming] = useState<CallUpcomingResult | null>(null)
  useEffect(() => {
    let current = true
    callsClient
      .upcoming()
      .then((next) => current && setUpcoming(next))
      .catch(() => current && setUpcoming({ connected: false, events: [] }))
    return () => {
      current = false
    }
  }, [])
  return upcoming
}

function usePrep(owner: string | null): Loaded<CallPrep> {
  const [state, setState] = useState<Loaded<CallPrep>>({ key: '', value: null, error: '' })
  useEffect(() => {
    if (!owner) {
      return
    }
    let current = true
    callsClient
      .prep(owner)
      .then((value) => current && setState({ key: owner, value, error: '' }))
      .catch(
        (cause: unknown) =>
          current && setState({ key: owner, value: null, error: errorText(cause) })
      )
    return () => {
      current = false
    }
  }, [owner])
  return state.key === owner ? state : { key: '', value: null, error: '' }
}

/** Left side: the next events (with a calendar) and the projects to prep for. */
export function CallPrepNav({
  projects,
  owner,
  onPick
}: {
  projects: readonly OwnerChoice[]
  owner: string | null
  onPick: (owner: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const upcoming = useUpcoming()
  return (
    <div className="flex flex-col gap-3" data-testid="fleet-calls-prep-nav">
      {upcoming?.connected && upcoming.events.length > 0 ? (
        <section className="flex flex-col gap-0.5">
          <h3 className="px-3 text-xs font-medium text-muted-foreground">
            {t('fleet.calls.prep.next', 'Next 12 hours')}
          </h3>
          {upcoming.events.map((event) => (
            <button
              key={`${event.start}:${event.title}`}
              type="button"
              disabled={!event.owner}
              onClick={() => event.owner && onPick(event.owner)}
              className="flex flex-col rounded-md px-3 py-1.5 text-left text-sm hover:bg-accent/60 disabled:opacity-60"
            >
              <span className="truncate">{event.title}</span>
              <span className="text-xs text-muted-foreground">
                {event.start.slice(11, 16)}
                {event.owner
                  ? ` · ${projects.find((p) => p.id === event.owner)?.name ?? ''}`
                  : ` · ${t('fleet.calls.prep.noGuess', 'no project guess')}`}
              </span>
            </button>
          ))}
        </section>
      ) : null}
      {upcoming && !upcoming.connected ? (
        <p className="px-3 text-xs text-muted-foreground">
          {t(
            'fleet.calls.prep.noCalendar',
            'Connect a Google account in Orca to see your next events here.'
          )}
        </p>
      ) : null}
      <section className="flex flex-col gap-0.5">
        <h3 className="px-3 text-xs font-medium text-muted-foreground">
          {t('fleet.calls.prep.projects', 'Prep for a call about')}
        </h3>
        {projects.map((project) => (
          <button
            key={project.id}
            type="button"
            onClick={() => onPick(project.id)}
            className={cn(
              'rounded-md px-3 py-1.5 text-left text-sm hover:bg-accent/60',
              owner === project.id && 'bg-accent'
            )}
          >
            {project.name}
          </button>
        ))}
      </section>
    </div>
  )
}

function PrepLine({ item }: { item: CallPrepItem }): React.JSX.Element {
  return (
    <li className="flex flex-col gap-0.5 py-1">
      <span className="text-sm">
        {item.text}
        {item.owner ? <span className="text-muted-foreground"> · {item.owner}</span> : null}
      </span>
      <button
        type="button"
        onClick={() => openCallsPage(item.callId, item.startMs)}
        className="self-start text-xs text-muted-foreground hover:text-foreground"
      >
        {item.callTitle} · {item.callDay}
        {item.startMs === null ? '' : ` · ${formatCallTime(item.startMs)}`}
      </button>
    </li>
  )
}

/** Right side: what is still open for one project. */
export function CallPrepPanel({
  owner,
  name
}: {
  owner: string | null
  name: string
}): React.JSX.Element {
  const t = useTranslate()
  const { value: prep, error } = usePrep(owner)
  if (!owner) {
    return (
      <p className="flex-1 px-6 py-6 text-sm text-muted-foreground">
        {t('fleet.calls.prep.pick', 'Pick a project to see what is still open from its calls.')}
      </p>
    )
  }
  return (
    <div
      className="scrollbar-sleek min-h-0 flex-1 overflow-y-auto px-6 py-5"
      data-testid="fleet-calls-prep"
    >
      <h2 className="text-base font-semibold">
        {t('fleet.calls.prep.title', 'Before the next call about {{project}}', { project: name })}
      </h2>
      {error ? <p className="mt-2 text-sm text-destructive">{error}</p> : null}
      {prep && !prep.lastCall ? (
        <p className="mt-2 text-sm text-muted-foreground">
          {t('fleet.calls.prep.empty', 'No calls about it in the last 60 days.')}
        </p>
      ) : null}
      {prep?.lastCall ? (
        <>
          <p className="mt-1 text-xs text-muted-foreground">
            {t('fleet.calls.prep.last', 'Last call: {{title}}, {{day}}', {
              title: prep.lastCall.title,
              day: prep.lastCall.day
            })}
          </p>
          <h3 className="mt-4 text-xs font-medium text-muted-foreground">
            {t('fleet.calls.prep.open', 'Still open')}
          </h3>
          {prep.open.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t('fleet.calls.prep.nothingOpen', 'Nothing left open.')}
            </p>
          ) : (
            <ul>
              {prep.open.map((item) => (
                <PrepLine key={`${item.callId}:${item.kind}:${item.text}`} item={item} />
              ))}
            </ul>
          )}
          {prep.decisions.length > 0 ? (
            <>
              <h3 className="mt-4 text-xs font-medium text-muted-foreground">
                {t('fleet.calls.prep.decided', 'Decided lately')}
              </h3>
              <ul>
                {prep.decisions.map((item) => (
                  <PrepLine key={`${item.callId}:${item.text}`} item={item} />
                ))}
              </ul>
            </>
          ) : null}
        </>
      ) : null}
    </div>
  )
}
