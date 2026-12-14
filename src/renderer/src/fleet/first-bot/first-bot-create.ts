// Forca fork: what Create on the first-bot screen sends to bots.create.
import type { BotAgent } from '../../../../shared/bot-types'
import { mascotAvatar } from '../../../../shared/bot-avatar'
import type { BotCreateParams } from '../../../../shared/rpc-contract/bots-params'
import type { FirstBotDraft } from './first-bot-starters'
import { i18n } from '@/i18n/i18n'
import { firstBotTemplateId } from '../../../../shared/fleet/first-bot/first-bot-kickoff'

export const FREE_KEY = 'free'
export type BrainKey = BotAgent | typeof FREE_KEY

/** The params Create sends: the picked agent, the free model when that row is picked, the draft. */
export function firstBotCreateParams(
  brain: BrainKey,
  /** The free row's pinned model, from its status. */
  status: { model?: string } | undefined,
  draft: FirstBotDraft
): BotCreateParams {
  const purpose = draft.purpose.trim()
  return {
    name: draft.name.trim(),
    agent: brain === FREE_KEY ? 'opencode' : brain,
    ...(brain === FREE_KEY && status?.model ? { launch: { model: status.model } } : {}),
    ...(purpose ? { seed: { purpose } } : {}),
    // A mascot is stored as `mascot:<id>`; a bare id would read as an emoji.
    ...(draft.mascot ? { avatar: mascotAvatar(draft.mascot) } : {}),
    ...(draft.color ? { avatarColor: draft.color } : {}),
    // Marks the bot so its first turn greets with three first tasks, in the app's language.
    fromTemplate: { id: firstBotTemplateId(i18n.resolvedLanguage ?? i18n.language), skills: [] }
  }
}
