// Forca fork: answering a Decide task where it shows: its options, the comment the answer becomes,
// and the message the chat that asked gets (fleet/plans/work-in-forca.md, phase C).
import type { FleetTaskSummary } from './tracker-types'

export type DecisionOption = { id: string; text: string }

export type DecisionChoices = {
  options: DecisionOption[]
  /** The id of the option the agent recommends, when it named one. */
  recommended: string | null
}

const RECOMMENDED =
  /\brecommend(?:ation|ed|s)?\b\s*:?\s*(?:option\s*)?\(?([0-9a-z])\)?(?=[\s.,;:)]|$)/i

/** Options written as "(1) keep it; (2) move it" inside a sentence. */
function inlineOptions(text: string): DecisionOption[] {
  const marks = [...text.matchAll(/\((\d)\)\s*/g)]
  return marks.flatMap((mark, index) => {
    const start = (mark.index ?? 0) + mark[0].length
    const end = marks[index + 1]?.index ?? text.length
    const body = text
      .slice(start, end)
      .split(/\.\s+recommend/i)[0]
      .replace(/(?:[;,]\s*(?:or)?|\.)\s*$/i, '')
      .trim()
    return body ? [{ id: mark[1], text: body }] : []
  })
}

/** Options written as a list: "1. keep it", "2) move it", "- A: keep it". */
function listOptions(text: string): DecisionOption[] {
  const options: DecisionOption[] = []
  for (const line of text.split('\n')) {
    const match =
      /^\s*(?:[-*]\s+)?(?:\*\*)?(?:option\s+)?([0-9]|[a-e])[.):](?:\*\*)?\s+(.+)$/i.exec(line)
    if (match && !RECOMMENDED.test(line)) {
      options.push({ id: match[1].toLowerCase(), text: match[2].trim() })
    }
  }
  return options
}

export function decisionChoices(description: string): DecisionChoices {
  const listed = listOptions(description)
  const options = listed.length >= 2 ? listed : inlineOptions(description)
  const named = RECOMMENDED.exec(description)?.[1]?.toLowerCase() ?? null
  const recommended = named && options.some((option) => option.id === named) ? named : null
  return { options: options.length >= 2 ? options : [], recommended }
}

/** "(3) main checkout for one chat, worktrees for the rest" when an option is picked as is. */
export function optionAnswer(option: DecisionOption): string {
  return `(${option.id}) ${option.text}`
}

/** The comment saved on the task. */
export function decisionAnswerComment(answer: string): string {
  return `Answer: ${answer.trim()}`
}

/** The chat that asked: the oldest chat on the task, the one that made it. */
export function askingChat(task: Pick<FleetTaskSummary, 'planning'>): string | null {
  return task.planning?.chats.at(-1) ?? null
}

/** The message the chat that asked gets. */
export function decisionAnswerMessage(
  task: Pick<FleetTaskSummary, 'key' | 'title'>,
  answer: string
): string {
  return [
    `Answer to ${task.key} (${task.title}):`,
    answer.trim(),
    '',
    `It is saved as a comment and ${task.key} is marked done. Carry on with this answer.`
  ].join('\n')
}
