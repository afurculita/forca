// Forca fork: the GitHub tab's Branches, Releases, Deployments and Security sections
// (fleet/plans/github-sidebar.md). Each hides when it has nothing to show.
import { GitBranch, Rocket, ShieldAlert, Tag } from 'lucide-react'
import { formatUiRelativeTime } from '@/i18n/relative-time-format'
import type { Translate } from '@/i18n/use-translate'
import type {
  GitHubAlertCounts,
  GitHubRepoDeployment,
  GitHubRepoRunStatus
} from '../../../../shared/fleet/github-repo/github-repo-types'
import type { GitHubRepoView } from './github-sidebar-store'
import { GitHubQuietRow, GitHubRow, GitHubSection } from './GitHubSidebarParts'

export type RepoSectionsProps = {
  view: GitHubRepoView
  status: GitHubRepoRunStatus
  open: (url: string) => void
  fold: (section: string) => { folded: boolean; onFold: (folded: boolean) => void }
  t: Translate
  locale: string
  now: number
}

function ago(iso: string | null, now: number, locale: string): string | undefined {
  const at = iso ? Date.parse(iso) : Number.NaN
  return Number.isFinite(at) ? formatUiRelativeTime(Math.min(0, at - now), locale) : undefined
}

/** Keeps a branch's slashes, which GitHub's compare page reads as part of the name. */
function refPath(name: string): string {
  return name.split('/').map(encodeURIComponent).join('/')
}

function ErrorRow({ message }: { message?: string }): React.JSX.Element | null {
  return message ? <GitHubQuietRow>{message}</GitHubQuietRow> : null
}

function BranchesSection({ view, status, open, fold, t, locale, now }: RepoSectionsProps) {
  const branches = view.entries.branches?.data
  const error = view.errors.branches?.message
  if (!error && !branches?.length) {
    return null
  }
  return (
    <GitHubSection
      id="branches"
      title={t('fleet.githubSidebar.branches', 'Branches')}
      all={{
        label: t('fleet.githubSidebar.all', 'All'),
        onClick: () => open(`${status.url}/branches`)
      }}
      {...fold('branches')}
    >
      {branches?.map((branch) => (
        <GitHubRow
          key={branch.name}
          testId={`branch-${branch.name}`}
          icon={<GitBranch size={14} className="text-muted-foreground" />}
          title={branch.name}
          meta={
            branch.ahead === null || branch.behind === null ? undefined : (
              <span className="tabular-nums">
                <span className="text-emerald-500">+{branch.ahead}</span>{' '}
                <span className="text-rose-500">−{branch.behind}</span>
              </span>
            )
          }
          detail={[
            branch.pullRequest === null ? null : `#${branch.pullRequest}`,
            ago(branch.committedAt, now, locale)
          ]
            .filter(Boolean)
            .join(' · ')}
          onClick={() =>
            open(
              branch.pullRequest === null
                ? `${status.url}/compare/${refPath(status.defaultBranch)}...${refPath(branch.name)}`
                : `${status.url}/pull/${branch.pullRequest}`
            )
          }
        />
      ))}
      <ErrorRow message={error} />
    </GitHubSection>
  )
}

function ReleasesSection({ view, status, open, fold, t, locale, now }: RepoSectionsProps) {
  const releases = view.entries.releases?.data
  const error = view.errors.releases?.message
  if (!error && !releases?.length) {
    return null
  }
  return (
    <GitHubSection
      id="releases"
      title={t('fleet.githubSidebar.releases', 'Releases')}
      all={{
        label: t('fleet.githubSidebar.all', 'All'),
        onClick: () => open(`${status.url}/releases`)
      }}
      {...fold('releases')}
    >
      {releases?.map((release) => (
        <GitHubRow
          key={release.tag}
          testId={`release-${release.tag}`}
          icon={<Tag size={14} className="text-muted-foreground" />}
          title={release.name || release.tag}
          meta={
            release.draft
              ? t('fleet.githubSidebar.draft', 'Draft')
              : release.prerelease
                ? t('fleet.githubSidebar.prerelease', 'Pre-release')
                : ago(release.publishedAt, now, locale)
          }
          detail={release.name && release.name !== release.tag ? release.tag : undefined}
          onClick={() => open(release.url)}
        />
      ))}
      <ErrorRow message={error} />
    </GitHubSection>
  )
}

function deploymentColor(state: string): string {
  switch (state) {
    case 'success':
    case 'active':
      return 'text-emerald-500'
    case 'failure':
    case 'error':
      return 'text-rose-500'
    case 'in_progress':
    case 'queued':
    case 'pending':
    case 'waiting':
      return 'text-amber-500'
    default:
      return 'text-muted-foreground'
  }
}

