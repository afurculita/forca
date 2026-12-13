import { useMemo } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store/index'
import {
  historyHost,
  prepareBrowserHistoryEntries,
  rankBrowserTopSites
} from '@/lib/browser/history/browser-history-match'
import { resolveWorktreeDisplayName } from '@/lib/workspace/display/worktree-default-display-name'
import type {
  BrowserNewTabImportTarget,
  BrowserNewTabServerContext
} from '@/components/browser-pane/new-tab/BrowserNewTabPage'
import { BrowserImportHintButton } from '@/components/browser-pane/assemble-chrome/profile-routing/BrowserImportHintButton'
import type { WorkspaceLinkedItemRow } from '@/components/sidebar/workspace-card/review/workspace-hover-attachments'
import { isFolderRepo } from '../../../../../shared/repository/repo-kind'
import type { Repo } from '../../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../../shared/worktree/types'
import { FirstRunHero } from './FirstRunHero'
import { FleetWorkspaceSection } from './FleetWorkspaceSection'
import { OtherTabsSection } from './OtherTabsSection'
import { PinnedSection } from './PinnedSection'
import { SuggestedSection } from './SuggestedSection'
import { fleetProjectScopeKey } from './new-tab-scope'
import { buildProjectLinks, shortBranchName } from './project-links'
import { isPinned, visiblePins } from './pins-model'
import { useFleetPins } from './pins-store'

const SUGGESTED_TILES = 8

/**
 * Forca's New Tab page for a workspace: upstream's workspace rows and Suggested tiles, plus pins,
 * project links, tabs in other workspaces and recently closed tabs.
 */
export function FleetBrowserNewTabLayout({
  worktree,
  repo,
  linkedItems,
  servers,
  onOpenUrl,
  importTarget
}: {
  worktree: Worktree
  repo: Repo | undefined
  linkedItems: WorkspaceLinkedItemRow[]
  servers: BrowserNewTabServerContext
  onOpenUrl: (url: string) => void
  importTarget?: BrowserNewTabImportTarget
}): React.JSX.Element {
  const t = useTranslate()
  const scope = fleetProjectScopeKey(worktree.id)
  const isFolder = repo ? isFolderRepo(repo) : false
  const branch = isFolder ? null : shortBranchName(worktree.branch)
  const remoteUrl = repo?.gitRemoteIdentity?.remoteUrl
  const projectLinks = useMemo(
    () =>
      isFolder
        ? null
        : buildProjectLinks({ remoteUrl, branch, isDefaultBranch: worktree.isMainWorktree }),
    [isFolder, remoteUrl, branch, worktree.isMainWorktree]
  )
  const history = useAppStore((s) => s.browserUrlHistory)
  const allPins = useFleetPins((s) => s.pins)
  const sshLabel = useAppStore((s) =>
    repo?.connectionId ? (s.sshTargetLabels.get(repo.connectionId) ?? repo.connectionId) : null
  )
  const suggested = useMemo(
    () =>
      rankBrowserTopSites({
        prepared: prepareBrowserHistoryEntries(history),
        limit: SUGGESTED_TILES * 2
      })
        .filter((entry) => !isPinned(allPins, scope, entry.url))
        .slice(0, SUGGESTED_TILES),
    [history, allPins, scope]
  )
  const faviconFor = useMemo(() => {
    const byHost = new Map<string, string>()
    for (const entry of history) {
      const host = historyHost(entry.url)
      if (entry.faviconUrl && !byHost.has(host)) {
        byHost.set(host, entry.faviconUrl)
      }
    }
    return (url: string): string | null => byHost.get(historyHost(url)) ?? null
  }, [history])

  const workspaceName = resolveWorktreeDisplayName(worktree)
  const projectName = repo?.displayName ?? workspaceName
  const openable = linkedItems.filter((row) => row.url)
  const firstRun =
    history.length === 0 &&
    visiblePins(allPins, scope).length === 0 &&
    servers.servers.own.length === 0 &&
    openable.length === 0
  const importRow =
    importTarget === undefined ? null : (
      <div className="flex justify-center empty:hidden">
        <BrowserImportHintButton
          profileId={importTarget.profileId}
          worktreeId={importTarget.worktreeId}
          clientHostedPage={importTarget.clientHostedPage}
        />
      </div>
    )

  return (
    <div className="scrollbar-sleek @container absolute inset-0 z-10 overflow-y-auto bg-background">
      <div className="mx-auto flex max-w-[680px] flex-col gap-7 px-3 pt-12 pb-12 @xs:px-6">
        {firstRun ? (
          <FirstRunHero
            scope={scope}
            projectName={projectName}
            projectLinks={projectLinks}
            importRow={importRow}
          />
        ) : (
          <FleetWorkspaceSection
            worktreeId={worktree.id}
            label={
              isFolder
                ? t('fleet.browserNewTab.thisFolder', 'This folder')
                : t('fleet.browserNewTab.thisWorkspace', 'This workspace')
            }
            detail={
              sshLabel
                ? t('fleet.browserNewTab.overSsh', '{{name}} · on {{host}} (SSH)', {
                    name: workspaceName,
                    host: sshLabel
                  })
                : workspaceName
            }
            servers={servers}
            linkedItems={openable}
            projectLinks={projectLinks}
            branch={branch}
            onOpenUrl={onOpenUrl}
          />
        )}
        <PinnedSection
          worktreeId={worktree.id}
          scope={scope}
          projectName={projectName}
          projectLinks={projectLinks}
          showProjectLinks
          branch={branch}
          faviconFor={faviconFor}
          onOpenUrl={onOpenUrl}
        />
        <OtherTabsSection worktreeId={worktree.id} showClosed onOpenUrl={onOpenUrl} />
        <SuggestedSection
          entries={suggested}
          scope={scope}
          projectName={projectName}
          rankedForProject={false}
          onOpenUrl={onOpenUrl}
        />
        {firstRun ? null : importRow}
      </div>
    </div>
  )
}
