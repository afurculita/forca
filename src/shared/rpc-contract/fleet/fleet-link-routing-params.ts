// Forca fork: params for `fleetLinkRouting.ask` (which space an unsure link belongs to) and
// `fleetLinkRouting.goTo` (`orca go <url>`).
import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'
import {
  LINK_HAIKU_MAX_SPACES,
  LINK_HAIKU_SPACE_CHARS,
  LINK_HAIKU_TITLE_CHARS,
  LINK_HAIKU_URL_CHARS
} from '../../fleet/link-haiku-prompt'
import { FORCA_URL_MAX_LENGTH } from '../../fleet/forca-url/forca-url-types'

export const FleetLinkRoutingAskParams = lazyZodSchema(() =>
  z.object({
    url: z.string().min(1).max(LINK_HAIKU_URL_CHARS),
    title: z.string().max(LINK_HAIKU_TITLE_CHARS).nullable(),
    spaces: z
      .array(
        z.object({
          id: z.string().min(1).max(200),
          name: z.string().min(1).max(LINK_HAIKU_SPACE_CHARS)
        })
      )
      .min(1)
      .max(LINK_HAIKU_MAX_SPACES)
  })
)

export const FleetLinkRoutingGoToParams = lazyZodSchema(() =>
  z.object({ url: z.string().min(1).max(FORCA_URL_MAX_LENGTH) })
)
