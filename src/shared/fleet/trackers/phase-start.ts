// Forca fork: what a phase's new chat is told when the user presses Start
// (fleet/plans/work-in-forca.md, phase B).
import type { FleetGoal } from './goal-types'
import type { FleetTask, FleetTaskSummary } from './tracker-types'

/** A note left on a task this one waits on: its last comment. */
export type PhaseHandoff = { key: string | null; title: string | null; note: string }

// A long note is cut here; the chat can read the rest with the CLI.
const NOTE_LIMIT = 1500

/** "Plan: fleet/plans/x.md" or any path into a plans folder, from a task or goal text. */
export function planPathIn(text: string): string | null {
  const named = /\bplan:\s*`?([\w./-]+\.md)\b/i.exec(text)
  if (named) {
    return named[1]
  }
  const inFolder = /(?:^|[\s`(])((?:[\w.-]+\/)*plans?\/[\w.-]+\.md)\b/i.exec(text)
  return inFolder ? inFolder[1] : null
}

/** A phase can start when it is open, not started yet, and waits on nothing unfinished. */
export function canStartPhase(task: FleetTaskSummary): boolean {
  const category = task.status?.category
  return category !== 'done' && category !== 'doing' && !task.planning?.blocked
}

function cut(text: string): string {
  const trimmed = text.trim()
  return trimmed.length > NOTE_LIMIT ? `${trimmed.slice(0, NOTE_LIMIT).trimEnd()} …` : trimmed
}

/** The first message of a phase's new chat: the task, the plan, the notes before it, the rules. */
export function phaseStartPrompt(args: {
  task: FleetTask
  goal: FleetGoal | null
  handoffs: readonly PhaseHandoff[]
}): string {
  const { task, goal, handoffs } = args
  const plan = planPathIn(task.descriptionMarkdown) ?? (goal ? planPathIn(goal.description) : null)
  const lines = [`Start ${task.key}: ${task.title}.`]
  if (goal) {
    lines.push(`It is part of the goal "${goal.name}".`)
  }
  if (plan) {
    lines.push(`Read the plan first: ${plan}.`)
  }
  const description = task.descriptionMarkdown.trim()
  if (description) {
    lines.push('', description)
  }
  for (const handoff of handoffs) {
    const name = [handoff.key, handoff.title].filter(Boolean).join(' ')
    lines.push('', `Notes from ${name || 'the phase before'}:`, cut(handoff.note))
  }
  lines.push(
    '',
    'How to work:',
    `- This chat is linked to ${task.key}. Run task changes from this chat with \`orca fleet-tasks\`.`,
    `- End each commit message with \`Task: ${task.key}\`.`,
    '- Log side work as tasks: follow-ups, `Decide:` questions for me, `Verify:` checks.',
    '- When done, add a comment with a short handoff note for the next phase, then mark the task done.'
  )
  return lines.join('\n')
}
