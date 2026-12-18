// Forca fork: whether a chat that worked on a task is still open, for the stale-task check
// (fleet/plans/task-keys-features.md, phase 5). Only a chat a person closed has ended; an idle
// or sleeping chat is still open, and one that cannot be checked counts as open.
import type { OrcaRuntimeService } from '../../../runtime/orca-runtime'
import { observeChatAssignee } from '../../../runtime/orchestration/workers/lifecycle/chat-assignee'
import { isOrcaSessionId } from '../../../../shared/agent-session/identity/orca-session-address'

type Runtime = Pick<OrcaRuntimeService, 'ensureStructuredAgentSessionHost' | 'getOrchestrationDb'>

export async function chatLiveCheck(runtime: Runtime): Promise<(chatId: string) => boolean> {
  await runtime.ensureStructuredAgentSessionHost().catch(() => undefined)
  let db: ReturnType<Runtime['getOrchestrationDb']> | null = null
  try {
    db = runtime.getOrchestrationDb()
  } catch {
    db = null
  }
  return (chatId) => !isOrcaSessionId(chatId) || observeChatAssignee(chatId, db).status !== 'exited'
}
