// Forca fork: the right sidebar's GitHub tab (fleet/plans/github-sidebar.md). One scrolling list
// with sticky, foldable sections for the repo of the workspace on screen.
import { useEffect, useState } from 'react'
import {
  CircleCheck,
  CircleDot,
  CircleSlash,
  CircleX,
  Clock,
  GitPullRequest,
  Loader2,
  RefreshCw
} from 'lucide-react'
import { useIntlLocale, useTranslate, type Translate } from '@/i18n/use-translate'
import {
  formatUiNarrowDurationFromSeconds,
  formatUiRelativeTime
} from '@/i18n/relative-time-format'
import { appStoreActions } from '@/store/actions'
import { openLinkedUrlInWorkspaceBrowser } from '@/components/sidebar/workspace-card/details/worktree-card-linked-url-open'
import { cn } from '@/lib/class-names'
import type { GitHubRepoRun } from '../../../../shared/fleet/github-repo/github-repo-types'
import type { GitHubWorkItem } from '../../../../shared/github/work-items/work-item-types'
import { useGitHubSidebarRepo } from './github-sidebar-activity'
import {
  refreshGitHubRepo,
  repoKey,
  SECTION_ROWS,
  useGitHubRepoRefresh,
  type GitHubSidebarFetch
} from './github-sidebar-refresh'
import { setFolded, useRepoView, type WorkItemList } from './github-sidebar-store'
import { actOnRun, openRunLogs, startRunFix, type GitHubTabRepo } from './github-run-actions'
import { GitHubQuietRow, GitHubRow, GitHubRowAction, GitHubSection } from './GitHubSidebarParts'
import { GitHubRepoSections } from './GitHubSidebarRepoSections'

const NOW_TICK_MS = 10_000

/** A clock for "Updated 1 minute ago" and run times, so render stays pure. */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), NOW_TICK_MS)
    return () => clearInterval(id)
  }, [])
  return now
}

const FETCHES: readonly GitHubSidebarFetch[] = [
  'status',
  'prs',
  'issues',
  'branches',
  'releases',
  'deployments',
  'alerts'
]
const DAY_MS = 24 * 60 * 60_000

/** Running and queued first, then failures from the last day, then the newest success. */
export function pickRuns(runs: readonly GitHubRepoRun[], now = Date.now()): GitHubRepoRun[] {
  const active = runs.filter((run) => run.state === 'running' || run.state === 'queued')
  const failed = runs.filter(
    (run) => run.state === 'failure' && now - Date.parse(run.updatedAt) < DAY_MS
  )
  const success = runs.find((run) => run.state === 'success')
  return [...active, ...failed, ...(success ? [success] : [])].slice(0, SECTION_ROWS)
}

function RunIcon({ run }: { run: GitHubRepoRun }): React.JSX.Element {
  switch (run.state) {
    case 'running':
      return <Loader2 size={14} className="animate-spin text-amber-500" />
    case 'queued':
      return <Clock size={14} className="text-amber-500" />
    case 'failure':
      return <CircleX size={14} className="text-rose-500" />
    case 'success':
      return <CircleCheck size={14} className="text-emerald-500" />
    default:
      return <CircleSlash size={14} className="text-muted-foreground" />
  }
}

type RunButton = 'logs' | 'cancel' | 'rerun' | 'rerunFailed' | 'fix'

/** Running: Logs, Cancel. Failed: Logs, Rerun failed, Fix. Done: Logs, Rerun. */
export function runButtons(run: GitHubRepoRun): RunButton[] {
  if (run.state === 'running' || run.state === 'queued') {
    return ['logs', 'cancel']
  }
  return run.state === 'failure' ? ['logs', 'rerunFailed', 'fix'] : ['logs', 'rerun']
}

function RunActions({
  repo,
  slug,
  run,
  t
}: {
  repo: GitHubTabRepo
  slug: string
  run: GitHubRepoRun
  t: Translate
}): React.JSX.Element {
  const [busy, setBusy] = useState<RunButton | null>(null)
  const labels: Record<RunButton, string> = {
    logs: t('fleet.githubSidebar.logs', 'Logs'),
    cancel: t('fleet.githubSidebar.cancel', 'Cancel'),
    rerun: t('fleet.githubSidebar.rerun', 'Rerun'),
    rerunFailed: t('fleet.githubSidebar.rerunFailedJobs', 'Rerun failed'),
    fix: t('fleet.githubSidebar.fix', 'Fix')
  }
  const press = (button: RunButton): void => {
    setBusy(button)
    const done =
      button === 'logs'
        ? openRunLogs(repo, run)
        : button === 'fix'
          ? startRunFix(repo, slug, run)
          : actOnRun(repo, run, button)
    void done.finally(() => setBusy(null))
  }
  return (
    <>
      {runButtons(run).map((button) => (
        <GitHubRowAction
          key={button}
          label={labels[button]}
          busy={busy === button}
          disabled={busy !== null}
          onClick={() => press(button)}
        />
      ))}
    </>
  )
}

