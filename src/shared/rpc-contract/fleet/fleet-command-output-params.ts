// Forca fork: params for `fleetCommandOutput.tail` (the command cards' live output).
import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'
import {
  COMMAND_OUTPUT_TAIL_MAX_BYTES,
  COMMAND_OUTPUT_TASK_ID
} from '../../fleet/command-output/command-output-text'

export const FleetCommandOutputTailParams = lazyZodSchema(() =>
  z.object({
    taskId: z.string().regex(COMMAND_OUTPUT_TASK_ID),
    bytes: z.number().int().min(1).max(COMMAND_OUTPUT_TAIL_MAX_BYTES).optional()
  })
)
