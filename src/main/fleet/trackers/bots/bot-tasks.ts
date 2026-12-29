// Forca fork: Forca Tasks in bots: the tasks a bot's chats are linked to, a task brief sent to its
// Home, and a bot item linking the task it moved to (fleet/plans/tasks-redesign.md, "In bots").
import type { Repo } from '../../../../shared/repository/repo-types'
import type { FleetTaskSummary } from '../../../../shared/fleet/trackers/tracker-types'
import { isBotTask } from '../../../../shared/fleet/trackers/bot-tasks'
import type { RpcContext } from '../../../runtime/rpc/core'
import { InvalidArgumentError } from '../../../runtime/rpc/rpc-argument-errors'
import { runtimeBotChats } from '../../../bots/chats/bot-chat-session'
import { BotSessionRefusedError } from '../../../bots/chats/bot-session-refused-error'
import { resolveItem } from '../../../runtime/rpc/methods/bots/items/write-support'
import { assertItemsOfBot, ownerActor } from '../../../runtime/rpc/methods/bots/items/owner-person'
import { localProjects } from '../overview/fleet-overview'
import { botSessionIds } from './session-bot'

type Runtime = RpcContext['runtime']

/** Open tasks and those done this week that any of the bot's chats is linked to. */
export async function botTasks(
  listRepos: () => Repo[],
  bots: readonly { id: string; folderWorkspaceId: string }[],
  params: { botId: string; sessionIds: readonly string[] },
  nowMs = Date.now()
): Promise<FleetTaskSummary[]> {
  const bot = bots.find((entry) => entry.id === params.botId)
  const ids = new Set([...params.sessionIds, ...(bot ? botSessionIds(bot) : [])])
  if (ids.size === 0) {
    return []
  }
  const projects = await localProjects(listRepos)
  return projects.flatMap((project) => project.tasks).filter((task) => isBotTask(task, ids, nowMs))
}

function botOf(runtime: Runtime, botId: string) {
  runtime.parts.bots.records.assertEnabled()
  const bot = runtime.parts.bots.records.list().find((entry) => entry.id === botId)
  if (!bot) {
    throw new InvalidArgumentError('bot_not_found')
  }
  return bot
}

/** Sends the brief to the bot's Home as the owner's message; its Home is made when it has none. */
export async function sendToBotHome(
  runtime: Runtime,
  botId: string,
  prompt: string
): Promise<{ sessionId: string }> {
  const bot = botOf(runtime, botId)
  const { sessionId, outcome } = await runtimeBotChats(runtime).sendToChat(bot.id, 'owner', prompt)
  if (outcome.kind === 'refused') {
    throw new BotSessionRefusedError(bot.agent, outcome.refusal)
  }
  return { sessionId }
}

/**
 * Links a Forca task to a bot item, as a `forca-task:///` link the item keeps with its web links.
 * Written as the item's own bot in its own chat, so it mails no one; only the owner may ask.
 */
export async function linkBotItemTask(
  context: RpcContext,
  params: { botId: string; item: string; ref: string }
): Promise<{ ok: true }> {
  ownerActor(context)
  const { botItems } = context.runtime.parts.bots
  const store = botItems.store()
  const item = await resolveItem(store, params.item)
  assertItemsOfBot(params.botId, [item])
  await store.link(item.uid, [{ kind: 'url', ref: params.ref }], {
    kind: 'bot',
    botId: item.ownerBotId,
    chatId: item.chatId
  })
  botItems.changed([item])
  return { ok: true }
}
