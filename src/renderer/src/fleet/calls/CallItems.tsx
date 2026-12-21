// Forca fork (fleet/plans/calls.md, phase 2): a call's pulled-out items. Keep or drop each, fix its
// words, then Apply sends the kept ones out. Nothing leaves before Apply.
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import {
  CALL_ITEM_KIND_ORDER,
  type CallExtract,
  type CallItem,
  type CallItemKind,
  type CallItemTarget,
  callItemTarget
} from '../../../../shared/fleet/calls/call-items'
import {
  CALL_OWNER_YOU,
  type CallMeta,
  formatCallTime
} from '../../../../shared/fleet/calls/call-types'
import { callProjectSettings } from '../../../../shared/fleet/calls/calls-config'
import { navigateForcaUrl } from '../forca-url/navigate-forca-url'
import { callsClient } from './calls-client'

type Translate = ReturnType<typeof useTranslate>

function kindLabel(t: Translate, kind: CallItemKind): string {
  switch (kind) {
    case 'my-action':
      return t('fleet.calls.items.kind.myAction', 'My action items')
    case 'follow-up':
      return t('fleet.calls.items.kind.followUp', 'Follow-ups')
    case 'task-update':
      return t('fleet.calls.items.kind.taskUpdate', 'Task updates')
    case 'decision':
      return t('fleet.calls.items.kind.decision', 'Decisions')
    case 'others-action':
      return t('fleet.calls.items.kind.othersAction', "Others' action items")
    case 'question':
      return t('fleet.calls.items.kind.question', 'Open questions')
    case 'person':
      return t('fleet.calls.items.kind.person', 'People')
  }
}

function targetLabel(t: Translate, target: CallItemTarget, taskKey: string | null): string {
  switch (target) {
    case 'task':
      return t('fleet.calls.items.target.task', 'new task')
    case 'comment':
      return t('fleet.calls.items.target.comment', 'comment on {{key}}', { key: taskKey ?? '' })
    case 'decision':
      return t('fleet.calls.items.target.decision', 'decision file')
    case 'notes':
      return t('fleet.calls.items.target.notes', 'notes')
  }
}

function ItemRow({
  callId,
  item,
  target,
  onJump
}: {
  callId: string
  item: CallItem
  target: CallItemTarget
  onJump: (ms: number) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(item.text)
  useEffect(() => setDraft(item.text), [item.text])
  const locked = item.applied !== null
  const review = (next: 'kept' | 'dropped'): void => {
    void callsClient
      .review(callId, [{ itemId: item.id, review: item.review === next ? 'pending' : next }])
      .catch((cause: unknown) =>
        toast.error(cause instanceof Error ? cause.message : String(cause))
      )
  }
  const save = (): void => {
    setEditing(false)
    if (draft.trim() && draft.trim() !== item.text) {
      void callsClient.review(callId, [{ itemId: item.id, text: draft }])
    }
  }
  return (
    <li
      className={cn('flex gap-3 rounded-md px-2 py-2', item.review === 'dropped' && 'opacity-50')}
      data-testid="fleet-call-item"
      data-review={item.review}
    >
      <div className="flex shrink-0 flex-col gap-1 pt-0.5">
        <Button
          type="button"
          size="xs"
          variant={item.review === 'kept' ? 'default' : 'outline'}
          disabled={locked}
          onClick={() => review('kept')}
        >
          {t('fleet.calls.items.keep', 'Keep')}
        </Button>
        <Button
          type="button"
          size="xs"
          variant={item.review === 'dropped' ? 'secondary' : 'ghost'}
          disabled={locked}
          onClick={() => review('dropped')}
        >
          {t('fleet.calls.items.drop', 'Drop')}
        </Button>
      </div>
      <div className="min-w-0 flex-1">
        {editing ? (
          <Textarea
            value={draft}
            autoFocus
            onChange={(event) => setDraft(event.target.value)}
            onBlur={save}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                save()
              }
            }}
            className="min-h-14"
          />
        ) : (
          <button
            type="button"
            disabled={locked}
            onClick={() => setEditing(true)}
            className="w-full text-left text-sm leading-snug enabled:hover:underline enabled:hover:decoration-dotted"
          >
            {item.text}
          </button>
        )}
        <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          {item.owner ? <span>{item.owner}</span> : null}
          {item.due ? (
            <span>{t('fleet.calls.items.due', 'due {{day}}', { day: item.due })}</span>
          ) : null}
          {item.startMs !== null ? (
            <button
              type="button"
              className="hover:text-foreground"
              onClick={() => onJump(item.startMs ?? 0)}
            >
              {formatCallTime(item.startMs)}
            </button>
          ) : null}
          {item.applied ? (
            item.applied.target === 'task' || item.applied.target === 'comment' ? (
              <button
                type="button"
                className="text-foreground hover:underline"
                onClick={() => void navigateForcaUrl(`forca://tasks/${item.applied?.ref ?? ''}`)}
              >
                {t('fleet.calls.items.sentTo', 'sent to {{ref}}', { ref: item.applied.ref })}
              </button>
            ) : (
              <span className="text-foreground">
                {t('fleet.calls.items.sentTo', 'sent to {{ref}}', {
                  ref: targetLabel(t, item.applied.target, item.taskKey)
                })}
              </span>
            )
          ) : (
            <span>→ {targetLabel(t, target, item.taskKey)}</span>
          )}
        </div>
        {item.quote ? (
          <p className="mt-1 border-l-2 border-border pl-2 text-xs text-muted-foreground italic">
            {item.quote}
          </p>
        ) : null}
      </div>
    </li>
  )
}

