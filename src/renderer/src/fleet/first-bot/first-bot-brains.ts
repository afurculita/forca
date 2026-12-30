// Forca fork: what can power a first bot on this computer, in the order the first-bot screen
// offers it. Read from the same agent menu New bot uses, so nothing is detected twice.
import { BOT_NEW_AGENT_PRIORITY, type BotAgent } from '../../../../shared/bot-types'
import {
  botAgentChoices,
  type BotAgentMenuModel
} from '../../../../shared/bots/settings/bot-agent-choices'

/** An agent row: `ready` when it can start now, else Forca has to install it first. */
export type FirstBotAgentRow = { agent: BotAgent; ready: boolean }

/** Ready agents first (the host's default leading), then those that install first, each in bot priority. */
export function firstBotAgentRows(
  model: BotAgentMenuModel,
  defaultAgent: string | null | undefined
): FirstBotAgentRow[] {
  if (model.state !== 'settled') {
    return []
  }
  // The same lists New bot reads: every agent a bot can chat on here, and those ready without an install.
  const ready = new Set(botAgentChoices(model, undefined, true))
  const rank = (agent: BotAgent): number => {
    if (agent === defaultAgent) {
      return -1
    }
    const index = (BOT_NEW_AGENT_PRIORITY as readonly string[]).indexOf(agent)
    return index === -1 ? BOT_NEW_AGENT_PRIORITY.length : index
  }
  return botAgentChoices(model)
    .map((agent) => ({ agent, ready: ready.has(agent) }))
    .sort((a, b) => Number(b.ready) - Number(a.ready) || rank(a.agent) - rank(b.agent))
}

/** OpenCode's model that costs nothing and needs no account, from its live list; null when none is. */
export function pickFreeOpenCodeModel(models: readonly { id: string }[]): string | null {
  // The free list changes over time, so it is read live and never pinned.
  const free = models.filter(
    ({ id }) => /-free(?:$|[/:@])/i.test(id) || /(?:^|\/)big-pickle(?:$|[/:@])/i.test(id)
  )
  return (free.find(({ id }) => id.startsWith('opencode/')) ?? free[0])?.id ?? null
}