function seconds(fromIso: string | null, toMs: number): number {
  const from = fromIso ? Date.parse(fromIso) : Number.NaN
  return Number.isFinite(from) ? Math.max(0, Math.round((toMs - from) / 1000)) : 0
}

function runTime(run: GitHubRepoRun, locale: string, now: number): string {
  const active = run.state === 'running' || run.state === 'queued'
  return active
    ? formatUiNarrowDurationFromSeconds(seconds(run.startedAt, now), locale)
    : formatUiRelativeTime(Date.parse(run.updatedAt) - now, locale)
}

function checkDot(status: GitHubWorkItem['checksStatus']): React.JSX.Element | null {
  if (!status || status === 'neutral') {
    return null
  }
  const color =
    status === 'success' ? 'bg-emerald-500' : status === 'failure' ? 'bg-rose-500' : 'bg-amber-500'
  return <span className={cn('inline-block size-2 rounded-full', color)} />
}

function openWorkItem(item: GitHubWorkItem): void {
  appStoreActions.openTaskPage(
    { taskSource: 'github', preselectedRepoId: item.repoId, openGitHubWorkItem: item },
    { recordTasksInteraction: false }
  )
}

function WorkItemRows({
  list,
  forYouLabel,
  t
}: {
  list: WorkItemList
  forYouLabel: string
  t: Translate
}): React.JSX.Element {
  return (
    <>
      {list.items.map((item, index) => (
        <GitHubRow
          key={item.number}
          testId={`${item.type}-${item.number}`}
          icon={
            item.type === 'pr' ? (
              <GitPullRequest
                size={14}
                className={item.state === 'draft' ? 'text-muted-foreground' : 'text-emerald-500'}
              />
            ) : (
              <CircleDot size={14} className="text-emerald-500" />
            )
          }
          title={`#${item.number} ${item.title}`}
          meta={
            item.state === 'draft'
              ? t('fleet.githubSidebar.draft', 'Draft')
              : checkDot(item.checksStatus)
          }
          detail={[index < list.forYou ? forYouLabel : item.author, item.branchName]
            .filter(Boolean)
            .join(' · ')}
          onClick={() => openWorkItem(item)}
        />
      ))}
    </>
  )
}

