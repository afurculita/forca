// Forca fork (FOR-546, fleet/plans/tasks-redesign.md "Plan page"): a plan's phases as a story:
// which one is done, running, next or waiting, and the handoff each done one left.
import type { ChatFacts } from '../../../../../../../shared/fleet/trackers/chat-facts-types'
import { isDraftGoal, type FleetGoal } from '../../../../../../../shared/fleet/trackers/goal-types'
import { canStartPhase } from '../../../../../../../shared/fleet/trackers/phase-start'
import type { TaskCommits } from '../../../../../../../shared/fleet/trackers/task-commits'
import type { FleetTaskSummary } from '../../../../../../../shared/fleet/trackers/tracker-types'
import { workKind } from '../../../../../../../shared/fleet/trackers/work-kinds'
import { phaseState } from '../../ui/task-glyphs'
import { phaseName } from '../../views/roadmap/roadmap-model'

/** What the page loads beyond the project's tasks; every map is keyed by session or task id. */
export type PlanFacts = {
  chats: ReadonlyMap<string, ChatFacts>
  /** By task id. */
  commits: ReadonlyMap<string, TaskCommits>
  /** Handoff notes read from comments, by task id, for phases whose history has none. */
  handoffs: ReadonlyMap<string, string>
}

export const NO_FACTS: PlanFacts = { chats: new Map(), commits: new Map(), handoffs: new Map() }

export type Handoff = {
  intro: string | null
  shipped: string | null
  left: string | null
  watch: string | null
}

const LABEL = /(^|[\n.;!?]\s*)\**\s*(shipped|left|watch(?:\s+(?:out|for))?)\s*\**\s*[:—–-]\s*/gi

/** "Shipped: x. Left: y. Watch: z." in its parts; text with no labels is all intro. */
export function parseHandoff(text: string): Handoff {
  const parts: Handoff = { intro: null, shipped: null, left: null, watch: null }
  const matches = [...text.matchAll(LABEL)]
  if (matches.length === 0) {
    parts.intro = text.trim() || null
    return parts
  }
  const first = matches[0]
  parts.intro = text.slice(0, (first.index ?? 0) + first[1].length).trim() || null
  matches.forEach((match, index) => {
    const start = (match.index ?? 0) + match[0].length
    const next = matches[index + 1]
    const end = next ? (next.index ?? 0) + next[1].length : text.length
    const body = text.slice(start, end).trim() || null
    const label = match[2].toLowerCase()
    const slot = label.startsWith('watch') ? 'watch' : label === 'left' ? 'left' : 'shipped'
    parts[slot] = parts[slot] ? `${parts[slot]} ${body ?? ''}`.trim() : body
  })
  return parts
}

export type PhaseRowState = 'done' | 'running' | 'next' | 'waiting' | 'later'

export type PhaseRow = {
  task: FleetTaskSummary
  number: number
  name: string
  state: PhaseRowState
  /** For a waiting phase: the phase number (or task key) it waits on. */
  waitsOn: string | null
  handoff: Handoff | null
  /** Chats on it, latest first. */
  chats: string[]
  decisions: number
  followUps: number
}

function lastHandoff(task: FleetTaskSummary, facts: PlanFacts): string | null {
  const finished = task.history?.findLast((event) => event.kind === 'finished')
  if (finished?.kind === 'finished' && finished.handoff.trim()) {
    return finished.handoff
  }
  return facts.handoffs.get(task.ref.id) ?? null
}

export function phaseRows(
  goal: FleetGoal,
  phases: readonly FleetTaskSummary[],
  tasks: readonly FleetTaskSummary[],
  facts: PlanFacts
): PhaseRow[] {
  const numberById = new Map(phases.map((phase, index) => [phase.ref.id, index + 1]))
  const startable = !goal.done && !isDraftGoal(goal)
  let pastFirstOpen = false
  return phases.map((task, index) => {
    const status = phaseState(task.status)
    let state: PhaseRowState
    if (status === 'done') {
      state = 'done'
    } else if (status === 'doing' || status === 'review') {
      state = 'running'
    } else if (pastFirstOpen) {
      state = 'later'
    } else {
      pastFirstOpen = true
      state = startable && canStartPhase(task) ? 'next' : 'waiting'
    }
    const unfinished = task.planning?.waitsOn.find((entry) => entry.done !== true)
    const waitsOnNumber = unfinished ? numberById.get(unfinished.ref.id) : undefined
    const from = tasks.filter((other) => other.planning?.cameFrom?.ref.id === task.ref.id)
    const handoff = state === 'done' ? lastHandoff(task, facts) : null
    return {
      task,
      number: index + 1,
      name: phaseName(task.title),
      state,
      waitsOn: waitsOnNumber ? String(waitsOnNumber) : (unfinished?.key ?? null),
      handoff: handoff ? parseHandoff(handoff) : null,
      chats: task.planning?.chats ?? [],
      decisions: from.filter((other) => workKind(other) === 'decision').length,
      followUps: from.filter((other) => workKind(other) === 'follow-up').length
    }
  })
}

/** Time the chats spent working, summed; null when none of them says. */
export function chatTime(chats: readonly string[], facts: PlanFacts): number | null {
  const known = chats
    .map((id) => facts.chats.get(id)?.activeMs)
    .filter((ms): ms is number => typeof ms === 'number')
  return known.length ? known.reduce((sum, ms) => sum + ms, 0) : null
}

/** The chat to show on a running phase: one still running, else the latest one known. */
export function liveChat(chats: readonly string[], facts: PlanFacts): ChatFacts | null {
  const known = chats
    .map((id) => facts.chats.get(id))
    .filter((chat): chat is ChatFacts => Boolean(chat?.found))
  return (
    known.find((chat) => chat.state && chat.state !== 'stopped' && chat.open !== false) ??
    known[0] ??
    null
  )
}

/** "Plan: fleet/plans/x.md" → "fleet/plans/x-mockups/index.html". */
export function mockupsPathOf(planPath: string): string {
  return `${planPath.replace(/\.md$/i, '')}-mockups/index.html`
}

/** Milliseconds from an ISO time to now; null when the time is unknown. */
export function elapsedSince(iso: string | null, now: Date = new Date()): number | null {
  const at = iso ? Date.parse(iso) : Number.NaN
  return Number.isNaN(at) ? null : now.getTime() - at
}
