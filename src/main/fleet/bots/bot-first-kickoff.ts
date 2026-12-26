import { botFirstKickoff } from '../../../shared/bots/create/bot-import'
import { firstBotKickoff } from '../../../shared/fleet/first-bot/first-bot-kickoff'

/**
 * Forca fork: upstream's first turn to a new bot, except a bot made on the first-bot screen
 * welcomes its owner with three first tasks. Kept in main so the shared bot schemas (and the
 * workers that load them) never carry the welcome text.
 */
export function forcaBotFirstKickoff(bot: Parameters<typeof botFirstKickoff>[0]): string {
  if (!bot.importedFrom && !bot.sharedFrom) {
    const firstBot = firstBotKickoff(bot.templateId)
    if (firstBot) {
      return firstBot
    }
  }
  return botFirstKickoff(bot)
}
