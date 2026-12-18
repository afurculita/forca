// Forca fork: runs "Test me" for one wiki article (fleet/plans/wikipedia.md, step 6). Haiku, on a
// lane per page, so asking again for new questions replaces the run still going.
import {
  buildQuizPrompt,
  parseQuizReply,
  type ReadingQuizReply,
  type ReadingQuizRequest
} from '../../../shared/fleet/reading/reading-quiz'
import { runHaiku, type TabChatHost } from '../tab-chat/tab-chat-ask'

export async function quizReading(
  host: TabChatHost,
  request: ReadingQuizRequest,
  signal?: AbortSignal
): Promise<ReadingQuizReply> {
  const raw = await runHaiku(
    host,
    `fleet-reading-quiz:${request.pageId}`,
    buildQuizPrompt(request),
    signal
  )
  return { questions: parseQuizReply(raw, request.sections) }
}
