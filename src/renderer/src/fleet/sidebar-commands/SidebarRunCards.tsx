// Forca fork: a card for each quick command that is running or failed, above the sidebar's run bar
// (fleet/plans/sidebar-commands.md). Running cards show the live line and a dev server's address;
// failed cards offer to hand the error to the room's agent.
import React from 'react'
import { ExternalLink, RotateCw, Sparkles, Square, X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { useNow } from '@/lib/window-activity/use-now'
import {
  commandRunElapsed,
  commandRunState,
  localUrlLabel,
  type CommandRun
} from './command-runs-model'
import { useCommandRuns } from './command-runs-store'
import { askAgentToFix, openRunUrl, restartRun, showRunTab, stopRun } from './command-run-actions'

const CARD_BUTTON =
  'inline-flex h-6 items-center gap-1 rounded-md bg-foreground/[0.07] px-2 text-[11px] text-foreground/85 hover:bg-foreground/[0.12] hover:text-foreground'

export function SidebarRunCards({
  runs
}: {
  runs: readonly CommandRun[]
}): React.JSX.Element | null {
  const anyRunning = runs.some((run) => run.endedAt === null)
  const now = useNow(1000, anyRunning)
  if (runs.length === 0) {
    return null
  }
  return (
    <ul
      data-forca-sidebar-run-cards=""
      className="scrollbar-sleek flex max-h-[45%] shrink-0 flex-col gap-1.5 overflow-y-auto px-2 pb-1.5"
    >
      {runs.map((run) => (
        <RunCard key={run.tabId} run={run} now={now} />
      ))}
    </ul>
  )
}

function RunCard({ run, now }: { run: CommandRun; now: number }): React.JSX.Element {
  const t = useTranslate()
  const state = commandRunState(run)
  const failed = state === 'failed'
  const elapsed = commandRunElapsed(run, now)
  const meta = failed
    ? run.exitCode === null
      ? elapsed
      : t('fleet.sidebarCommands.exitMeta', 'exit {{code}} · {{elapsed}}', {
          code: run.exitCode,
          elapsed
        })
    : elapsed
  return (
    <li
      data-forca-sidebar-run-card={state}
      className={cn(
        'group/run rounded-[10px] border bg-foreground/[0.035] px-2.5 py-2 text-[12px] animate-in fade-in slide-in-from-bottom-1 duration-200',
        failed ? 'border-red-400/35' : 'border-amber-400/35'
      )}
    >
      <div className="flex items-center gap-2">
        {failed ? (
          <X className="size-3.5 shrink-0 text-red-400" strokeWidth={2.5} />
        ) : (
          <span
            aria-hidden
            className="size-3 shrink-0 animate-spin rounded-full border-2 border-amber-400/25 border-t-amber-400"
          />
        )}
        <button
          type="button"
          onClick={() => showRunTab(run)}
          title={t('fleet.sidebarCommands.showTab', 'Show its terminal')}
          className="min-w-0 flex-1 truncate text-left font-medium text-foreground hover:underline"
        >
          {run.label}
        </button>
        <span className="shrink-0 tabular-nums text-[11px] text-muted-foreground">{meta}</span>
        {failed ? null : (
          <button
            type="button"
            onClick={() => stopRun(run)}
            aria-label={t('fleet.sidebarCommands.stop', 'Stop')}
            title={t('fleet.sidebarCommands.stop', 'Stop')}
            className="-mr-1 grid size-5 shrink-0 place-items-center rounded-md bg-red-500/15 text-red-300 hover:bg-red-500/30"
          >
            <Square className="size-2" fill="currentColor" strokeWidth={0} />
          </button>
        )}
        {failed ? (
          <button
            type="button"
            onClick={() => useCommandRuns.getState().dismiss(run.tabId)}
            aria-label={t('fleet.sidebarCommands.dismiss', 'Hide this card')}
            className="-mr-1 grid size-5 place-items-center rounded text-muted-foreground opacity-0 hover:bg-foreground/10 hover:text-foreground group-hover/run:opacity-100 focus-visible:opacity-100"
          >
            <X className="size-3" />
          </button>
        ) : null}
      </div>
      {run.lastLine ? (
        <button
          type="button"
          onClick={() => showRunTab(run)}
          className="mt-1.5 block w-full truncate rounded-md bg-black/25 px-2 py-1 text-left font-mono text-[10.5px] text-muted-foreground hover:text-foreground"
        >
          {run.lastLine}
        </button>
      ) : null}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {failed ? (
          <>
            <button
              type="button"
              onClick={() => void askAgentToFix(run)}
              className={cn(CARD_BUTTON, 'bg-orange-500/15 text-orange-300 hover:bg-orange-500/25')}
            >
              <Sparkles className="size-3" />
              {t('fleet.sidebarCommands.askToFix', 'Ask agent to fix')}
            </button>
            <button type="button" onClick={() => void restartRun(run)} className={CARD_BUTTON}>
              <RotateCw className="size-3" />
              {t('fleet.sidebarCommands.runAgain', 'Run again')}
            </button>
          </>
        ) : (
          <>
            {run.localUrl ? (
              <button
                type="button"
                onClick={() => openRunUrl(run)}
                title={run.localUrl}
                className={CARD_BUTTON}
              >
                <ExternalLink className="size-3" />
                {t('fleet.sidebarCommands.open', 'Open {{where}}', {
                  where: localUrlLabel(run.localUrl)
                })}
              </button>
            ) : null}
            <button type="button" onClick={() => void restartRun(run)} className={CARD_BUTTON}>
              <RotateCw className="size-3" />
              {t('fleet.sidebarCommands.restart', 'Restart')}
            </button>
          </>
        )}
      </div>
    </li>
  )
}
