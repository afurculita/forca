// Forca fork: what Create on the first-bot screen sends to bots.create.
import type { BotAgent } from '../../../../shared/bot-types'
import type { BotCreateParams } from '../../../../shared/rpc-contract/bots-params'
import type { FirstBotDraft } from './first-bot-starters'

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
    ...(draft.mascot ? { avatar: draft.mascot } : {}),
    ...(draft.color ? { avatarColor: draft.color } : {})
  }
}
