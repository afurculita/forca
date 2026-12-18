import type { AppState } from '@/store/types'
import { ownWorkspaceEntries } from '@/lib/workspace/ownership/own-workspace-entries'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import type { Worktree } from '../../../../shared/worktree/types'
import { shortBranch } from './forge-link'
import type { LinkRoute } from './link-route-types'
import type { SmartRoutes } from './link-routing-store'
import {
  isSignInReturn,
  linearTaskKey,
  previewIsBranch,
  previewName,
  siteOfHost,
  taskKey
} from './sure-clues'

/**
 * Forca fork (fleet/plans/link-routing-next.md, step 6): sure clues beyond the repo and the dev
 * server. A sign-in return goes back to the workspace with a tab on that site; a task link goes
 * to the workspace linked to that task; a preview deploy goes to the workspace on its branch, or
 * with its pull request linked. Two workspaces that both fit mean Forca is not sure: no route.
 */

// A tab on the site opened this recently wins over older ones when several workspaces have one.
const SIGN_IN_WINDOW_MS = 10 * 60_000

function liveWorktrees(state: AppState): Worktree[] {
  return Object.values(selectWorktreesByRepo(state))
    .flat()
    .filter((worktree) => !worktree.isArchived)
}

function tabRoute(worktreeId: string, reason: LinkRoute['reason']): LinkRoute {
  return { kind: 'tab', worktreeId, tabId: null, reason }
}

/** The one workspace that fits, else null (none, or more than one). */
function onlyOne(worktrees: readonly Worktree[]): Worktree | null {
  const ids = new Set(worktrees.map((worktree) => worktree.id))
  return ids.size === 1 ? (worktrees[0] ?? null) : null
}

function signInRoute(state: AppState, url: string): LinkRoute | null {
  if (!isSignInReturn(url)) {
    return null
  }
  const site = siteOfHost(new URL(url).hostname)
  const live = new Set(liveWorktrees(state).map((worktree) => worktree.id))
  const onSite = ownWorkspaceEntries(state.browserTabsByWorktree).flatMap(([worktreeId, tabs]) =>
    live.has(worktreeId)
      ? tabs
          .filter((tab) => URL.canParse(tab.url) && siteOfHost(new URL(tab.url).hostname) === site)
          .map((tab) => ({ worktreeId, createdAt: tab.createdAt }))
      : []
  )
  const places = new Set(onSite.map((tab) => tab.worktreeId))
  if (places.size === 0) {
    return null
  }
  // Several workspaces have the site open: the one on screen, else the one that opened it lately.
  const active = state.activeWorktreeId
  const recent = onSite.filter((tab) => Date.now() - tab.createdAt < SIGN_IN_WINDOW_MS)
  const recentPlaces = new Set(recent.map((tab) => tab.worktreeId))
  const chosen =
    places.size === 1
      ? [...places][0]
      : active && places.has(active)
        ? active
        : recentPlaces.size === 1
          ? [...recentPlaces][0]
          : null
  return chosen ? tabRoute(chosen, { clue: 'sign-in', site }) : null
}

/** The task keys a workspace is linked to, with a name to show for each. */
function linkedTasks(worktree: Worktree): { key: string; label: string }[] {
  const legacy = worktree.linkedWorkItem
  const named = [
    ...(worktree.linkedItems ?? []).map((item) => ({
      url: item.url,
      label: item.identifier ?? item.title
    })),
    ...(legacy ? [{ url: legacy.url, label: legacy.fleetKey ?? legacy.title }] : [])
  ]
  const fromItems = named.flatMap((item) => {
    const key = item.url ? taskKey(item.url) : null
    return key ? [{ key, label: item.label ?? key }] : []
  })
  const linear = worktree.linkedLinearIssue
  return linear
    ? [...fromItems, { key: linearTaskKey(linear), label: linear.toUpperCase() }]
    : fromItems
}

function taskRoute(state: AppState, url: string): LinkRoute | null {
  const key = taskKey(url)
  if (!key) {
    return null
  }
  const fits = liveWorktrees(state).flatMap((worktree) =>
    linkedTasks(worktree)
      .filter((task) => task.key === key)
      .map((task) => ({ worktree, label: task.label }))
  )
  const only = onlyOne(fits.map((fit) => fit.worktree))
  const label = fits[0]?.label
  return only && label ? tabRoute(only.id, { clue: 'task', task: label }) : null
}

function previewRoute(state: AppState, url: string): LinkRoute | null {
  const name = previewName(url)
  if (!name) {
    return null
  }
  const live = liveWorktrees(state)
  if (name.kind === 'pr') {
    const only = onlyOne(live.filter((worktree) => worktree.linkedPR === name.number))
    return only ? tabRoute(only.id, { clue: 'preview', branch: null, number: name.number }) : null
  }
  const only = onlyOne(
    live.filter((worktree) => previewIsBranch(name, shortBranch(worktree.branch)))
  )
  return only
    ? tabRoute(only.id, { clue: 'preview', branch: shortBranch(only.branch), number: null })
    : null
}

export function moreSureRoute(state: AppState, url: string, smart: SmartRoutes): LinkRoute | null {
  return (
    (smart.signIn ? signInRoute(state, url) : null) ??
    (smart.tasks ? taskRoute(state, url) : null) ??
    (smart.previews ? previewRoute(state, url) : null)
  )
}
