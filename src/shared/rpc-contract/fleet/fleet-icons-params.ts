// Forca fork: params for the `fleetIcons.*` runtime methods ("Find icons", fleet/plans/spaces-rooms.md).
import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'
import {
  ICON_AI_DESCRIPTION_CHARS,
  ICON_AI_MAX_ICON_NAMES,
  ICON_AI_README_CHARS
} from '../../fleet/spaces-icons/icon-ai-pick'

export const FleetIconsAiPickParams = lazyZodSchema(() =>
  z.object({
    repoId: z.string().min(1).max(500),
    name: z.string().max(200),
    description: z.string().max(ICON_AI_DESCRIPTION_CHARS),
    readme: z.string().max(ICON_AI_README_CHARS),
    iconNames: z
      .array(z.string().regex(/^[A-Za-z][A-Za-z0-9]{0,39}$/))
      .min(1)
      .max(ICON_AI_MAX_ICON_NAMES)
  })
)
