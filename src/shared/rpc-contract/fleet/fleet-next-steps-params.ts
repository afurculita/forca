// Forca fork: params for `fleetNextSteps.suggest` (buttons for a reply's next steps).
import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'
import {
  NEXT_STEPS_ASK_CHARS,
  NEXT_STEPS_REPLY_CHARS
} from '../../fleet/next-steps/next-steps-prompt'

export const FleetNextStepsSuggestParams = lazyZodSchema(() =>
  z.object({
    sessionId: z.string().min(1).max(500),
    reply: z.string().min(1).max(NEXT_STEPS_REPLY_CHARS),
    ask: z.string().max(NEXT_STEPS_ASK_CHARS).optional()
  })
)
