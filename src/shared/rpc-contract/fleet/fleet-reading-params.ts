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
import {
  CLAIM_MAX_CHARS,
  CLAIM_MIN_CHARS,
  CLAIM_SOURCE_URLS,
  CLAIM_URL_CHARS
} from '../../fleet/reading/reading-claim'
import {
  QUIZ_INPUT_CHARS,
  QUIZ_LABEL_CHARS,
  QUIZ_MAX_SECTIONS,
  QUIZ_SECTION_ID_CHARS
} from '../../fleet/reading/reading-quiz'
import {
  SIMPLER_INPUT_CHARS,
  SIMPLER_LABEL_CHARS,
  SIMPLER_SECTION_ID_CHARS
} from '../../fleet/reading/reading-simpler'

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

/** `fleetReading.simpler`: one wiki section in plain words (fleet/plans/wikipedia.md, step 3). */
export const FleetReadingSimplerParams = lazyZodSchema(() =>
  z.object({
    pageId: z.string().min(1).max(500),
    sectionId: z.string().min(1).max(SIMPLER_SECTION_ID_CHARS),
    title: z.string().max(SIMPLER_LABEL_CHARS),
    heading: z.string().max(SIMPLER_LABEL_CHARS),
    text: z.string().min(1).max(SIMPLER_INPUT_CHARS),
    lang: z.string().max(20)
  })
)

/** `fleetReading.quiz`: "Test me" questions about a wiki article (fleet/plans/wikipedia.md, step 6). */
export const FleetReadingQuizParams = lazyZodSchema(() =>
  z.object({
    pageId: z.string().min(1).max(500),
    title: z.string().max(QUIZ_LABEL_CHARS),
    lang: z.string().max(20),
    sections: z
      .array(
        z.object({
          id: z.string().min(1).max(QUIZ_SECTION_ID_CHARS),
          heading: z.string().max(QUIZ_LABEL_CHARS),
          text: z.string().min(1).max(QUIZ_INPUT_CHARS)
        })
      )
      .min(1)
      .max(QUIZ_MAX_SECTIONS)
  })
)

/** `fleetReading.checkClaim`: a claim checked on Wikipedia or in a footnote's source (step 4). */
export const FleetReadingClaimParams = lazyZodSchema(() =>
  z.object({
    pageId: z.string().min(1).max(500),
    claim: z.string().trim().min(CLAIM_MIN_CHARS).max(CLAIM_MAX_CHARS),
    lang: z.string().max(20).optional(),
    sourceUrls: z.array(z.string().url().max(CLAIM_URL_CHARS)).max(CLAIM_SOURCE_URLS).optional()
  })
)
