// Forca fork: one full-width card per background command above the message box, like the subagent
// cards. Each card shows its state, a live timer and its latest output line, and opens to the exact
// command and the end of its output, read live from the chat's host.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { useNow } from '@/lib/window-activity/use-now'
import { WorkerDockGlyph } from '@/components/native-chat/tools/tasks/dock/WorkerDockGlyph'
import { openWorkerDockCommandDetail } from '@/components/native-chat/tools/tasks/dock/worker-dock-command-detail'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { StructuredSessionBackgroundTasksView } from '../../../../shared/agent-session/view/structured-session-background-tasks-view'
import type { AgentSessionCommandDetailTuple } from '../../../../shared/agent-session/background-tasks/agent-session-command-details'
import {
  COMMAND_CARD_ENDED_SHOWN,
  commandCardElapsed,
  commandCardIsLive,
  commandCardSummary,
  commandCardsFrom,
  foldEndedCommandCards,
  mergeCommandCards,
  type CommandCardEntry,
  type CommandCardState
} from './command-cards-model'
import { useCommandOutput } from './use-command-output'
import { outcomeSentence, stateHint, stateWord } from './command-card-words'

export { commandCardsCoverDock } from './command-cards-model'

type CommandCardsProps = {
  sessionId: string
  target: RuntimeClientTarget
  backgroundTasks: StructuredSessionBackgroundTasksView
  isVisible: boolean
  /** The chat's own Stop for one task, drawn on its card while it runs. */
  stopSlot?: (taskId: string) => React.ReactNode
  /** For fixtures: cards drawn open. */
  openIds?: ReadonlySet<string>
}

const PRUNE_MS = 60_000

type KeptCards = {
  sessionId: string
  current: readonly CommandCardEntry[]
  dismissed: ReadonlySet<string>
  now: number
  entries: CommandCardEntry[]
}

/** The cards, and whether any show. */
export function useForcaCommandCards(props: CommandCardsProps): {
  shown: boolean
  node: React.ReactNode
} {
  const t = useTranslate()
  const { sessionId } = props
  // Everything the cards remember belongs to one chat. The pane can switch to another chat
  // (a new chat in the same tab) without remounting, so a different session starts empty.
  const [memory, setMemory] = useState<CardMemory>(() => emptyMemory(sessionId))
  const own = useMemo(
    () => (memory.sessionId === sessionId ? memory : emptyMemory(sessionId)),
    [memory, sessionId]
  )
  const current = useMemo(() => commandCardsFrom(props.backgroundTasks), [props.backgroundTasks])
  // The shared clock: ended cards leave after a while even when nothing else changes.
  const now = useNow(PRUNE_MS, props.isVisible)
  // The cards shown last time, so an ended command stays after it leaves the task list. Merged
  // again only when an input changes, and dropped when the chat changes.
  const [kept, setKept] = useState<KeptCards>(() => ({
    sessionId,
    current,
    dismissed: own.dismissed,
    now,
    entries: mergeCommandCards([], current, own.dismissed, now)
  }))
  let entries = kept.entries
  if (
    kept.sessionId !== sessionId ||
    kept.current !== current ||
    kept.dismissed !== own.dismissed ||
    kept.now !== now
  ) {
    entries = mergeCommandCards(
      kept.sessionId === sessionId ? kept.entries : [],
      current,
      own.dismissed,
      now
    )
    setKept({ sessionId, current, dismissed: own.dismissed, now, entries })
  }
  if (!props.isVisible || entries.length === 0) {
    return { shown: false, node: null }
  }
  const fold = foldEndedCommandCards(entries, own.showAll)
  const update = (change: (previous: CardMemory) => Partial<CardMemory>) =>
    setMemory((previous) => {
      const base = previous.sessionId === sessionId ? previous : emptyMemory(sessionId)
      return { ...base, ...change(base) }
    })
  const clearEnded = () =>
    update((previous) => ({
      dismissed: new Set([
        ...previous.dismissed,
        ...entries.filter((entry) => !commandCardIsLive(entry)).map((entry) => entry.id)
      ]),
      showAll: false
    }))
  return {
    shown: true,
    node: (
      <div
        data-forca-command-cards=""
        className="mx-auto w-full max-w-[calc(var(--chat-content-max-width)+var(--spacing)*6)] shrink-0 px-3 pt-2 sm:max-w-[calc(var(--chat-content-max-width)+var(--spacing)*8)] sm:px-4"
      >
        <ul className="scrollbar-sleek flex max-h-[30vh] flex-col gap-1.5 overflow-y-auto">
          {fold.shown.map((entry) => (
            <CommandCard
              key={entry.id}
              entry={entry}
              sessionId={sessionId}
              target={props.target}
              visible={props.isVisible}
              defaultOpen={props.openIds?.has(entry.id) ?? false}
              stop={props.stopSlot}
              onDismiss={() =>
                update((previous) => ({
                  dismissed: new Set(previous.dismissed).add(entry.id)
                }))
              }
            />
          ))}
        </ul>
        {fold.ended > COMMAND_CARD_ENDED_SHOWN ? (
          <div
            data-forca-command-cards-fold=""
            className="flex items-center justify-between gap-2 px-1 pt-1 text-xs text-muted-foreground"
          >
            <button
              type="button"
              aria-expanded={own.showAll}
              onClick={() => update((previous) => ({ showAll: !previous.showAll }))}
              className="rounded hover:text-foreground"
            >
              {own.showAll
                ? t('fleet.commandCards.showFewer', 'Show fewer ended commands')
                : t('fleet.commandCards.showMore', 'Show {{count}} more ended commands', {
                    count: fold.hidden
                  })}
            </button>
            <button type="button" onClick={clearEnded} className="rounded hover:text-foreground">
              {t('fleet.commandCards.clearEnded', 'Clear ended')}
            </button>
          </div>
        ) : null}
      </div>
    )
  }
}

