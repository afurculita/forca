import { useMemo } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreKey } from '@/store/use-app-store-keys'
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
import { AgentLinkRows } from './AgentLinkRows'
import { CustomizePanel } from './CustomizePanel'
import { FirstRunHero } from './FirstRunHero'
import { FleetWorkspaceSection } from './FleetWorkspaceSection'
import { StartDevServerRow } from '../dev-start/StartDevServerRow'
import { useOpenWhileShown } from '../dev-start/use-open-while-shown'
import { OtherTabsSection } from './OtherTabsSection'
import { PinnedSection } from './PinnedSection'
import { SuggestedSection } from './SuggestedSection'
import { isShown, useFleetNewTabConfig, type FleetNewTabSectionId } from './new-tab-config'
import { fleetProjectScopeKey } from './new-tab-scope'
import { buildProjectLinks, shortBranchName } from './project-links'
import { visiblePins } from './pins-model'
import { useFleetPins } from './pins-store'
import { useWorkspaceAgentLinks } from './agent-links-store'
import { useNewTabSuggestions } from './use-new-tab-suggestions'
import { FocusNewTabLine } from '../../focus/FocusNewTabLine'

/**
 * Forca's New Tab page for a workspace: upstream's workspace rows and Suggested tiles, plus pins,
 * project links, links from agents, tabs in other workspaces and recently closed tabs, in the
 * order and with the parts the Customize panel saved.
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
  const config = useFleetNewTabConfig((s) => s.config)
  // A started dev server opens here only while this page still shows (LOCAL-261).
  const openWhenReady = useOpenWhileShown(onOpenUrl)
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
  const { history, suggested, rankedForProject, faviconFor } = useNewTabSuggestions(
    scope,
    config.tiles
  )
  const hasPins = useFleetPins((s) => visiblePins(s.pins, scope).length > 0)
  const hasAgentLinks = useWorkspaceAgentLinks(worktree.id).length > 0
  const sshLabel = useAppStoreKey('sshTargetLabels', (labels) =>
    repo?.connectionId ? (labels.get(repo.connectionId) ?? repo.connectionId) : null
  )

  const workspaceName = resolveWorktreeDisplayName(worktree)
  const projectName = repo?.displayName ?? workspaceName
  const openable = linkedItems.filter((row) => row.url)
  const firstRun =
    history.length === 0 &&
    !hasPins &&
    !hasAgentLinks &&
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

  const section = (id: FleetNewTabSectionId): React.ReactNode => {
    switch (id) {
      case 'workspace':
        return firstRun ? null : (
          <FleetWorkspaceSection
            key={id}
            worktreeId={worktree.id}
            worktreePath={worktree.path}
            workspaceName={workspaceName}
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
            agentLinks={
              isShown(config, 'agentLinks') ? (
                <AgentLinkRows
                  worktreeId={worktree.id}
                  isFolder={isFolder}
                  scope={scope}
                  projectName={projectName}
                  history={history}
                  onOpenUrl={onOpenUrl}
                />
              ) : null
            }
            onOpenUrl={onOpenUrl}
            onServerReady={openWhenReady}
          />
        )
      case 'pins':
        return (
          <PinnedSection
            key={id}
            worktreeId={worktree.id}
            scope={scope}
            projectName={projectName}
            projectLinks={projectLinks}
            showProjectLinks={isShown(config, 'projectLinks')}
            branch={branch}
            faviconFor={faviconFor}
            onOpenUrl={onOpenUrl}
          />
        )
      case 'tabs':
        return (
          <OtherTabsSection
            key={id}
            worktreeId={worktree.id}
            showClosed={isShown(config, 'closed')}
            onOpenUrl={onOpenUrl}
          />
        )
      case 'suggested':
        return (
          <SuggestedSection
            key={id}
            entries={suggested}
            scope={scope}
            projectName={projectName}
            rankedForProject={rankedForProject}
            onOpenUrl={onOpenUrl}
          />
        )
    }
  }

  return (
    <div className="scrollbar-sleek @container absolute inset-0 z-10 overflow-y-auto bg-background">
      <div className="absolute top-2 right-2">
        <CustomizePanel isFolder={isFolder} hasRemote={projectLinks !== null} />
      </div>
      <div className="mx-auto flex max-w-[680px] flex-col gap-7 px-3 pt-12 pb-12 @xs:px-6">
        {/* The running focus session, if any (fleet/plans/focus-tools.md, step 4). */}
        <FocusNewTabLine />
        {firstRun ? (
          <FirstRunHero
            scope={scope}
            projectName={projectName}
            projectLinks={projectLinks}
            importRow={importRow}
            startRow={
              <StartDevServerRow
                worktree={{ id: worktree.id, path: worktree.path, name: workspaceName }}
                onOpenUrl={openWhenReady}
              />
            }
          />
        ) : null}
        {config.order.filter((id) => isShown(config, id)).map(section)}
        {firstRun ? null : importRow}
      </div>
    </div>
  )
}
