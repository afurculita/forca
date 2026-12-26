// Forca fork: which bot a chat belongs to, so task history names the bot and Tasks finds a bot's
// chats (fleet/plans/tasks-redesign.md, "In bots").
import type { Bot } from '../../../../shared/bot-types'
import { botOfHomeWorkspace } from '../../../../shared/bots/workspaces/bot-homes'
import { folderWorkspaceKey } from '../../../../shared/workspace/identity/workspace-scope'
import { registeredAgentMemoryStore } from '../../../agent-memory/agent-memory-store-registry'
import { getStructuredAgentSessionHost } from '../../../native-chat/agent-session-wire/host/structured-agent-session-registry'

/** This host's bots, from the store the runtime registered when it was built. */
function hostBots(): readonly Bot[] {
  try {
    return registeredAgentMemoryStore()?.getBots?.() ?? []
  } catch {
    return []
  }
}

/** The bot whose home holds this chat on this host; null for any other chat. */
export function botOfSession(sessionId: string, bots: readonly Bot[] = hostBots()): Bot | null {
  try {
    const record = getStructuredAgentSessionHost()?.deps.store.getRecord(sessionId)
    return botOfHomeWorkspace(bots, record?.location.workspaceId)
  } catch {
    return null
  }
}

/** Every chat this host keeps in the bot's home, its Home included. */
export function botSessionIds(bot: Pick<Bot, 'folderWorkspaceId'>): string[] {
  try {
    const home = folderWorkspaceKey(bot.folderWorkspaceId)
    const records = getStructuredAgentSessionHost()?.deps.store.listConversations() ?? []
    return records
      .filter((record) => record.location.workspaceId === home)
      .map((record) => record.sessionId)
  } catch {
    return []
  }
}
