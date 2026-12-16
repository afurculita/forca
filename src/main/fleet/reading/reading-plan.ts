// Forca fork: the reading view's layout plan (fleet/plans/reading-mode.md, step 2). Haiku looks at
// the page's block list and answers with a plan; one lane per page, so opening the page again
// replaces the call still running. A reply that is not a plan gives null: the local view stays.
import {
  buildReadingPlanPrompt,
  type ReadingPlanReply,
  type ReadingPlanRequest
} from '../../../shared/fleet/reading/reading-plan'
import { parseReadingPlan } from '../../../shared/fleet/reading/reading-plan-check'
import { runHaiku, type TabChatHost } from '../tab-chat/tab-chat-ask'

export async function planReading(
  host: TabChatHost,
  request: ReadingPlanRequest,
  signal?: AbortSignal
): Promise<ReadingPlanReply> {
  const raw = await runHaiku(
    host,
    `fleet-reading-plan:${request.pageId}`,
    buildReadingPlanPrompt(request),
    signal
  )
  return {
    plan: parseReadingPlan(
      raw,
      request.blocks.map((block) => ({ id: block.id, kind: block.kind })),
      request.wiki ? 'wiki' : undefined
    )
  }
}
