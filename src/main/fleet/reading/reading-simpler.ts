// Forca fork: runs "Simpler" for one wiki section (fleet/plans/wikipedia.md, step 3). Haiku, on a
// lane per section, so asking again for the same section replaces the run still going.
import {
  buildSimplerPrompt,
  parseSimplerReply,
  type ReadingSimplerReply,
  type ReadingSimplerRequest
} from '../../../shared/fleet/reading/reading-simpler'
import { runHaiku, type TabChatHost } from '../tab-chat/tab-chat-ask'

export async function simplifyReading(
  host: TabChatHost,
  request: ReadingSimplerRequest,
  signal?: AbortSignal
): Promise<ReadingSimplerReply> {
  const raw = await runHaiku(
    host,
    `fleet-reading-simpler:${request.pageId}:${request.sectionId}`,
    buildSimplerPrompt(request),
    signal
  )
  return { paragraphs: parseSimplerReply(raw) }
}