type CardMemory = {
  sessionId: string
  /** Cards the person hid. */
  dismissed: ReadonlySet<string>
  /** The ended cards past the first few are drawn too. */
  showAll: boolean
}

function emptyMemory(sessionId: string): CardMemory {
  return { sessionId, dismissed: EMPTY_IDS, showAll: false }
}

const EMPTY_IDS: ReadonlySet<string> = new Set()

/** The cards on their own (fixtures and tests). */
export function ForcaCommandCards(props: CommandCardsProps) {
  return <>{useForcaCommandCards(props).node}</>
}

function CommandCard(props: {
  entry: CommandCardEntry
  sessionId: string
  target: RuntimeClientTarget
  visible: boolean
  defaultOpen: boolean
  stop?: (taskId: string) => React.ReactNode
  onDismiss: () => void
}) {
  const t = useTranslate()
  const { entry } = props
  const [open, setOpen] = useState(props.defaultOpen)
  const live = commandCardIsLive(entry)
  const output = useCommandOutput({
    target: props.target,
    taskId: entry.taskId,
    live,
    visible: props.visible,
    open
  })
  const summary = commandCardSummary(entry, output.text)
  const outcome = outcomeSentence(t, summary.exitCode)
  const bodyId = `forca-command-card-${entry.id}`
  return (
    <li
      data-forca-command-card={summary.state}
      className="rounded-lg border border-border bg-chat-canvas bg-[linear-gradient(var(--chat-composer-surface),var(--chat-composer-surface))] text-foreground"
    >
      <div className="flex items-start gap-2 px-3 py-2">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen((value) => !value)}
          title={
            open
              ? t('fleet.commandCards.hideDetails', 'Hide the command and its output')
              : t('fleet.commandCards.showDetails', 'Show the command and its output')
          }
          className="flex min-w-0 flex-1 items-start gap-2 text-left"
        >
          <StateDot state={summary.state} hint={stateHint(t, summary.state)} />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="flex min-w-0 items-baseline gap-1.5 text-[13px]">
              <span className="min-w-0 truncate font-medium">{entry.label}</span>
              <span
                title={stateHint(t, summary.state)}
                className="shrink-0 text-xs tabular-nums text-muted-foreground"
              >
                {stateWord(t, summary.state)}
                <Elapsed entry={entry} counting={live && props.visible} />
              </span>
            </span>
            {summary.line ? (
              <span className="truncate font-mono text-[11px] text-muted-foreground">
                {summary.line}
              </span>
            ) : outcome ? (
              <span className="truncate text-[11px] text-muted-foreground">{outcome}</span>
            ) : null}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              'mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform',
              open && 'rotate-180'
            )}
          />
        </button>
        {live ? (
          entry.taskId ? (
            <span className="shrink-0">{props.stop?.(entry.taskId)}</span>
          ) : null
        ) : (
          <button
            type="button"
            onClick={props.onDismiss}
            aria-label={t('fleet.commandCards.dismiss', 'Hide this card')}
            title={t('fleet.commandCards.dismiss', 'Hide this card')}
            className="mt-0.5 rounded text-muted-foreground hover:text-foreground"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        )}
      </div>
      {open ? (
        <div id={bodyId} className="flex flex-col gap-2 border-t border-border px-3 py-2 text-xs">
          <ExactCommand
            sessionId={props.sessionId}
            target={props.target}
            detail={entry.detail}
            label={t('fleet.commandCards.command', 'Command')}
          />
          <Section
            label={
              live
                ? t('fleet.commandCards.liveOutput', 'Live output')
                : t('fleet.commandCards.output', 'Output')
            }
          >
            <OutputBlock
              text={output.text}
              empty={
                output.missing
                  ? t(
                      'fleet.commandCards.noOutputFile',
                      'This agent does not share live output for background commands.'
                    )
                  : t('fleet.commandCards.noOutput', 'No output yet.')
              }
            />
          </Section>
          {!live && (outcome || summary.message) ? (
            <Section label={t('fleet.commandCards.result', 'Result')}>
              <p className="whitespace-pre-wrap break-words text-[12px]">
                {outcome ?? summary.message}
              </p>
            </Section>
          ) : null}
        </div>
      ) : null}
    </li>
  )
}

