// Forca fork: counts time on sites (fleet/plans/focus-tools.md, steps 2 and 4): for daily budgets,
// and per site for the Focus page's Time tab. Only the window in front counts, and only pages shown
// in its open workspace, so time is never counted twice. A blocked page counts for nothing.
import { useAppStore } from '@/store'
import { installWindowVisibilityInterval } from '@/lib/window-activity/window-visibility-interval'
import {
  focusBlockForUrl,
  focusSiteMatches,
  focusSiteOfUrl
} from '../../../../shared/fleet/focus/focus-sites'
import { readingPageInPane } from '../reading/reading-actions'
import { useFocusBlocks } from './focus-blocks-sync'
import { useFocusSites } from './focus-sites-store'
import { useFocusLog } from './focus-log-store'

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
  const now = Date.now()
  const blocks = useFocusBlocks.getState().blocks
  const urls = shownPageUrls().filter((url) => !focusBlockForUrl(blocks, url))
  const sites = [...new Set(urls.map(focusSiteOfUrl).filter((site) => site !== null))]
  useFocusLog.getState().addSiteTime(sites, STEP_MS / 1000, now)
  const { rules, addUsage } = useFocusSites.getState()
  const counted = Object.values(rules)
    .filter(
      (rule) => rule.mode === 'budget' && urls.some((url) => focusSiteMatches(rule.site, url))
    )
    .map((rule) => rule.id)
  addUsage(counted, STEP_MS / 1000, now)
}

/** Starts counting for this window; the returned function stops it. */
export function startFocusBudgetMeter(): () => void {
  return installWindowVisibilityInterval({ run: countStep, intervalMs: STEP_MS })
}
