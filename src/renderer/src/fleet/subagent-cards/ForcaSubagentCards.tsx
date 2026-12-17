// Forca fork: one full-width card per subagent above the message box. Each card says in one line
// what the subagent is doing or found (written by Claude Haiku) and opens to show everything.
import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, PanelRightOpen, X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { installWindowVisibilityInterval } from '@/lib/window-activity/window-visibility-interval'
import { openNativeChatSubagent } from '@/components/native-chat/subagents/native-chat-open-subagent'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { StructuredAgentSubagentRoster } from '../../../../shared/agent-session/view/structured-agent-session-subagent-roster'
import type {
  NativeChatSubagentEntry,
  NativeChatSubagentState
} from '../../../../shared/native-chat/native-chat-types'
import { WorkerDockGlyph } from '@/components/native-chat/tools/tasks/dock/WorkerDockGlyph'
import { subagentToolLine, useSubagentSummary } from './use-subagent-summary'
import { subagentCardElapsed, subagentCardsShown, subagentCardTokens } from './subagent-cards-model'

const TICK_MS = 15_000

type SubagentCardsProps = {
  target: RuntimeClientTarget
  paneKey: string
  roster: StructuredAgentSubagentRoster | undefined
  isVisible: boolean
  /** The chat's own Stop for one subagent, drawn on its card while it runs. */
  stopSlot?: (agentId: string) => React.ReactNode
  /** For fixtures: cards drawn open. */
  openIds?: ReadonlySet<string>
}

/** The cards, and whether any show: while they do, the chat hides its "N running" chip. */
export function useForcaSubagentCards(props: SubagentCardsProps): {
  shown: boolean
  node: React.ReactNode
} {
  const [now, setNow] = useState(() => Date.now())
  const [dismissed, setDismissed] = useState<ReadonlySet<string>>(() => new Set())
  const hasAny = (props.roster?.size ?? 0) > 0
  useEffect(() => {
    if (!hasAny || !props.isVisible) {
      return
    }
    // The cards' ages move on at once, then every TICK_MS while the window shows.
    return installWindowVisibilityInterval({ run: () => setNow(Date.now()), intervalMs: TICK_MS })
  }, [hasAny, props.isVisible])
  const entries = useMemo(
    () =>
      subagentCardsShown(
        [...(props.roster?.values() ?? [])].map((item) => item.entry),
        dismissed,
        now
      ),
    [props.roster, dismissed, now]
  )
  if (!props.isVisible || entries.length === 0) {
    return { shown: false, node: null }
  }
  return {
    shown: true,
    node: (
      <div
        data-forca-subagent-cards=""
        className="mx-auto w-full max-w-[calc(var(--chat-content-max-width)+var(--spacing)*6)] shrink-0 px-3 pt-2 sm:max-w-[calc(var(--chat-content-max-width)+var(--spacing)*8)] sm:px-4"
      >
        <ul className="scrollbar-sleek flex max-h-[30vh] flex-col gap-1.5 overflow-y-auto">
          {entries.map((entry) => (
            <SubagentCard
              key={entry.id}
              entry={entry}
              target={props.target}
              paneKey={props.paneKey}
              now={now}
              defaultOpen={props.openIds?.has(entry.id) ?? false}
              stop={props.stopSlot}
              onDismiss={() => setDismissed((previous) => new Set(previous).add(entry.id))}
            />
          ))}
        </ul>
      </div>
    )
  }
}

/** The cards on their own (fixtures and tests). */
export function ForcaSubagentCards(props: SubagentCardsProps) {
  return <>{useForcaSubagentCards(props).node}</>
}