export function CallItems({
  meta,
  onJump
}: {
  meta: CallMeta
  onJump: (ms: number) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [extract, setExtract] = useState<CallExtract | null | undefined>(undefined)
  const [busy, setBusy] = useState<'extract' | 'apply' | null>(null)
  const [settings, setSettings] = useState<Parameters<typeof callItemTarget>[1] | null>(null)

  useEffect(() => {
    let live = true
    const load = (): void => {
      void callsClient.items(meta.id).then((next) => live && setExtract(next))
    }
    load()
    const stop = window.api.fleet?.calls?.onChanged(load)
    return () => {
      live = false
      stop?.()
    }
  }, [meta.id])

  useEffect(() => {
    const forProject = meta.owner !== null && meta.owner !== CALL_OWNER_YOU
    if (!forProject || meta.owner === null) {
      setSettings({ forProject: false, othersAsTasks: false, decisionsToKnowledgeBase: false })
      return
    }
    const owner = meta.owner
    void callsClient.config().then((config) => {
      const project = callProjectSettings(config, owner)
      setSettings({
        forProject,
        othersAsTasks: project.othersItems === 'tasks',
        decisionsToKnowledgeBase: project.decisions === 'knowledge-base'
      })
    })
  }, [meta.owner])

  const groups = useMemo(
    () =>
      CALL_ITEM_KIND_ORDER.map((kind) => ({
        kind,
        items: extract?.items.filter((item) => item.kind === kind) ?? []
      })).filter((group) => group.items.length > 0),
    [extract]
  )

  const run = (what: 'extract' | 'apply'): void => {
    setBusy(what)
    const work =
      what === 'extract'
        ? callsClient.extract(meta.id).then(setExtract)
        : callsClient.apply(meta.id).then((result) => {
            setExtract(result.extract)
            toast(
              t('fleet.calls.items.applied', 'Items sent: {{count}}', { count: result.applied })
            )
          })
    void work
      .catch((cause: unknown) => {
        toast.error(cause instanceof Error ? cause.message : String(cause))
      })
      .finally(() => setBusy(null))
  }

  if (extract === undefined) {
    return <div className="flex-1" />
  }
  if (meta.owner === null) {
    return (
      <p className="px-6 py-6 text-sm text-muted-foreground">
        {t('fleet.calls.items.needOwner', 'Say which project this call is about (or You) first.')}
      </p>
    )
  }
  if (extract === null) {
    return (
      <div className="flex flex-col items-start gap-3 px-6 py-6">
        <p className="max-w-xl text-sm text-muted-foreground">
          {t(
            'fleet.calls.items.intro',
            'Claude reads the call and pulls out action items, task updates, decisions, open questions and people facts. Nothing is sent anywhere until you keep items and press Apply.'
          )}
        </p>
        <Button type="button" size="sm" disabled={busy !== null} onClick={() => run('extract')}>
          {busy === 'extract'
            ? t('fleet.calls.items.reading', 'Reading the call…')
            : t('fleet.calls.items.extract', 'Pull out items')}
        </Button>
      </div>
    )
  }

  const pending = extract.items.filter((item) => !item.applied && item.review === 'pending')
  const toApply = extract.items.filter((item) => !item.applied && item.review === 'kept').length
  return (
    <div className="flex min-h-0 flex-1 flex-col" data-testid="fleet-call-items">
      <div className="scrollbar-sleek min-h-0 flex-1 overflow-y-auto px-6 py-4">
        {extract.summary ? (
          <p className="mb-4 max-w-3xl text-sm leading-relaxed">{extract.summary}</p>
        ) : null}
        {groups.map((group) => (
          <section key={group.kind} className="mb-4">
            <h3 className="mb-1 text-xs font-medium text-muted-foreground">
              {kindLabel(t, group.kind)}
            </h3>
            <ul className="flex flex-col">
              {group.items.map((item) => (
                <ItemRow
                  key={item.id}
                  callId={meta.id}
                  item={item}
                  target={settings ? callItemTarget(item, settings) : 'notes'}
                  onJump={onJump}
                />
              ))}
            </ul>
          </section>
        ))}
        {extract.items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t('fleet.calls.items.none', 'Nothing to follow up in this call.')}
          </p>
        ) : null}
      </div>
      <footer className="flex items-center gap-2 border-t border-border px-6 py-3">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={pending.length === 0 || busy !== null}
          onClick={() =>
            void callsClient.review(
              meta.id,
              pending.map((item) => ({ itemId: item.id, review: 'kept' as const }))
            )
          }
        >
          {t('fleet.calls.items.keepRest', 'Keep the rest')}
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={toApply === 0 || busy !== null}
          onClick={() => run('apply')}
          data-testid="fleet-call-apply"
        >
          {busy === 'apply'
            ? t('fleet.calls.items.applying', 'Sending…')
            : toApply === 0
              ? t('fleet.calls.items.applyNone', 'Apply')
              : t('fleet.calls.items.apply', 'Apply {{count}} kept', { count: toApply })}
        </Button>
        <span className="ml-auto text-xs text-muted-foreground">
          {t('fleet.calls.items.by', 'Read by {{model}}', { model: extract.model })}
        </span>
      </footer>
    </div>
  )
}
