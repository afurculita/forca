// Forca fork: one call on the Calls page: who it belongs to, its speakers and its transcript.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/class-names'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { useTranslate } from '@/i18n/use-translate'
import {
  CALL_OWNER_YOU,
  type CallMeta,
  type CallTranscript,
  formatCallTime,
  listSpeakerLabels,
  speakerDisplayName
} from '../../../../shared/fleet/calls/call-types'
import { callsClient } from './calls-client'
import { callLength, callWhen, type OwnerChoice } from './call-labels'
import { CallItems } from './CallItems'
import { useCallsPage } from './calls-page-store'

const NO_OWNER = '__none__'

function SpeakerName({
  meta,
  label,
  lines
}: {
  meta: CallMeta
  label: string
  lines: number
}): React.JSX.Element {
  const t = useTranslate()
  const saved = meta.speakerNames[label] ?? ''
  const [draft, setDraft] = useState(saved)
  useEffect(() => setDraft(saved), [saved])
  const save = (): void => {
    if (draft.trim() !== saved) {
      void callsClient.update(meta.id, { speakerNames: { [label]: draft } })
    }
  }
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="w-24 shrink-0 truncate text-muted-foreground">{label}</span>
      <Input
        value={draft}
        placeholder={t('fleet.calls.speakers.placeholder', 'Real name')}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={save}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.currentTarget.blur()
          }
        }}
        className="h-7 max-w-56"
      />
      <span className="text-xs text-muted-foreground">
        {t('fleet.calls.speakers.lineCount', 'Lines: {{value}}', { value: lines })}
      </span>
    </label>
  )
}

