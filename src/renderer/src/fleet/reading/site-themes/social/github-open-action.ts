// Forca fork: what "Open in Forca" on a GitHub page does (fleet/plans/essential-sites.md, step 7,
// FOR-401). A repo opens its workspace; a pull request or an issue opens its worktree (made when
// there is none, with the issue or pull request waiting unsent in the new chat's box), and the
// GitHub page moves in as a tab; a file opens in the editor at its lines; a repo Forca does not
// have opens the clone window with its address filled in. Nothing clones or sends by itself.
import { useAppStore } from '@/store'
import { activateAndRevealWorktree } from '@/lib/workspace/activation/worktree-activation'
import { launchWorkItemDirect } from '@/lib/workspace/creation/work-item/launch-work-item-direct'
import { openLinkedFileInEditor } from '@/components/terminal-pane/links/files/terminal-file-link-editor-open'
import { allocateEntryRequestId } from '@/components/sidebar/project-admission/menu/launch-add-project-menu-action'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../../../shared/execution-host/execution-host'
import type { Worktree } from '../../../../../../shared/worktree/types'
import { matchForgeLink } from '../../../link-routing/forge-link'
import { bestWorkspace, forgeRepos, liveWorktrees } from '../../../link-routing/route-link'
import { openTabIn } from '../../../browser/sidebar-tabs/open-tabs'
import type { SocialMessage } from './social-types'

type GithubOpen = Extract<SocialMessage, { type: 'github-open' }>

/** The repo's own checkout first, else the workspace used last. */
function homeOf(repoIds: readonly string[], worktrees: readonly Worktree[]): Worktree | null {
  const ofRepo = worktrees.filter((worktree) => repoIds.includes(worktree.repoId))
  const main = ofRepo.find((worktree) => worktree.isMainWorktree)
  if (main) {
    return main
  }
  const best = bestWorkspace(useAppStore.getState(), ofRepo)
  return ofRepo.find((worktree) => worktree.id === best) ?? null
}

/** The browser tab that holds a page, and where it is. */
function tabOfPage(pageId: string): { tabId: string; worktreeId: string; url: string } | null {
  const state = useAppStore.getState()
  for (const [tabId, pages] of Object.entries(state.browserPagesByWorkspace)) {
    const page = pages.find((candidate) => candidate.id === pageId)
    if (page) {
      return { tabId, worktreeId: page.worktreeId, url: page.url }
    }
  }
  return null
}

/** The GitHub page moves into the workspace it opened, as a tab there. */
function bringPage(pageId: string, worktreeId: string): void {
  const tab = tabOfPage(pageId)
  if (!tab || tab.worktreeId === worktreeId) {
    activateAndRevealWorktree(worktreeId)
    return
  }
  const opened = openTabIn(worktreeId, tab.url)
  if (opened) {
    useAppStore.getState().closeBrowserTab(tab.tabId, { preserveWorktreeSelection: true })
  } else {
    activateAndRevealWorktree(worktreeId)
  }
}

function openClone(owner: string, repo: string): void {
  useAppStore.getState().openModal('add-repo', {
    entryRequest: {
      id: allocateEntryRequestId(),
      kind: 'clone',
      hostId: LOCAL_EXECUTION_HOST_ID,
      cloneUrl: `https://github.com/${owner}/${repo}.git`
    }
  })
}

export async function openFromGithub(pageId: string, message: GithubOpen): Promise<void> {
  const { owner, repo, kind, number } = message
  const base = `https://github.com/${owner}/${repo}`
  const href =
    kind === 'pr' ? `${base}/pull/${number}` : kind === 'issue' ? `${base}/issues/${number}` : base
  const state = useAppStore.getState()
  const worktrees = liveWorktrees(state)
  const match = matchForgeLink(href, forgeRepos(state), worktrees)
  if (kind === 'clone' || !match || match.repoIds.length === 0) {
    openClone(owner, repo)
    return
  }
  const home = homeOf(match.repoIds, worktrees)
  if (kind === 'repo') {
    if (home) {
      activateAndRevealWorktree(home.id)
    }
    return
  }
  if (kind === 'file') {
    if (!home) {
      return
    }
    activateAndRevealWorktree(home.id)
    const relativePath = message.path
    openLinkedFileInEditor(
      {
        filePath: `${home.path.replace(/\/+$/, '')}/${relativePath}`,
        relativePath,
        worktreeId: home.id,
        runtimeEnvironmentId: null
      },
      null,
      { line: message.line > 0 ? message.line : null, column: message.line > 0 ? 1 : null },
      () => true
    )
    return
  }
  // A pull request or an issue: its worktree if there is one, else a new one.
  if (match.workspaceId) {
    bringPage(pageId, match.workspaceId)
    return
  }
  const title = message.title || `${owner}/${repo}#${number}`
  const launched = await launchWorkItemDirect({
    item: {
      type: kind,
      number,
      title,
      url: href,
      // The chat box holds the issue or pull request, ready for Enter; nothing is sent.
      pasteContent: `${title}\n${href}`
    },
    repoId: home?.repoId ?? match.repoIds[0],
    launchSource: 'task_page',
    promptDelivery: 'draft',
    openModalFallback: () => {
      if (home) {
        activateAndRevealWorktree(home.id)
      }
    }
  })
  if (launched !== true) {
    return
  }
  const after = useAppStore.getState()
  const made = matchForgeLink(href, forgeRepos(after), liveWorktrees(after))?.workspaceId
  if (made) {
    bringPage(pageId, made)
  }
}
