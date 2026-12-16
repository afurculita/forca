// Forca fork: params for `fleetReading.plan` (the reading view's layout plan).
import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'
import {
  READING_PLAN_AUTHOR_CHARS,
  READING_PLAN_BLOCK_KINDS,
  READING_PLAN_HEAD_CHARS,
  READING_PLAN_LABEL_CHARS,
  READING_PLAN_MAX_BLOCKS,
  READING_PLAN_URL_CHARS
} from '../../fleet/reading/reading-plan'

export const FleetReadingPlanParams = lazyZodSchema(() =>
  z.object({
    pageId: z.string().min(1).max(500),
    url: z.string().max(READING_PLAN_URL_CHARS),
    title: z.string().max(READING_PLAN_LABEL_CHARS),
    blocks: z
      .array(
        z.object({
          id: z.string().min(1).max(40),
          kind: z.enum(READING_PLAN_BLOCK_KINDS),
          head: z.string().max(READING_PLAN_HEAD_CHARS),
          length: z.number().int().min(0).max(100_000_000),
          depth: z.number().int().min(0).max(100).optional(),
          author: z.string().max(READING_PLAN_AUTHOR_CHARS).optional()
        })
      )
      .min(1)
      .max(READING_PLAN_MAX_BLOCKS),
    wiki: z.boolean().optional()
  })
)
