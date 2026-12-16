// Forca fork: how a discussion page is arranged in the reading view (fleet/plans/reading-mode.md,
// "Threads built"). Comments become a tree; the agent's plan adds a summary, the best answer on
// top, "Top threads" and folds for low-value replies. Comments are moved or folded, never changed.
import type {
  ReadingOutlineItem,
  ReadingPlan,
  ReadingShape,
  ReadingSummaryItem
} from '../../../../shared/fleet/reading/reading-plan'
import type { ReadingArticle, ReadingBlock } from './reading-article'

export type ThreadNode = {
  block: ReadingBlock
  children: ThreadNode[]
  /** Every reply below this comment, at any depth. */
  replies: number
}

export type ThreadArrangement = {
  shape: ReadingShape
  summary: ReadingSummaryItem[]
  /** "Top threads": top-level comments with the agent's short labels. */
  outline: ReadingOutlineItem[]
  /** The comment that best answers the post, drawn above the discussion. */
  lifted: ReadingBlock[]
  liftedIds: ReadonlySet<string>
  /** The post's own text. */
  post: ReadingBlock[]
  tree: ThreadNode[]
  /** Low-value comments the plan folds, with the fold's label. */
  folded: ReadonlyMap<string, string>
}

/** Replies open by default down to this depth: a top-level comment and two levels below it. */
export const THREAD_OPEN_DEPTH = 2
/** Indent stops growing past this depth; deeper replies stay at that indent. */
export const THREAD_INDENT_CAP = 5

/** The comments as a tree, by depth. A reply always hangs under the comment before it. */
export function threadTree(comments: readonly ReadingBlock[]): ThreadNode[] {
  const roots: ThreadNode[] = []
  const path: ThreadNode[] = []
  for (const block of comments) {
    const depth = block.comment?.depth ?? 0
    const node: ThreadNode = { block, children: [], replies: 0 }
    while (path.length > depth) {
      path.pop()
    }
    const parent = path.at(-1)
    if (parent) {
      parent.children.push(node)
    } else {
      roots.push(node)
    }
    for (const above of path) {
      above.replies++
    }
    path.push(node)
  }
  return roots
}

/** The comment with this id and every comment above it, so a branch can be opened to show it. */
export function threadPath(blocks: readonly ReadingBlock[], id: string | undefined): Set<string> {
  const path = new Set<string>()
  const index = blocks.findIndex((block) => block.id === id)
  let depth = blocks[index]?.comment?.depth
  if (index === -1 || depth === undefined) {
    return path
  }
  path.add(blocks[index].id)
  for (let at = index - 1; at >= 0 && depth > 0; at--) {
    const above = blocks[at]?.comment
    if (above && above.depth < depth) {
      path.add(blocks[at].id)
      depth = above.depth
    }
  }
  return path
}

/** True when a comment's replies show when the view opens. */
export function opensByDefault(node: ThreadNode, reveal: ReadonlySet<string>): boolean {
  return (node.block.comment?.depth ?? 0) < THREAD_OPEN_DEPTH || reveal.has(node.block.id)
}

export function arrangeThread(
  article: ReadingArticle,
  plan: ReadingPlan | null,
  shape: ReadingShape
): ThreadArrangement {
  const use = shape === 'plain' ? null : plan
  const commentIds = new Set(article.blocks.filter((block) => block.comment).map((b) => b.id))
  // Only comments are lifted: the post already sits on top.
  const liftedIds = new Set((use?.lift ?? []).filter((id) => commentIds.has(id)))
  const folded = new Map<string, string>()
  use?.fold.forEach((group) => group.ids.forEach((id) => folded.set(id, group.label)))
  const hidden = new Set(use?.hide ?? [])
  // A hidden comment would leave its replies without a parent: it folds instead.
  hidden.forEach((id) => {
    if (commentIds.has(id)) {
      folded.set(id, folded.get(id) ?? '')
    }
  })
  const post = article.blocks.filter((block) => !block.comment && !hidden.has(block.id))
  const comments = article.blocks.filter((block) => block.comment)
  return {
    shape,
    summary: use?.summary ?? [],
    outline: use?.outline ?? [],
    lifted: article.blocks.filter((block) => liftedIds.has(block.id)),
    liftedIds,
    post,
    tree: threadTree(comments),
    folded
  }
}
