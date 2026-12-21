// Calls phase 2: what the model pulls out of a call, and what happens to each item
// (fleet/plans/calls.md, "What the agent pulls out").

export const CALL_ITEM_KINDS = [
  'my-action',
  'others-action',
  'task-update',
  'decision',
  'question',
  'follow-up',
  'person'
] as const
export type CallItemKind = (typeof CALL_ITEM_KINDS)[number]

export type CallItemReview = 'pending' | 'kept' | 'dropped'

/** Where an applied item went: a task key, a comment on a task, a decision file or the notes. */
export type CallItemApplied = {
  target: 'task' | 'comment' | 'decision' | 'notes'
  /** Task key ("FOR-12"), repo path of the decision file, or the notes file path. */
  ref: string
  at: string
}

export type CallItem = {
  id: string
  kind: CallItemKind
  text: string
  /** Who will do it, as said in the call. */
  owner: string | null
  /** YYYY-MM-DD, when a day was said. */
  due: string | null
  /** For task-update: the open task the call talked about. */
  taskKey: string | null
  /** The words in the call this came from. */
  quote: string
  startMs: number | null
  speaker: string
  review: CallItemReview
  applied: CallItemApplied | null
}

export type CallExtract = {
  summary: string
  items: CallItem[]
  model: string
  extractedAt: string
}

/** What a kept item will do once applied, given the call's owner and the project settings. */
export type CallItemTarget = 'task' | 'comment' | 'decision' | 'notes'

export function callItemTarget(
  item: Pick<CallItem, 'kind' | 'taskKey'>,
  context: { forProject: boolean; othersAsTasks: boolean; decisionsToKnowledgeBase: boolean }
): CallItemTarget {
  if (!context.forProject) {
    return 'notes'
  }
  switch (item.kind) {
    case 'my-action':
    case 'follow-up':
      return 'task'
    case 'others-action':
      return context.othersAsTasks ? 'task' : 'notes'
    case 'task-update':
      return item.taskKey ? 'comment' : 'notes'
    case 'decision':
      return context.decisionsToKnowledgeBase ? 'decision' : 'notes'
    case 'question':
    case 'person':
      return 'notes'
  }
}

/** The order the Items list and the notes show kinds in. */
export const CALL_ITEM_KIND_ORDER: readonly CallItemKind[] = [
  'my-action',
  'follow-up',
  'task-update',
  'decision',
  'others-action',
  'question',
  'person'
]
