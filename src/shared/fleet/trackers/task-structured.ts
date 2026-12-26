// Forca fork: a task's decision and check read from old tasks, which kept them as body text,
// labels and comments only (fleet/plans/tasks-redesign.md, Data changes 2).
import { decisionChoices } from './decision-answer'
import {
  checkSteps,
  PERSON,
  type TaskActor,
  type TaskCheck,
  type TaskDecision
} from './task-history'

const ANSWER_PREFIX = /^answer:\s*/i

type Note = { body: string; createdAt: string; actor?: TaskActor }

const hasLabel = (labels: readonly string[], label: string) =>
  labels.some((candidate) => candidate.toLowerCase() === label)

/** The 0-based option an answer like "(2) move it" or "(b) …" picked, when it names one. */
export function answerOption(text: string, optionCount: number): number | undefined {
  const id = /^\s*\(([0-9a-z])\)/i.exec(text)?.[1]?.toLowerCase()
  if (!id) {
    return undefined
  }
  const picked = /\d/.test(id) ? Number(id) - 1 : id.charCodeAt(0) - 'a'.charCodeAt(0)
  return picked >= 0 && picked < optionCount ? picked : undefined
}

/** The text after "Answer: ", or null when the comment is not an answer. */
export function answerText(body: string): string | null {
  return ANSWER_PREFIX.test(body) ? body.replace(ANSWER_PREFIX, '').trim() : null
}

/** A Decide task's options and answer: the stored ones, else read from its body and comments. */
export function decisionOf(task: {
  labels: readonly string[]
  description: string
  comments: readonly Note[]
  decision?: TaskDecision
}): TaskDecision | undefined {
  if (task.decision) {
    return task.decision
  }
  if (!hasLabel(task.labels, 'decision')) {
    return undefined
  }
  const choices = decisionChoices(task.description)
  const options = choices.options.map((option) => option.text)
  const recommended = choices.options.findIndex((option) => option.id === choices.recommended)
  const answered = task.comments.findLast((note) => answerText(note.body) !== null)
  const text = answered ? (answerText(answered.body) ?? '') : null
  const option = text !== null ? answerOption(text, options.length) : undefined
  return {
    options,
    ...(recommended !== -1 ? { recommended } : {}),
    ...(answered && text !== null
      ? {
          answer: {
            text,
            at: answered.createdAt,
            actor: answered.actor ?? PERSON,
            ...(option !== undefined ? { option } : {})
          }
        }
      : {})
  }
}

/** A Verify task's steps: the stored ones, else the lines of its body. */
export function checkOf(task: {
  labels: readonly string[]
  description: string
  check?: TaskCheck
}): TaskCheck | undefined {
  if (task.check) {
    return task.check
  }
  return hasLabel(task.labels, 'verify') ? { steps: checkSteps(task.description) } : undefined
}