/** Leaf, so the 1s clock re-renders only the digits. */
function Elapsed({ entry, counting }: { entry: CommandCardEntry; counting: boolean }) {
  const now = useNow(1_000, counting)
  const text = commandCardElapsed(entry, now)
  return text ? <>{` · ${text}`}</> : null
}

/** The end of the output, kept scrolled to its newest line unless the reader scrolled up. */
function OutputBlock({ text, empty }: { text: string | null; empty: string }) {
  const box = useRef<HTMLPreElement>(null)
  const pinned = useRef(true)
  useLayoutEffect(() => {
    const element = box.current
    if (element && pinned.current) {
      element.scrollTop = element.scrollHeight
    }
  }, [text])
  if (!text) {
    return <p className="text-muted-foreground">{empty}</p>
  }
  return (
    <pre
      ref={box}
      onScroll={(event) => {
        const element = event.currentTarget
        pinned.current = element.scrollHeight - element.scrollTop - element.clientHeight < 8
      }}
      className="scrollbar-sleek max-h-64 overflow-auto whitespace-pre-wrap rounded-md border border-chat-code-border bg-chat-code-surface px-2 py-1.5 font-mono text-[11px] leading-relaxed text-chat-foreground [overflow-wrap:anywhere]"
    >
      {text}
    </pre>
  )
}

/** The exact command, asked of the host once when the card opens; nothing when it cannot say. */
function ExactCommand(props: {
  sessionId: string
  target: RuntimeClientTarget
  detail: AgentSessionCommandDetailTuple | null
  label: string
}) {
  const [text, setText] = useState<string | null>(null)
  const { sessionId, target, detail } = props
  useEffect(() => {
    if (!detail) {
      return
    }
    const opened = openWorkerDockCommandDetail({ sessionId, target, tuple: detail })
    if (!opened) {
      return
    }
    let cancelled = false
    void opened
      .read()
      .then((value) => {
        if (!cancelled && value !== null) {
          setText(value)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
      opened.close()
    }
  }, [sessionId, target, detail])
  if (!text) {
    return null
  }
  return (
    <Section label={props.label}>
      <code className="scrollbar-sleek block max-h-24 overflow-auto whitespace-pre-wrap break-all font-mono text-[11px]">
        <span aria-hidden="true" className="select-none text-muted-foreground">
          ${' '}
        </span>
        {text}
      </code>
    </Section>
  )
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

function StateDot({ state, hint }: { state: CommandCardState; hint: string }) {
  if (state === 'running') {
    // The chip's own running-command glyph.
    return (
      <span title={hint} className="mt-[3px] inline-flex shrink-0">
        <WorkerDockGlyph glyph="running" chip mark="terminal" />
      </span>
    )
  }
  return (
    <span
      aria-hidden="true"
      title={hint}
      className="mt-[5px] inline-flex size-3 shrink-0 items-center justify-center"
    >
      <span
        className={cn(
          'block size-2 rounded-full',
          state === 'waiting' && 'bg-status-warning',
          state === 'done' && 'bg-status-success',
          (state === 'failed' || state === 'stopped') && 'bg-destructive',
          state === 'ended' && 'border-[1.5px] border-muted-foreground'
        )}
      />
    </span>
  )
}
