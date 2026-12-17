import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import { ownWorkspaceEntries } from '@/lib/workspace/ownership/own-workspace-entries'
import { workspacePortScanKeyForTarget } from '@/lib/workspace-ports/workspace-port-scan-requests'
import { runWorkspacePortScanForTarget } from '@/lib/workspace-ports/workspace-port-scan-client'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { WorkspacePort } from '../../../../shared/workspace/ports/workspace-ports'
import { localPageAddress } from '../../../../shared/fleet/local-pages'
import type { Worktree } from '../../../../shared/worktree/types'
import { findDevServerPort } from '../browser/dev-badge/dev-badge-model'
import { useFleetAgentLinks } from '../browser/new-tab/agent-links-store'
import { spaceOfWorktree } from '../spaces/space-data'
import { useSpaces } from '../spaces/spaces-store'
import type { MacApp } from './app-links'
import { matchForgeLink, shortBranch, type ForgeMatch, type ForgeRepo } from './forge-link'
import { forgeAction, type LinkAction } from './link-actions'
import { handoffFor } from './link-handoff'
import { firstMatchingRule, type LinkRule, type LinkSenderClue } from './link-rules'
import { useLinkRouting, type LinkRoutingSettings } from './link-routing-store'
import { findOpenTab, findPrintedLink, type OpenTab, type PrintedLink } from './same-address'

/**
 * Forca fork (fleet/plans/link-routing.md, step 1): where a link from another app goes, from
 * what Forca already knows. No rules, no setup. Null means no clue: the caller falls back to
 * the workspace on screen.
 */

export type LinkReason =
  | { clue: 'open-tab' }
  | { clue: 'dev-server'; port: number }
  | { clue: 'agent'; agent: string | null }
  | { clue: 'pr' | 'mr' | 'issue'; number: number }
  | { clue: 'branch'; branch: string }
  | { clue: 'repo'; repo: string }
  | { clue: 'rule'; rule: LinkRule }
  /** The fallback "where the last link went" (Settings › Links). */
  | { clue: 'last-link' }
  /** A Zoom, Figma or Slack link, opened in its Mac app (step 4). */
  | { clue: 'app'; app: MacApp }
  /** A Google Meet call, sent to your other browser (step 4). */
  | { clue: 'meeting' }
  /** Notes of a meeting whose calendar event names this space (step 7). */
  | { clue: 'meeting-event'; title: string; space: string }

export type LinkRoute =
  | {
      kind: 'tab'
      worktreeId: string
      /** An open tab to show instead of opening a new one. */
      tabId: string | null
      reason: LinkReason
      /** A review comment or a failed run: the chip offers to hand it to the agent (step 5). */
      action?: LinkAction
    }
  /** A rule that keeps the link on screen, or sends it out of the workspaces. */
  | { kind: 'on-screen' | 'link-window' | 'system-browser'; reason: LinkReason }
  /** Opens in a Mac app through its own link (`zoommtg:`, `figma:`, `slack:`). */
  | { kind: 'app'; app: MacApp; appUrl: string; reason: LinkReason }

export type RouteSettings = Pick<LinkRoutingSettings, 'rules' | 'smart'>

const LOCAL_TARGET: RuntimeClientTarget = { kind: 'local' }
const LOCAL_SCAN_KEY = workspacePortScanKeyForTarget(LOCAL_TARGET)
// A link must not wait long for a port scan; past this it opens where it would without one.
const PORT_SCAN_WAIT_MS = 1500

function liveWorktree(state: AppState, worktreeId: string | null): Worktree | null {
  const worktree = worktreeId ? state.getKnownWorktreeById(worktreeId) : null
  return worktree && !worktree.isArchived ? worktree : null
}

function openTabs(state: AppState): OpenTab[] {
  return ownWorkspaceEntries(state.browserTabsByWorktree).flatMap(([worktreeId, tabs]) =>
    tabs.map((tab) => ({ worktreeId, tabId: tab.id, url: tab.url, createdAt: tab.createdAt }))
  )
}

async function portsWithServer(url: string): Promise<readonly WorkspacePort[]> {
  const known = useAppStore.getState().workspacePortScansByKey[LOCAL_SCAN_KEY]?.ports ?? []
  if (findDevServerPort(url, known)) {
    return known
  }
  // A server started a moment ago is not in the 30-second scan yet: look once, briefly.
  const fresh = await Promise.race([
    // A new background scan, not one already running that may predate the server.
    runWorkspacePortScanForTarget(LOCAL_TARGET, undefined, 'poll', true).then(
      (result) => result.ports,
      () => null
    ),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), PORT_SCAN_WAIT_MS))
  ])
  return fresh ?? known
}

