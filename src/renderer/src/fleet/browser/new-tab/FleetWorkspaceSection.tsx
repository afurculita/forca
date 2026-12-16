import { useState } from 'react'
import { ArrowUpRight, ChevronRight, GitPullRequest } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { LinkedItemRow } from '@/components/browser-pane/new-tab/browser-new-tab-workspace-card'
import { BrowserNewTabRow } from '@/components/browser-pane/new-tab/browser-new-tab-row'
import type { BrowserNewTabServerContext } from '@/components/browser-pane/new-tab/BrowserNewTabPage'
import type { WorkspaceLinkedItemRow } from '@/components/sidebar/workspace-card/review/workspace-hover-attachments'
import { getProviderChecksOutcome } from '../../../../../shared/source-control/checks/provider-check-summary'
import { FleetServerRow } from './FleetServerRow'
import { StartDevServerRow } from '../dev-start/StartDevServerRow'
import { FleetRowWithActions, FleetNewTabSection, FOCUS_RING } from './new-tab-ui'
import { failingChecksUrl, type ProjectLinks } from './project-links'
import { providerName } from './project-links-line'

export function FleetWorkspaceSection({
  worktreeId,
  worktreePath,
  workspaceName,
  label,
  detail,
  servers: { servers, runtimeTarget, openInPlace },
  linkedItems,
  projectLinks,
  branch,
  agentLinks,
  onOpenUrl,
  onServerReady
}: {
  worktreeId: string
  worktreePath: string
  workspaceName: string
  label: string
  detail: string
  servers: BrowserNewTabServerContext
  linkedItems: WorkspaceLinkedItemRow[]
  projectLinks: ProjectLinks | null
  branch: string | null
  agentLinks?: React.ReactNode
  onOpenUrl: (url: string) => void
  /** Opens a started dev server's page while this New Tab page still shows (LOCAL-261). */
  onServerReady: (url: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [othersOpen, setOthersOpen] = useState(false)
  const own = runtimeTarget ? servers.own : []
  const others = runtimeTarget ? servers.others : []
  const reviews = linkedItems.filter((row) => row.item.type !== 'issue')
  const rest = linkedItems.filter((row) => row.item.type === 'issue')
  const serverRow = (server: (typeof own)[number], showOwner: boolean): React.ReactNode =>
    runtimeTarget ? (
      <FleetServerRow
        key={`${server.port.connectHost}:${server.port.port}`}
        worktreeId={worktreeId}
        server={server}
        runtimeTarget={runtimeTarget}
        openInPlace={openInPlace}
        showOwner={showOwner}
        onOpenUrl={onOpenUrl}
      />
    ) : null

  return (
    <FleetNewTabSection label={label} detail={detail}>
      <div className="flex flex-col gap-px">
        {own.length > 0 ? (
          own.map((server) => serverRow(server, false))
        ) : (
          // Start it from here when its command is known (LOCAL-261).
          <StartDevServerRow
            worktree={{ id: worktreeId, path: worktreePath, name: workspaceName }}
            onOpenUrl={onServerReady}
            fallback={
              <p className="px-3 py-1.5 text-xs text-muted-foreground">
                {t(
                  'fleet.browserNewTab.noServer',
                  'No dev server is running here. Start one in a terminal and it shows up in this list.'
                )}
              </p>
            }
          />
        )}
        {reviews.map((row) => (
          <ReviewRow key={row.key} row={row} onOpenUrl={onOpenUrl} />
        ))}
        {reviews.length === 0 && projectLinks?.createReviewUrl && branch ? (
          <BrowserNewTabRow
            icon={<GitPullRequest className="size-5 text-muted-foreground" />}
            title={t('fleet.browserNewTab.noReview', 'No pull request yet')}
            detail={t('fleet.browserNewTab.createReview', 'Create one for {{branch}} on {{host}}', {
              branch,
              host: providerName(projectLinks.provider)
            })}
            onOpen={() => onOpenUrl(projectLinks.createReviewUrl ?? '')}
          />
        ) : null}
        {rest.map((row) => (
          <LinkedItemRow key={row.key} row={row} onOpenUrl={onOpenUrl} />
        ))}
        {agentLinks}
      </div>
      {others.length > 0 ? (
        <>
          <button
            type="button"
            aria-expanded={othersOpen}
            onClick={() => setOthersOpen((open) => !open)}
            className={cn(
              'flex w-fit items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted-foreground hover:text-foreground',
              FOCUS_RING
            )}
          >
            {t('fleet.browserNewTab.runningElsewhere', '{{count}} running in other workspaces', {
              count: others.length
            })}
            <ChevronRight
              className={cn('size-3.5 transition-transform motion-reduce:transition-none', {
                'rotate-90': othersOpen
              })}
            />
          </button>
          {othersOpen ? (
            <div className="flex flex-col gap-px">
              {others.map((server) => serverRow(server, true))}
            </div>
          ) : null}
        </>
      ) : null}
    </FleetNewTabSection>
  )
}

/** Upstream's PR row, plus a link to the failing checks when the review has any. */
function ReviewRow({
  row,
  onOpenUrl
}: {
  row: WorkspaceLinkedItemRow
  onOpenUrl: (url: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const { live, url } = row
  const failing =
    live?.status && getProviderChecksOutcome(live.checksSummary, live.status) === 'failure'
  const link = <LinkedItemRow row={row} onOpenUrl={onOpenUrl} />
  if (!failing || !url) {
    return link
  }
  return (
    <FleetRowWithActions
      row={link}
      actions={
        <button
          type="button"
          onClick={() => onOpenUrl(failingChecksUrl(url, row.item.provider))}
          className={cn(
            'mr-14 inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-foreground',
            FOCUS_RING
          )}
        >
          {t('fleet.browserNewTab.failingCheck', 'Failing check')}
          <ArrowUpRight className="size-3.5" />
        </button>
      }
    />
  )
}
