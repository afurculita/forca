// Forca fork: what the Actions rows' buttons do: Logs, Cancel, Rerun, Rerun failed and Fix
// (fleet/plans/github-sidebar.md).
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { openLinkedUrlInWorkspaceBrowser } from '@/components/sidebar/workspace-card/details/worktree-card-linked-url-open'
import type { GitHubRepoRun } from '../../../../shared/fleet/github-repo/github-repo-types'
import { startQuickChat } from '../chat-rooms/quick-chat/quick-chat-launch'
import {
  cancelRun,
  readFailureContext,
  rerunRun,
  type GitHubSidebarRepo
} from './github-sidebar-client'
import { runFixPrompt } from './github-run-fix-prompt'
import { refreshGitHubRepo } from './github-sidebar-refresh'

export type GitHubTabRepo = GitHubSidebarRepo & { worktreeId: string }
export type RunAct = 'cancel' | 'rerun' | 'rerunFailed'

// Why: GitHub takes a moment to show a cancelled or restarted run in its list.
const SETTLE_MS = 2500

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/** The failed job's log for a failed run; the run page (live jobs) otherwise. */
export async function openRunLogs(repo: GitHubTabRepo, run: GitHubRepoRun): Promise<void> {
  let url = run.url
  if (run.state === 'failure') {
    const result = await readFailureContext(repo, run.id, false).catch(() => null)
    url = (result?.ok ? result.context.failedJobs[0]?.url : undefined) ?? run.url
  }
  await openLinkedUrlInWorkspaceBrowser(repo.worktreeId, url)
}

function actFailedTitle(act: RunAct): string {
  return act === 'cancel'
    ? translate('fleet.githubSidebar.cancelFailed', 'Could not cancel the run')
    : translate('fleet.githubSidebar.rerunFailed', 'Could not rerun the run')
}

export async function actOnRun(
  repo: GitHubTabRepo,
  run: GitHubRepoRun,
  act: RunAct
): Promise<void> {
  try {
    const result =
      act === 'cancel'
        ? await cancelRun(repo, run.id)
        : await rerunRun(repo, run.id, act === 'rerunFailed')
    if (!result.ok) {
      toast.error(actFailedTitle(act), { description: result.error })
      return
    }
    toast.success(
      act === 'cancel'
        ? translate('fleet.githubSidebar.cancelled', 'Cancelling {{workflow}}', {
            workflow: run.workflow
          })
        : translate('fleet.githubSidebar.rerunStarted', 'Rerunning {{workflow}}', {
            workflow: run.workflow
          })
    )
    setTimeout(() => void refreshGitHubRepo(repo, ['status'], true), SETTLE_MS)
  } catch (error) {
    toast.error(actFailedTitle(act), { description: message(error) })
  }
}

/** A new chat in this workspace with the failed jobs and the end of each one's log. */
export async function startRunFix(
  repo: GitHubTabRepo,
  slug: string,
  run: GitHubRepoRun
): Promise<void> {
  const failedTitle = translate('fleet.githubSidebar.fixFailed', 'Could not read the failed jobs')
  try {
    const result = await readFailureContext(repo, run.id, true)
    if (!result.ok) {
      toast.error(failedTitle, { description: result.error })
      return
    }
    startQuickChat({
      worktreeId: repo.worktreeId,
      text: runFixPrompt(slug, result.context),
      background: false
    })
  } catch (error) {
    toast.error(failedTitle, { description: message(error) })
  }
}
