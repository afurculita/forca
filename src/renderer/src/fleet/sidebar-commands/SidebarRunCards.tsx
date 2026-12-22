// Forca fork: the quick commands that run or failed, above the sidebar's run bar
// (fleet/plans/sidebar-commands.md). One header line folds the whole list away; each run is one
// line with its dev server's port, and Restart, Stop or "Ask agent to fix" on hover. The list
// shows every run of the project, so a dev server started from one chat shows in all of them.
import React from 'react'
import { ChevronDown, Play, RotateCw, Sparkles, Square, X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { useNow } from '@/lib/window-activity/use-now'
import {
  commandRunElapsed,
  commandRunState,
  localUrlLabel,
  runListSummary,
  type CommandRun
} from './command-runs-model'
import { useCommandRuns } from './command-runs-store'
import {
  askAgentToFix,
  openRunUrl,
  restartRun,
  showRunTab,
  stopAllRuns,
  stopRun
} from './command-run-actions'
import { useDevApps } from './dev-apps-store'

const ICON_BUTTON =
  'grid size-5 shrink-0 place-items-center rounded text-muted-foreground hover:bg-foreground/10 hover:text-foreground'
const PORT_BUTTON =
  'shrink-0 rounded bg-foreground/[0.07] px-1.5 font-mono text-[10.5px] text-foreground/85 hover:bg-foreground/[0.14] hover:text-foreground'

export function SidebarRunCards(props: {
  runs: readonly CommandRun[]
  /** The workspace on screen: ports open here. */
  worktreeId: string
  /** How many dev apps are marked but not running; 0 hides "Start". */
  devAppsToStart: number
  onStartDevApps: () => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const { runs, worktreeId } = props
  const folded = useDevApps((state) => state.folded)
  const setFolded = useDevApps((state) => state.setFolded)
  const anyRunning = runs.some((run) => run.endedAt === null)
  const now = useNow(1000, anyRunning && !folded)
  if (runs.length === 0) {
    return null
  }
  const summary = runListSummary(runs)
  const parts = [
    summary.running > 0
      ? t('fleet.sidebarCommands.runningCount', '{{count}} running', { count: summary.running })
      : null,
    summary.failed > 0
      ? t('fleet.sidebarCommands.failedCount', '{{count}} failed', { count: summary.failed })
      : null
  ].filter((part): part is string => part !== null)
  const toggleLabel = folded
    ? t('fleet.sidebarCommands.showRuns', 'Show running commands')
    : t('fleet.sidebarCommands.hideRuns', 'Fold running commands')
  return (
    <section data-forca-sidebar-run-cards="" className="shrink-0 px-2 pt-1.5">
      <div className="group/runs flex h-7 items-center gap-1.5 rounded-md px-1.5 text-[11.5px] hover:bg-foreground/[0.04]">
        <button
          type="button"
          onClick={() => setFolded(!folded)}
          aria-expanded={!folded}
          aria-label={toggleLabel}
          title={toggleLabel}
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
        >
          <ChevronDown
            className={cn(
              'size-3 shrink-0 text-muted-foreground transition-transform',
              folded && '-rotate-90'
            )}
          />
          {summary.running > 0 ? (
            <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-amber-400" />
          ) : null}
          <span
            className={cn(
              'shrink-0 font-medium text-foreground/90',
              summary.running === 0 && summary.failed > 0 && 'text-red-300'
            )}
          >
            {parts.join(' · ')}
          </span>
          {folded && summary.ports.length > 0 ? (
            <span className="min-w-0 truncate font-mono text-[10.5px] text-muted-foreground">
              {summary.ports.join(' ')}
            </span>
          ) : null}
        </button>
        {props.devAppsToStart > 0 ? (
          <button
            type="button"
            onClick={props.onStartDevApps}
            title={t('fleet.sidebarCommands.startDevApps', 'Start dev apps')}
            className="inline-flex h-5 shrink-0 items-center gap-1 rounded px-1.5 text-[10.5px] text-muted-foreground hover:bg-foreground/10 hover:text-foreground"
          >
            <Play className="size-2.5" fill="currentColor" strokeWidth={0} />
            {t('fleet.sidebarCommands.startCount', 'Start {{count}}', {
              count: props.devAppsToStart
            })}
          </button>
        ) : null}
        {summary.running > 1 ? (
          <button
            type="button"
            onClick={() => stopAllRuns(runs)}
            aria-label={t('fleet.sidebarCommands.stopAll', 'Stop all')}
            title={t('fleet.sidebarCommands.stopAll', 'Stop all')}
            className={cn(
              ICON_BUTTON,
              'opacity-0 group-hover/runs:opacity-100 focus-visible:opacity-100'
            )}
          >
            <Square className="size-2" fill="currentColor" strokeWidth={0} />
          </button>
        ) : null}
      </div>
      {folded ? null : (
        <ul className="scrollbar-sleek flex max-h-[30vh] flex-col overflow-y-auto pb-1">
          {runs.map((run) => (
            <RunRow key={run.tabId} run={run} now={now} worktreeId={worktreeId} />
          ))}
        </ul>
      )}
    </section>
  )
}

function RunRow(props: { run: CommandRun; now: number; worktreeId: string }): React.JSX.Element {
  const t = useTranslate()
  const { run } = props
  const failed = commandRunState(run) === 'failed'
  const elapsed = commandRunElapsed(run, props.now)
  const meta =
    failed && run.exitCode !== null
      ? t('fleet.sidebarCommands.exitShort', 'exit {{code}}', { code: run.exitCode })
      : elapsed
  return (
    <li
      data-forca-sidebar-run-card={failed ? 'failed' : 'running'}
      title={run.lastLine || undefined}
      className="group/run flex h-7 items-center gap-1.5 rounded-md pl-2 pr-1 text-[12px] hover:bg-foreground/[0.05]"
    >
      {failed ? (
        <X className="size-3 shrink-0 text-red-400" strokeWidth={2.5} />
      ) : (
        <span
          aria-hidden
          className="size-2.5 shrink-0 animate-spin rounded-full border-[1.5px] border-amber-400/25 border-t-amber-400"
        />
      )}
      <button
        type="button"
        onClick={() => showRunTab(run)}
        title={t('fleet.sidebarCommands.showTab', 'Show its terminal')}
        className="min-w-0 flex-1 truncate text-left text-foreground/90 hover:text-foreground"
      >
        {run.label}
      </button>
      {!failed && run.localUrl ? (
        <button
          type="button"
          onClick={() => openRunUrl(run, props.worktreeId)}
          aria-label={t('fleet.sidebarCommands.open', 'Open {{where}}', {
            where: localUrlLabel(run.localUrl)
          })}
          title={t('fleet.sidebarCommands.open', 'Open {{where}}', { where: run.localUrl })}
          className={PORT_BUTTON}
        >
          {localUrlLabel(run.localUrl)}
        </button>
      ) : null}
      <span
        className={cn(
          'shrink-0 tabular-nums text-[10.5px] text-muted-foreground group-hover/run:hidden',
          failed && 'text-red-300/80'
        )}
      >
        {meta}
      </span>
      <span className="hidden shrink-0 items-center group-focus-within/run:flex group-hover/run:flex">
        {failed ? (
          <button
            type="button"
            onClick={() => void askAgentToFix(run)}
            aria-label={t('fleet.sidebarCommands.askToFix', 'Ask agent to fix')}
            title={t('fleet.sidebarCommands.askToFix', 'Ask agent to fix')}
            className={cn(ICON_BUTTON, 'text-orange-300')}
          >
            <Sparkles className="size-3" />
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => void restartRun(run)}
          aria-label={
            failed
              ? t('fleet.sidebarCommands.runAgain', 'Run again')
              : t('fleet.sidebarCommands.restart', 'Restart')
          }
          title={
            failed
              ? t('fleet.sidebarCommands.runAgain', 'Run again')
              : t('fleet.sidebarCommands.restart', 'Restart')
          }
          className={ICON_BUTTON}
        >
          <RotateCw className="size-3" />
        </button>
        {failed ? (
          <button
            type="button"
            onClick={() => useCommandRuns.getState().dismiss(run.tabId)}
            aria-label={t('fleet.sidebarCommands.dismiss', 'Hide this card')}
            title={t('fleet.sidebarCommands.dismiss', 'Hide this card')}
            className={ICON_BUTTON}
          >
            <X className="size-3" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => stopRun(run)}
            aria-label={t('fleet.sidebarCommands.stop', 'Stop')}
            title={t('fleet.sidebarCommands.stop', 'Stop')}
            className={cn(ICON_BUTTON, 'text-red-300 hover:bg-red-500/20 hover:text-red-200')}
          >
            <Square className="size-2" fill="currentColor" strokeWidth={0} />
          </button>
        )}
      </span>
    </li>
  )
}
