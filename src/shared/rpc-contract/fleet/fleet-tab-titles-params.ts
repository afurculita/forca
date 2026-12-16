// Forca fork: params for `fleetTabTitles.name` (short AI names for the sidebar's tabs).
import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'
import {
  TAB_TITLES_BATCH,
  TAB_TITLE_KINDS,
  TAB_TITLE_SOURCE_CHARS,
  TAB_TITLE_TEXT_CHARS
} from '../../fleet/tab-titles/tab-titles-prompt'

export const FleetTabTitlesNameParams = lazyZodSchema(() =>
  z.object({
    tabs: z
      .array(
        z.object({
          id: z.string().min(1).max(500),
          kind: z.enum(TAB_TITLE_KINDS),
          title: z.string().max(TAB_TITLE_SOURCE_CHARS),
          where: z.string().max(TAB_TITLE_SOURCE_CHARS).optional(),
          text: z.string().max(TAB_TITLE_TEXT_CHARS).optional()
        })
      )
      .min(1)
      .max(TAB_TITLES_BATCH)
  })
)
