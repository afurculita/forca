// Forca fork: params for the `fleetSessionPause.*` runtime methods (fleet/plans/pause-session.md).
import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'

const sessionId = () => z.string().regex(/^[\w-][\w.-]{0,199}$/)

export const FleetSessionPauseIdParams = lazyZodSchema(() => z.object({ sessionId: sessionId() }))

export const FleetSessionPauseParams = lazyZodSchema(() =>
  z.object({ sessionId: sessionId(), level: z.enum(['hold', 'freeze']) })
)