async function devServerRoute(state: AppState, url: string): Promise<LinkRoute | null> {
  const port = findDevServerPort(url, await portsWithServer(url))
  const owner = port?.kind === 'workspace' ? port.owner.worktreeId : null
  return port && liveWorktree(state, owner) && owner
    ? {
        kind: 'tab',
        worktreeId: owner,
        tabId: null,
        reason: { clue: 'dev-server', port: port.port }
      }
    : null
}

function agentRoute(state: AppState, url: string, isLocalPage: boolean): LinkRoute | null {
  const byWorktree = useFleetAgentLinks.getState().byWorktree
  const links: (PrintedLink & { agent: string | null })[] = Object.entries(byWorktree).flatMap(
    ([worktreeId, entries]) => entries.map((entry) => ({ worktreeId, ...entry }))
  )
  const found = findPrintedLink(
    url,
    links.filter((link) => liveWorktree(state, link.worktreeId)),
    isLocalPage
  )
  return found
    ? {
        kind: 'tab',
        worktreeId: found.worktreeId,
        tabId: null,
        reason: { clue: 'agent', agent: found.agent }
      }
    : null
}

function forgeRepos(state: AppState): ForgeRepo[] {
  return state.repos.map((repo) => ({
    id: repo.id,
    remoteKey: repo.gitRemoteIdentity?.canonicalKey ?? null,
    upstreamKey: repo.upstream
      ? `${repo.upstream.host ?? 'github.com'}/${repo.upstream.owner}/${repo.upstream.repo}`
      : null
  }))
}

export function liveWorktrees(state: AppState): Worktree[] {
  return Object.values(selectWorktreesByRepo(state) ?? {})
    .flat()
    .filter((worktree) => !worktree.isArchived)
}

/** Of some workspaces: the one on screen, else the one used last in its space, else the newest. */
export function bestWorkspace(state: AppState, candidates: readonly Worktree[]): string | null {
  const active = candidates.find((worktree) => worktree.id === state.activeWorktreeId)
  if (active) {
    return active.id
  }
  const lastBySpace = useSpaces.getState().lastWorktree
  const last = candidates.find(
    (worktree) => lastBySpace[spaceOfWorktree(state, worktree.id) ?? ''] === worktree.id
  )
  if (last) {
    return last.id
  }
  const sorted = [...candidates].sort(
    (a, b) => Number(b.isPinned) - Number(a.isPinned) || b.lastActivityAt - a.lastActivityAt
  )
  return sorted[0]?.id ?? null
}

function forgeReason(match: ForgeMatch): LinkReason {
  const { target } = match
  if (match.workspaceId && target.kind === 'branch') {
    return { clue: 'branch', branch: match.branch ?? target.path }
  }
  if (match.workspaceId && target.kind !== 'branch' && target.kind !== 'repo') {
    return { clue: target.kind, number: target.number }
  }
  return { clue: 'repo', repo: match.repoName }
}

// A run link waits at most this long for GitHub to say which branch the run was on.
const CI_RUN_WAIT_MS = 2000

/** `github.com/acme/api` → host `github.com`, `acme/api`, from the link's own address. */
function ownerRepoOf(url: string, repoName: string): { host: string; ownerRepo: string } | null {
  try {
    const { hostname } = new URL(url)
    return repoName.includes('/') ? { host: hostname, ownerRepo: repoName } : null
  } catch {
    return null
  }
}

/**
 * Where a CI link belongs: a Checks tab names its pull request; a GitHub Actions run is looked up
 * for its branch and pull requests. A run that passed asks for nothing.
 */
async function ciPlace(
  url: string,
  match: ForgeMatch,
  action: Extract<LinkAction, { kind: 'ci-run' }>,
  inRepo: readonly Worktree[]
): Promise<{ worktreeId: string | null; reason: LinkReason | null; action: LinkAction | null }> {
  if (action.number !== null) {
    const byPr = inRepo.find((worktree) => worktree.linkedPR === action.number)
    return {
      worktreeId: byPr?.id ?? null,
      reason: byPr ? { clue: 'pr', number: action.number } : null,
      action
    }
  }
  const where = ownerRepoOf(url, match.repoName)
  const api = window.api.fleet?.linkRouting
  if (!action.runId || !where || !api) {
    return { worktreeId: null, reason: null, action }
  }
  const run = await Promise.race([
    api.ciRun(where.host, where.ownerRepo, action.runId).catch(() => null),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), CI_RUN_WAIT_MS))
  ])
  const keep = run?.failed === false ? null : action
  const prNumber = run?.prNumbers.find((number) =>
    inRepo.some((worktree) => worktree.linkedPR === number)
  )
  if (prNumber !== undefined) {
    const byPr = inRepo.find((worktree) => worktree.linkedPR === prNumber)
    return { worktreeId: byPr?.id ?? null, reason: { clue: 'pr', number: prNumber }, action: keep }
  }
  const branch = run?.branch
  const byBranch = branch
    ? inRepo.find((worktree) => shortBranch(worktree.branch) === branch)
    : undefined
  return {
    worktreeId: byBranch?.id ?? null,
    reason: byBranch && branch ? { clue: 'branch', branch } : null,
    action: keep
  }
}