export function CallDetail({
  callId,
  projects
}: {
  callId: string
  projects: readonly OwnerChoice[]
}): React.JSX.Element {
  const t = useTranslate()
  const [call, setCall] = useState<{ meta: CallMeta; transcript: CallTranscript } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<'transcript' | 'items'>('transcript')
  const [markedMs, setMarkedMs] = useState<number | null>(null)
  const transcriptRef = useRef<HTMLOListElement>(null)
  const focusMs = useCallsPage((state) => state.focusMs)
  const focusSeq = useCallsPage((state) => state.focusSeq)

  /** Shows the transcript at the last line that starts at or before the moment. */
  const jumpTo = useCallback((ms: number) => {
    setTab('transcript')
    setMarkedMs(ms)
  }, [])

  useEffect(() => {
    let live = true
    const load = (): void => {
      callsClient
        .show(callId)
        .then((next) => live && setCall(next))
        .catch(
          (cause: unknown) =>
            live && setError(cause instanceof Error ? cause.message : String(cause))
        )
    }
    load()
    const stop = window.api.fleet?.calls?.onChanged(load)
    return () => {
      live = false
      stop?.()
    }
  }, [callId])

  const speakers = useMemo(() => {
    if (!call) {
      return []
    }
    const counts = new Map<string, number>()
    for (const segment of call.transcript.segments) {
      counts.set(segment.speaker, (counts.get(segment.speaker) ?? 0) + 1)
    }
    return listSpeakerLabels(call.transcript).map((label) => ({
      label,
      lines: counts.get(label) ?? 0
    }))
  }, [call])

  // A transcript never reorders, so a line's place in it is a stable id.
  const rows = useMemo(() => {
    const segments = call?.transcript.segments ?? []
    return segments.map((segment, at) => ({
      key: `line-${at}`,
      segment,
      sameSpeaker: at > 0 && segments[at - 1].speaker === segment.speaker
    }))
  }, [call])

  // The line to mark: the last one that starts at or before the moment asked for.
  const markedStart = useMemo(() => {
    if (markedMs === null || !call) {
      return null
    }
    let found: number | null = null
    for (const segment of call.transcript.segments) {
      if (segment.startMs !== null && segment.startMs <= markedMs) {
        found = segment.startMs
      }
    }
    return found
  }, [call, markedMs])

  useEffect(() => {
    if (focusMs !== null) {
      jumpTo(focusMs)
    }
  }, [focusMs, focusSeq, jumpTo])

  useEffect(() => {
    if (tab === 'transcript' && markedStart !== null) {
      transcriptRef.current
        ?.querySelector(`[data-start-ms="${markedStart}"]`)
        ?.scrollIntoView({ block: 'center' })
    }
  }, [tab, markedStart])

  if (error) {
    return <p className="p-6 text-sm text-destructive">{error}</p>
  }
  if (!call) {
    return <div className="p-6" />
  }
  const { meta } = call
  const length = callLength(meta)
  const ignored = meta.state === 'ignored'
  return (
    <article className="flex min-h-0 flex-1 flex-col" data-testid="fleet-call-detail">
      <header className="flex flex-col gap-3 border-b border-border px-6 pt-5 pb-4">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold">{meta.title}</h2>
            <p className="text-xs text-muted-foreground">
              {callWhen(meta)}
              {length ? ` · ${length}` : ''}
              {' · '}
              {meta.source === 'krisp'
                ? t('fleet.calls.source.krisp', 'Krisp')
                : t('fleet.calls.source.file', 'Imported file')}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() =>
              void callsClient.update(meta.id, {
                state: ignored ? (meta.owner ? 'assigned' : 'new') : 'ignored'
              })
            }
          >
            {ignored ? t('fleet.calls.unignore', 'Bring back') : t('fleet.calls.ignore', 'Ignore')}
          </Button>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <span className="w-24 shrink-0 text-muted-foreground">
            {t('fleet.calls.owner.label', 'About')}
          </span>
          <Select
            value={meta.owner ?? NO_OWNER}
            onValueChange={(value) =>
              void callsClient.update(meta.id, { owner: value === NO_OWNER ? null : value })
            }
          >
            <SelectTrigger size="sm" className="w-64" data-testid="fleet-call-owner">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_OWNER}>
                {t('fleet.calls.owner.none', 'No project yet')}
              </SelectItem>
              <SelectItem value={CALL_OWNER_YOU}>
                {t('fleet.calls.owner.youLong', 'You (not a project)')}
              </SelectItem>
              {projects.map((project) => (
                <SelectItem key={project.id} value={project.id}>
                  {project.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        {speakers.some((speaker) => speaker.label) ? (
          <div className="flex flex-col gap-1.5">
            {speakers
              .filter((speaker) => speaker.label)
              .map((speaker) => (
                <SpeakerName
                  key={speaker.label}
                  meta={meta}
                  label={speaker.label}
                  lines={speaker.lines}
                />
              ))}
          </div>
        ) : null}
        <div className="flex gap-1" role="tablist">
          {(
            [
              ['transcript', t('fleet.calls.tab.transcript', 'Transcript')],
              ['items', t('fleet.calls.tab.items', 'Items')]
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={cn(
                'rounded-md px-2 py-1 text-xs text-muted-foreground hover:text-foreground',
                tab === id && 'bg-accent text-foreground'
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </header>
      {tab === 'items' ? <CallItems meta={meta} onJump={jumpTo} /> : null}
      <ol
        ref={transcriptRef}
        hidden={tab !== 'transcript'}
        className="scrollbar-sleek min-h-0 flex-1 overflow-y-auto px-6 py-4"
        data-testid="fleet-call-transcript"
      >
        {rows.map(({ key, segment, sameSpeaker }) => (
          <li
            key={key}
            data-start-ms={segment.startMs ?? undefined}
            className={cn(
              sameSpeaker ? 'pt-1' : 'pt-3',
              segment.startMs !== null && segment.startMs === markedStart && 'rounded-sm bg-accent'
            )}
          >
            {sameSpeaker ? null : (
              <div className="text-xs font-medium">
                {segment.speaker ? speakerDisplayName(meta, segment.speaker) : null}
              </div>
            )}
            <div className="flex gap-3 text-sm leading-relaxed">
              <span className="w-12 shrink-0 pt-0.5 text-right font-mono text-[11px] text-muted-foreground tabular-nums">
                {segment.startMs === null ? '' : formatCallTime(segment.startMs)}
              </span>
              <span className="min-w-0 select-text">{segment.text}</span>
            </div>
          </li>
        ))}
      </ol>
    </article>
  )
}
