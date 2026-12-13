import type { AgentSessionRecord } from '../../../shared/agent-session/lifecycle/agent-session-record'
import type { StructuredChatNamingDeps } from '../../native-chat/conversation-naming/structured-chat-naming-types'
import { getRepoIdFromWorktreeId } from '../../../shared/worktree/id'
import {
  chatNamingForProject,
  shapeTitle,
  withTitleStyle,
  type ChatNamingConfig
} from '../../../shared/fleet/chat-naming/chat-naming-style'
import { getChatNamingConfig } from './chat-naming-config-store'

// Upstream clamps the naming input to this many characters; the style must fit inside it.
const NAMING_INPUT_LIMIT = 4000

/** The project's naming choices for a chat; its workspace id starts with the project id. */
export function chatNamingFor(
  record: AgentSessionRecord,
  getConfig: () => ChatNamingConfig = getChatNamingConfig
) {
  return chatNamingForProject(getConfig(), getRepoIdFromWorktreeId(record.location.workspaceId))
}

/** Every naming run, first name or later, gets the project's title style. */
export function styledNamingDeps(
  deps: StructuredChatNamingDeps,
  getConfig: () => ChatNamingConfig = getChatNamingConfig
): StructuredChatNamingDeps {
  return {
    ...deps,
    generate: async (record, text, shouldExecute) => {
      const { preset } = chatNamingFor(record, getConfig)
      const result = await deps.generate(
        record,
        withTitleStyle(text, preset, NAMING_INPUT_LIMIT),
        shouldExecute
      )
      return result && 'name' in result ? { name: shapeTitle(result.name, preset) } : result
    }
  }
}
