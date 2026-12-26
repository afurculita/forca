// Forca fork: params for Forca Tasks in bots: a bot's tasks, a task brief sent to its Home, and a
// bot item linking a task (fleet/plans/tasks-redesign.md, "In bots").
import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'

const id = () => z.string().trim().min(1).max(512)

/** `sessionIds`: chats the caller knows are the bot's (its Home on another host); this host adds
 *  every chat it keeps in the bot's home. */
export const FleetBotTasksParams = lazyZodSchema(() =>
  z.object({ botId: id(), sessionIds: z.array(id()).max(500) })
)

export const FleetSendToBotParams = lazyZodSchema(() =>
  z.object({ botId: id(), prompt: z.string().trim().min(1).max(40_000) })
)

export const FleetBotItemLinkTaskParams = lazyZodSchema(() =>
  z.object({
    botId: id(),
    item: id(),
    ref: z.string().trim().startsWith('forca-task:///').max(2048)
  })
)