function hashOf(url: string): string {
  try {
    return new URL(url).hash
  } catch {
    return ''
  }
}

/** The action of a forge link whose page is already open; no run lookup, so it stays quick. */
function openTabAction(state: AppState, url: string): LinkAction | null {
  const match = matchForgeLink(url, forgeRepos(state), liveWorktrees(state))
  return match ? forgeAction(match.rest, hashOf(url)) : null
}

async function forgeRoute(state: AppState, url: string): Promise<LinkRoute | null> {
  const worktrees = liveWorktrees(state)
  const match = matchForgeLink(url, forgeRepos(state), worktrees)
  if (!match) {
    return null
  }
  const inRepo = worktrees.filter((worktree) => match.repoIds.includes(worktree.repoId))
  const found = forgeAction(match.rest, hashOf(url))
  let worktreeId = match.workspaceId
  let reason = forgeReason(match)
  let action: LinkAction | null = found
  if (found?.kind === 'ci-run' && !worktreeId) {
    const placed = await ciPlace(url, match, found, inRepo)
    worktreeId = placed.worktreeId
    reason = placed.reason ?? reason
    action = placed.action
  }
  worktreeId ??= bestWorkspace(state, inRepo)
  if (!worktreeId) {
    return null
  }
  return action
    ? { kind: 'tab', worktreeId, tabId: null, reason, action }
    : { kind: 'tab', worktreeId, tabId: null, reason }
}

/** A rule's place: its space's best workspace (or this link's open tab there), or out of Forca. */
function ruleRoute(state: AppState, url: string, rule: LinkRule): LinkRoute | null {
  const reason: LinkReason = { clue: 'rule', rule }
  if (rule.target.kind !== 'space') {
    return { kind: rule.target.kind, reason }
  }
  const spaceId = rule.target.spaceId
  const inSpace = liveWorktrees(state).filter(
    (worktree) => spaceOfWorktree(state, worktree.id) === spaceId
  )
  const ids = new Set(inSpace.map((worktree) => worktree.id))
  const open = findOpenTab(
    url,
    openTabs(state).filter((tab) => ids.has(tab.worktreeId)),
    state.activeWorktreeId
  )
  if (open) {
    return { kind: 'tab', worktreeId: open.worktreeId, tabId: open.tabId, reason }
  }
  const worktreeId = bestWorkspace(state, inSpace)
  // A rule whose space is gone or empty steps aside for the clues.
  return worktreeId ? { kind: 'tab', worktreeId, tabId: null, reason } : null
}

/**
 * Rules first, then clues in order; the first sure answer wins (fleet/plans/link-routing.md, "one
 * router"). Each clue can be turned off in Settings › Links.
 */
export async function routeLink(
  url: string,
  settings: RouteSettings = useLinkRouting.getState(),
  sender: LinkSenderClue | null = null
): Promise<LinkRoute | null> {
  const state = useAppStore.getState()
  const rule = firstMatchingRule(settings.rules, url, settings.smart.sender ? sender : null)
  const byRule = rule ? ruleRoute(state, url, rule) : null
  if (byRule) {
    return byRule
  }
  const { smart } = settings
  const handoff = await handoffFor(url, smart).catch(() => null)
  if (handoff?.app === 'meet') {
    return { kind: 'system-browser', reason: { clue: 'meeting' } }
  }
  if (handoff) {
    const { app, appUrl } = handoff
    return { kind: 'app', app, appUrl, reason: { clue: 'app', app } }
  }
  const open = smart.openTab ? findOpenTab(url, openTabs(state), state.activeWorktreeId) : null
  if (open && liveWorktree(state, open.worktreeId)) {
    // A review comment on a pull request already open still offers the agent.
    const action = smart.forge ? openTabAction(state, url) : null
    const route: LinkRoute = {
      kind: 'tab',
      worktreeId: open.worktreeId,
      tabId: open.tabId,
      reason: { clue: 'open-tab' }
    }
    return action ? { ...route, action } : route
  }
  const isLocalPage = localPageAddress(url) !== null
  if (isLocalPage && smart.devServer) {
    const server = await devServerRoute(useAppStore.getState(), url)
    if (server) {
      return server
    }
  }
  return (
    (smart.agentLinks ? agentRoute(state, url, isLocalPage) : null) ??
    (smart.forge ? await forgeRoute(state, url) : null)
  )
}