function SubagentCard(props: {
  entry: NativeChatSubagentEntry
  target: RuntimeClientTarget
  paneKey: string
  now: number
  defaultOpen: boolean
  stop?: (agentId: string) => React.ReactNode
  onDismiss: () => void
}) {
  const t = useTranslate()
  const { entry } = props
  const [open, setOpen] = useState(props.defaultOpen)
  const summary = useSubagentSummary(props.target, entry)
  const working = entry.state === 'working'
  const tool = working ? subagentToolLine(entry) : undefined
  const elapsed = subagentCardElapsed(entry, props.now)
  const message = entry.lastMessage?.trim() ?? ''
  const meta = [
    entry.agentType,
    entry.model,
    entry.effort,
    subagentCardTokens(entry.tokens)
  ].filter((part): part is string => Boolean(part))
  const bodyId = `forca-subagent-card-${entry.id}`
  return (
    <li
      data-forca-subagent-card={entry.state}
      className="rounded-lg border border-border bg-chat-canvas bg-[linear-gradient(var(--chat-composer-surface),var(--chat-composer-surface))] text-foreground"
    >
      <div className="flex items-start gap-2 px-3 py-2">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen((value) => !value)}
          className="flex min-w-0 flex-1 items-start gap-2 text-left"
        >
          <StateDot state={entry.state} />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="flex min-w-0 items-baseline gap-1.5 text-[13px]">
              <span className="min-w-0 truncate font-medium">{entry.label}</span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {stateWord(t, entry.state)}
                {elapsed ? ` · ${elapsed}` : ''}
              </span>
            </span>
            <SummaryLine
              text={summary.text}
              busy={summary.busy}
              fallback={tool ?? (message ? firstLine(message) : null)}
              t={t}
            />
          </span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              'mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform',
              open && 'rotate-180'
            )}
          />
        </button>
        {working || entry.state === 'idle' ? (
          <span className="shrink-0">{props.stop?.(entry.id)}</span>
        ) : (
          <button
            type="button"
            onClick={props.onDismiss}
            aria-label={t('fleet.subagentCards.dismiss', 'Hide this card')}
            className="mt-0.5 rounded text-muted-foreground hover:text-foreground"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        )}
      </div>
      {open ? (
        <div id={bodyId} className="flex flex-col gap-2 border-t border-border px-3 py-2 text-xs">
          {tool ? (
            <Section label={t('fleet.subagentCards.now', 'Running now')}>
              <code className="break-all font-mono text-[11px]">{tool}</code>
            </Section>
          ) : null}
          <Section
            label={
              working || entry.state === 'idle'
                ? t('fleet.subagentCards.latest', 'Latest message')
                : t('fleet.subagentCards.result', 'Result')
            }
          >
            {message ? (
              <p className="scrollbar-sleek max-h-64 overflow-y-auto whitespace-pre-wrap break-words text-[12px] leading-relaxed">
                {message}
              </p>
            ) : (
              <p className="text-muted-foreground">
                {t('fleet.subagentCards.noMessage', 'Nothing said yet.')}
              </p>
            )}
          </Section>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-muted-foreground">{meta.join(' · ')}</span>
            <button
              type="button"
              onClick={() => openNativeChatSubagent(props.paneKey, entry.id)}
              className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 hover:bg-accent"
            >
              <PanelRightOpen aria-hidden="true" className="size-3.5" />
              {t('fleet.subagentCards.open', 'Open full transcript')}
            </button>
          </div>
        </div>
      ) : null}
    </li>
  )
}

function SummaryLine(props: {
  text: string | null
  busy: boolean
  fallback: string | null
  t: ReturnType<typeof useTranslate>
}) {
  if (props.text) {
    return <span className="line-clamp-2 text-xs text-muted-foreground">{props.text}</span>
  }
  if (props.busy) {
    return (
      <span className="text-xs italic text-muted-foreground">
        {props.t('fleet.subagentCards.summarizing', 'Haiku is summarizing…')}
      </span>
    )
  }
  return props.fallback ? (
    <span className="truncate text-xs text-muted-foreground">{props.fallback}</span>
  ) : null
}

function Section(props: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {props.label}
      </span>
      {props.children}
    </div>
  )
}

function StateDot({ state }: { state: NativeChatSubagentState }) {
  if (state === 'working') {
    // The chip's own "work runs" dot grid.
    return (
      <span className="mt-[3px] inline-flex shrink-0">
        <WorkerDockGlyph glyph="running" chip />
      </span>
    )
  }
  return (
    <span
      aria-hidden="true"
      className="mt-[5px] inline-flex size-3 shrink-0 items-center justify-center"
    >
      <span
        className={cn(
          'block size-2 rounded-full',
          state === 'idle' && 'bg-status-warning',
          state === 'completed' && 'bg-status-success',
          (state === 'failed' || state === 'stopped') && 'bg-destructive',
          state === 'unverifiable' && 'border-[1.5px] border-muted-foreground'
        )}
      />
    </span>
  )
}

function stateWord(t: ReturnType<typeof useTranslate>, state: NativeChatSubagentState): string {
  switch (state) {
    case 'working':
      return t('fleet.subagentCards.working', 'Running')
    case 'idle':
      return t('fleet.subagentCards.idle', 'Waiting')
    case 'completed':
      return t('fleet.subagentCards.completed', 'Done')
    case 'failed':
      return t('fleet.subagentCards.failed', 'Failed')
    case 'stopped':
      return t('fleet.subagentCards.stopped', 'Stopped')
    case 'unverifiable':
      return t('fleet.subagentCards.unverifiable', 'Unknown')
  }
}

function firstLine(text: string): string {
  return (
    text
      .split('\n')
      .find((line) => line.trim())
      ?.trim() ?? ''
  )
}
