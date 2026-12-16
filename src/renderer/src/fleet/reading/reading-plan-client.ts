// Forca fork: asks `fleetReading.plan` (Haiku) how to arrange an open reading view
// (fleet/plans/reading-mode.md, step 2). It runs only when a view opens and the page has no kept
// plan. A slow or failed call changes nothing: the local view stays, with no error and no retry.
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { fitPlanBlocks, type ReadingPlanReply } from '../../../../shared/fleet/reading/reading-plan'
import type { ReadingArticle } from './reading-article'
import { blockText, keepReadingPlan } from './reading-plan-cache'
import { useReading } from './reading-store'

const PLAN_TIMEOUT_MS = 60_000

/** Each open view keeps the block at the top of its screen here before its layout changes. */
const anchorKeepers = new Map<string, () => void>()

export function registerReadingAnchor(pageId: string, keep: () => void): () => void {
  anchorKeepers.set(pageId, keep)
  return () => {
    if (anchorKeepers.get(pageId) === keep) {
      anchorKeepers.delete(pageId)
    }
  }
}

/** Plans being made, by cache key: opening the page again waits for the same call. */
const inFlight = new Map<string, Promise<ReadingPlanReply | null>>()

function requestPlan(pageId: string, article: ReadingArticle, key: string) {
  const running = inFlight.get(key)
  if (running) {
    return running
  }
  const blocks = fitPlanBlocks(
    article.blocks.map((block) => ({
      id: block.id,
      kind: block.kind,
      text: blockText(block),
      depth: block.comment?.depth,
      author: block.comment?.author
    }))
  )
  const call = callRuntimeRpc<ReadingPlanReply>(
    { kind: 'local' },
    'fleetReading.plan',
    {
      pageId,
      url: article.url,
      title: article.title.slice(0, 500),
      blocks,
      ...(article.wiki ? { wiki: true } : {})
    },
    { timeoutMs: PLAN_TIMEOUT_MS }
  )
    .catch(() => null)
    .finally(() => inFlight.delete(key))
  inFlight.set(key, call)
  return call
}

/** Gets the plan for an open view and applies it if the view still shows the same article. */
export async function shapeReading(
  pageId: string,
  article: ReadingArticle,
  key: string
): Promise<void> {
  const { setShaping } = useReading.getState()
  setShaping(pageId, true)
  try {
    const reply = await requestPlan(pageId, article, key)
    const plan = reply?.plan
    if (!plan) {
      return
    }
    keepReadingPlan(key, plan)
    if (useReading.getState().open[pageId] !== article) {
      return
    }
    anchorKeepers.get(pageId)?.()
    useReading.getState().setPlan(pageId, plan)
  } finally {
    setShaping(pageId, false)
  }
}