function deploymentState(state: string, t: Translate): string {
  switch (state) {
    case 'success':
    case 'active':
      return t('fleet.githubSidebar.deploy.success', 'Deployed')
    case 'failure':
    case 'error':
      return t('fleet.githubSidebar.deploy.failure', 'Failed')
    case 'in_progress':
      return t('fleet.githubSidebar.deploy.inProgress', 'Deploying')
    case 'queued':
    case 'pending':
    case 'waiting':
      return t('fleet.githubSidebar.deploy.waiting', 'Waiting')
    case 'inactive':
      return t('fleet.githubSidebar.deploy.inactive', 'Replaced')
    default:
      return state
  }
}

function deploymentUrl(deployment: GitHubRepoDeployment, repoUrl: string): string {
  return deployment.url ?? `${repoUrl}/deployments/${encodeURIComponent(deployment.environment)}`
}

function DeploymentsSection({ view, status, open, fold, t, locale, now }: RepoSectionsProps) {
  const deployments = view.entries.deployments?.data
  const error = view.errors.deployments?.message
  if (!error && !deployments?.length) {
    return null
  }
  return (
    <GitHubSection
      id="deployments"
      title={t('fleet.githubSidebar.deployments', 'Deployments')}
      all={{
        label: t('fleet.githubSidebar.all', 'All'),
        onClick: () => open(`${status.url}/deployments`)
      }}
      {...fold('deployments')}
    >
      {deployments?.map((deployment) => (
        <GitHubRow
          key={deployment.environment}
          testId={`deployment-${deployment.environment}`}
          icon={<Rocket size={14} className={deploymentColor(deployment.state)} />}
          title={deployment.environment}
          meta={ago(deployment.createdAt, now, locale)}
          detail={[deploymentState(deployment.state, t), deployment.commit]
            .filter(Boolean)
            .join(' · ')}
          onClick={() => open(deploymentUrl(deployment, status.url))}
        />
      ))}
      <ErrorRow message={error} />
    </GitHubSection>
  )
}

function alertTotal(counts: GitHubAlertCounts): number {
  return counts.critical + counts.high + counts.medium + counts.low
}

function severityText(counts: GitHubAlertCounts, t: Translate): string {
  const parts: [number, string][] = [
    [
      counts.critical,
      t('fleet.githubSidebar.severity.critical', '{{count}} critical', { count: counts.critical })
    ],
    [counts.high, t('fleet.githubSidebar.severity.high', '{{count}} high', { count: counts.high })],
    [
      counts.medium,
      t('fleet.githubSidebar.severity.medium', '{{count}} medium', { count: counts.medium })
    ],
    [counts.low, t('fleet.githubSidebar.severity.low', '{{count}} low', { count: counts.low })]
  ]
  return parts
    .filter(([count]) => count > 0)
    .map(([, text]) => text)
    .join(' · ')
}

function SecuritySection({ view, status, open, fold, t }: RepoSectionsProps) {
  const alerts = view.entries.alerts?.data
  const error = view.errors.alerts?.message
  const kinds = alerts
    ? [
        {
          id: 'dependabot',
          name: t('fleet.githubSidebar.dependabot', 'Dependabot'),
          counts: alerts.dependabot
        },
        {
          id: 'code-scanning',
          name: t('fleet.githubSidebar.codeScanning', 'Code scanning'),
          counts: alerts.codeScanning
        }
      ]
    : []
  const shown = kinds.flatMap((kind) =>
    kind.counts !== 'noAccess' && alertTotal(kind.counts) > 0
      ? [{ ...kind, counts: kind.counts }]
      : []
  )
  const noAccess = shown.length === 0 && kinds.some((kind) => kind.counts === 'noAccess')
  if (!error && !noAccess && shown.length === 0) {
    return null
  }
  const total = shown.reduce((sum, kind) => sum + alertTotal(kind.counts), 0)
  return (
    <GitHubSection
      id="security"
      title={t('fleet.githubSidebar.security', 'Security')}
      count={total > 0 ? String(total) : undefined}
      all={{
        label: t('fleet.githubSidebar.all', 'All'),
        onClick: () => open(`${status.url}/security`)
      }}
      {...fold('security')}
    >
      {shown.map((kind) => (
        <GitHubRow
          key={kind.id}
          testId={`alerts-${kind.id}`}
          icon={
            <ShieldAlert
              size={14}
              className={
                kind.counts.critical + kind.counts.high > 0 ? 'text-rose-500' : 'text-amber-500'
              }
            />
          }
          title={kind.name}
          meta={String(alertTotal(kind.counts))}
          detail={severityText(kind.counts, t)}
          onClick={() => open(`${status.url}/security/${kind.id}`)}
        />
      ))}
      {noAccess ? (
        <GitHubQuietRow>
          {t('fleet.githubSidebar.noAlertAccess', 'No access to alerts')}
        </GitHubQuietRow>
      ) : null}
      <ErrorRow message={error} />
    </GitHubSection>
  )
}

export function GitHubRepoSections(props: RepoSectionsProps): React.JSX.Element {
  return (
    <>
      <BranchesSection {...props} />
      <ReleasesSection {...props} />
      <DeploymentsSection {...props} />
      <SecuritySection {...props} />
    </>
  )
}
