import type { AgentStatusState } from '../../../../shared/agent-status/contracts/agent-status-types'

// Forca fork: which pages agents drive and how they are doing (fleet/plans/agent-driven-tabs.md).

/** How long a page says "done" after the agent lets go of it. */
export const DONE_SHOW_MS = 6_000
/** How many recent steps a page keeps for its log. */
export const MAX_STEPS = 4
/** How many pages the store remembers, newest first. */
export const MAX_PAGES = 40

export type AgentDriveState = 'working' | 'needs' | 'done' | 'paused'

export type PageDrive = {
  pageId: string
  worktreeId: string | null
  /** The native chat whose agent drives the page, when its CLI named one. */
  agentSessionId: string | null
  active: boolean
  /** The latest action's label; null until a command with a clear verb runs. */
  action: string | null
  /** Recent distinct action labels, oldest first. */
  steps: string[]
  startedAt: number
  lastActedAt: number
  endedAt: number | null
  /** The person took the wheel; the agent's commands on this page fail until it is given back. */
  held: boolean
}

export type DriveActivity = {
  browserPageId: string
  worktreeId: string | null
  active: boolean
  agentSessionId?: string
  /** Already turned into plain words. */
  actionLabel: string | null
}

/** Folds one activity event into a page's record. */
export function applyDriveActivity(
  previous: PageDrive | undefined,
  event: DriveActivity,
  now: number
): PageDrive {
  if (!event.active) {
    const base = previous ?? newPage(event, now)
    return { ...base, active: false, endedAt: now }
  }
  // A page the agent let go of and picks up again starts a fresh run.
  const restarted = !previous || (!previous.active && previous.endedAt !== null)
  const base = restarted ? newPage(event, now, previous) : previous
  const action = event.actionLabel ?? base.action
  const steps =
    event.actionLabel && base.steps.at(-1) !== event.actionLabel
      ? [...base.steps, event.actionLabel].slice(-MAX_STEPS)
      : base.steps
  return {
    ...base,
    worktreeId: event.worktreeId ?? base.worktreeId,
    agentSessionId: event.agentSessionId ?? base.agentSessionId,
    active: true,
    action,
    steps,
    lastActedAt: now,
    endedAt: null
  }
}

function newPage(event: DriveActivity, now: number, previous?: PageDrive): PageDrive {
  return {
    pageId: event.browserPageId,
    worktreeId: event.worktreeId,
    agentSessionId: event.agentSessionId ?? null,
    active: false,
    action: null,
    steps: [],
    startedAt: now,
    lastActedAt: now,
    endedAt: null,
    held: previous?.held ?? false
  }
}

/**
 * What the page shows. The person's hold wins; then the chat asking for the person; then the
 * agent at work. A chat that finished its turn reads as done even while the page's idle window runs.
 */
export function agentDriveState(
  page: PageDrive | undefined,
  chatStatus: AgentStatusState | null,
  now: number
): AgentDriveState | null {
  if (!page) {
    return null
  }
  if (page.held) {
    return 'paused'
  }
  if (page.active) {
    if (chatStatus === 'blocked' || chatStatus === 'waiting') {
      return 'needs'
    }
    return chatStatus === 'done' ? 'done' : 'working'
  }
  return page.endedAt !== null && now - page.endedAt < DONE_SHOW_MS ? 'done' : null
}

/** Keeps the newest pages, so a long session doesn't grow the store forever. */
export function trimPages(pages: Record<string, PageDrive>): Record<string, PageDrive> {
  const entries = Object.values(pages)
  if (entries.length <= MAX_PAGES) {
    return pages
  }
  const keep = entries
    .sort((a, b) => b.lastActedAt - a.lastActedAt)
    .slice(0, MAX_PAGES)
    // A held page stays, or the person could never give it back.
    .concat(entries.filter((entry) => entry.held))
  return Object.fromEntries(keep.map((entry) => [entry.pageId, entry]))
}
