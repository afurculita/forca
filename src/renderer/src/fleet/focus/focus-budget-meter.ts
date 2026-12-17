// Forca fork: counts time on sites with a daily budget (fleet/plans/focus-tools.md, step 2). Only
// the window in front counts, and only pages shown in its open workspace, so time is never counted
// twice.
import { useAppStore } from '@/store'
import { installWindowVisibilityInterval } from '@/lib/window-activity/window-visibility-interval'
import { focusSiteMatches } from '../../../../shared/fleet/focus/focus-sites'
import { readingPageInPane } from '../reading/reading-actions'
import { useFocusBlocks } from './focus-blocks-sync'
import { useFocusSites } from './focus-sites-store'

const STEP_MS = 10_000

/** The pages shown in the panes of the workspace on screen. */
function shownPageUrls(): string[] {
  const state = useAppStore.getState()
  const worktreeId = state.activeWorktreeId
  if (!worktreeId) {
    return []
  }
  const pages = Object.values(state.browserPagesByWorkspace).flat()
  return (state.groupsByWorktree[worktreeId] ?? [])
    .map((group) => readingPageInPane(state, worktreeId, group.id))
    .map((pageId) => pages.find((page) => page.id === pageId)?.url ?? '')
    .filter(Boolean)
}

function countStep(): void {
  if (!document.hasFocus()) {
    return
  }
  const { rules, addUsage } = useFocusSites.getState()
  const budgets = Object.values(rules).filter((rule) => rule.mode === 'budget')
  if (budgets.length === 0) {
    return
  }
  const blocked = new Set(useFocusBlocks.getState().blocks.map((block) => block.rule.id))
  const urls = shownPageUrls()
  const counted = budgets
    .filter((rule) => !blocked.has(rule.id) && urls.some((url) => focusSiteMatches(rule.site, url)))
    .map((rule) => rule.id)
  addUsage(counted, STEP_MS / 1000, Date.now())
}

/** Starts counting for this window; the returned function stops it. */
export function startFocusBudgetMeter(): () => void {
  return installWindowVisibilityInterval({ run: countStep, intervalMs: STEP_MS })
}