export default function GitHubSidebarPanel(): React.JSX.Element {
  const t = useTranslate()
  const locale = useIntlLocale()
  const repo = useGitHubSidebarRepo()
  useGitHubRepoRefresh(repo, FETCHES)
  const key = repo ? repoKey(repo) : null
  const view = useRepoView(key)
  const [refreshing, setRefreshing] = useState(false)
  const now = useNow()

  if (!repo || !key) {
    return (
      <GitHubQuietRow>
        {t('fleet.githubSidebar.noWorkspace', 'Open a workspace to see its GitHub repo here.')}
      </GitHubQuietRow>
    )
  }
  if (view.noRepo) {
    return (
      <GitHubQuietRow>
        {t('fleet.githubSidebar.noRepo', 'This workspace has no GitHub repository.')}
      </GitHubQuietRow>
    )
  }

  const status = view.entries.status?.data
  const runs = pickRuns(view.entries.runs?.data ?? [], now)
  const prs = view.entries.prs?.data
  const issues = view.entries.issues?.data
  const updatedAt = Math.max(0, ...FETCHES.map((name) => view.entries[name]?.at ?? 0))
  const open = (url: string): void => void openLinkedUrlInWorkspaceBrowser(repo.worktreeId, url)
  const openTasks = (): void =>
    appStoreActions.openTaskPage(
      { taskSource: 'github', preselectedRepoId: repo.repoId },
      { recordTasksInteraction: false }
    )
  const fold = (section: string) => ({
    folded: view.folded[section] === true,
    onFold: (folded: boolean) => setFolded(key, section, folded)
  })
  const refresh = (): void => {
    setRefreshing(true)
    void refreshGitHubRepo(repo, FETCHES, true).finally(() => setRefreshing(false))
  }

  return (
    <div data-github-sidebar="" className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-2 px-3 pb-1.5 pt-2.5">
        {status ? (
          <button
            type="button"
            className="min-w-0 truncate text-[13px] font-semibold hover:underline"
            onClick={() => open(status.url)}
          >
            {status.slug}
          </button>
        ) : (
          <span className="text-[13px] text-muted-foreground">
            {t('fleet.githubSidebar.loading', 'Reading GitHub…')}
          </span>
        )}
        <span className="ml-auto shrink-0 text-[11px] text-muted-foreground/70">
          {updatedAt > 0
            ? t('fleet.githubSidebar.updated', 'Updated {{when}}', {
                when: formatUiRelativeTime(Math.min(0, updatedAt - now), locale)
              })
            : null}
        </span>
        <button
          type="button"
          className="shrink-0 rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
          aria-label={t('fleet.githubSidebar.refresh', 'Refresh')}
          title={t('fleet.githubSidebar.refresh', 'Refresh')}
          onClick={refresh}
        >
          <RefreshCw size={13} className={cn(refreshing && 'animate-spin')} />
        </button>
      </div>
      <div className="scrollbar-sleek min-h-0 flex-1 overflow-y-auto pb-3">
        <GitHubSection
          id="actions"
          title={t('fleet.githubSidebar.actions', 'Actions')}
          count={
            status && status.running > 0
              ? t('fleet.githubSidebar.running', '{{count}} running', { count: status.running })
              : undefined
          }
          all={
            status
              ? {
                  label: t('fleet.githubSidebar.all', 'All'),
                  onClick: () => open(`${status.url}/actions`)
                }
              : undefined
          }
          {...fold('actions')}
        >
          {runs.map((run) => (
            <GitHubRow
              key={run.id}
              testId={`run-${run.id}`}
              icon={<RunIcon run={run} />}
              title={run.workflow}
              meta={runTime(run, locale, now)}
              detail={[run.branch, run.title, run.actor].filter(Boolean).join(' · ')}
              actions={
                status ? <RunActions repo={repo} slug={status.slug} run={run} t={t} /> : undefined
              }
              onClick={() => open(run.url)}
            />
          ))}
          {runs.length === 0 && view.entries.runs ? (
            <GitHubQuietRow>{t('fleet.githubSidebar.noRuns', 'No recent runs.')}</GitHubQuietRow>
          ) : null}
          {view.errors.status ? (
            <GitHubQuietRow>{view.errors.status.message}</GitHubQuietRow>
          ) : null}
        </GitHubSection>
        {prs && prs.total === 0 ? null : (
          <GitHubSection
            id="prs"
            title={t('fleet.githubSidebar.pullRequests', 'Pull requests')}
            count={prs ? String(prs.total) : undefined}
            all={
              prs
                ? {
                    label: t('fleet.githubSidebar.allCount', 'All {{count}}', { count: prs.total }),
                    onClick: openTasks
                  }
                : undefined
            }
            {...fold('prs')}
          >
            {prs ? (
              <WorkItemRows
                list={prs}
                forYouLabel={t('fleet.githubSidebar.reviewRequested', 'review requested')}
                t={t}
              />
            ) : null}
            {view.errors.prs ? <GitHubQuietRow>{view.errors.prs.message}</GitHubQuietRow> : null}
          </GitHubSection>
        )}
        {issues && issues.total === 0 ? null : (
          <GitHubSection
            id="issues"
            title={t('fleet.githubSidebar.issues', 'Issues')}
            count={issues ? String(issues.total) : undefined}
            all={
              issues
                ? {
                    label: t('fleet.githubSidebar.allCount', 'All {{count}}', {
                      count: issues.total
                    }),
                    onClick: openTasks
                  }
                : undefined
            }
            {...fold('issues')}
          >
            {issues ? (
              <WorkItemRows
                list={issues}
                forYouLabel={t('fleet.githubSidebar.assignedToYou', 'assigned to you')}
                t={t}
              />
            ) : null}
            {view.errors.issues ? (
              <GitHubQuietRow>{view.errors.issues.message}</GitHubQuietRow>
            ) : null}
          </GitHubSection>
        )}
        {status ? (
          <GitHubRepoSections
            view={view}
            status={status}
            open={open}
            fold={fold}
            t={t}
            locale={locale}
            now={now}
          />
        ) : null}
      </div>
    </div>
  )
}
