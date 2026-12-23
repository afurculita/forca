// Forca fork: params for the `fleetCalls.*` runtime methods (fleet/plans/calls.md).
import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'
import {
  CALL_DECISION_TARGETS,
  CALL_NOTE_TARGETS,
  CALL_OTHERS_TARGETS,
  CALL_REVIEW_MODES,
  CALL_TASK_TARGETS
} from '../../fleet/calls/calls-config'

const callId = () => z.string().regex(/^[a-f0-9]{12}$/, 'Unknown call id')
const owner = () => z.string().trim().min(1).max(512)
const states = ['new', 'assigned', 'extracted', 'reviewed', 'applied', 'ignored'] as const

export const FleetCallsListParams = lazyZodSchema(() =>
  z.object({
    owner: owner().nullable().optional(),
    state: z.enum(states).optional()
  })
)

export const FleetCallIdParams = lazyZodSchema(() => z.object({ id: callId() }))

export const FleetCallsImportParams = lazyZodSchema(() =>
  z.object({
    fileName: z.string().trim().min(1).max(512),
    // A two-hour call is about 150 KB of text; leave room for verbose caption files.
    text: z.string().min(1).max(8_000_000),
    owner: owner().nullable().optional()
  })
)

export const FleetCallsUpdateParams = lazyZodSchema(() =>
  z.object({
    id: callId(),
    title: z.string().max(512).optional(),
    owner: owner().nullable().optional(),
    state: z.enum(states).optional(),
    speakerNames: z.record(z.string().max(128), z.string().max(128)).optional()
  })
)

export const FleetCallsConfigParams = lazyZodSchema(() =>
  z.object({
    krispEnabled: z.boolean().optional(),
    myName: z.string().trim().max(200).nullable().optional(),
    krispFolder: z.string().trim().min(1).max(4096).optional(),
    repoId: z.string().trim().min(1).max(512).optional(),
    project: z
      .object({
        tasks: z.enum(CALL_TASK_TARGETS).optional(),
        othersItems: z.enum(CALL_OTHERS_TARGETS).optional(),
        decisions: z.enum(CALL_DECISION_TARGETS).optional(),
        notes: z.enum(CALL_NOTE_TARGETS).optional(),
        notesFolder: z.string().trim().min(1).max(4096).nullable().optional(),
        review: z.enum(CALL_REVIEW_MODES).optional(),
        matchWords: z.array(z.string().trim().min(1).max(100)).max(100).optional(),
        matchDomains: z.array(z.string().trim().min(1).max(253)).max(50).optional()
      })
      .optional()
  })
)

export const FleetCallsReviewParams = lazyZodSchema(() =>
  z.object({
    id: callId(),
    changes: z
      .array(
        z.object({
          itemId: z.string().regex(/^i\d{1,4}$/, 'Unknown item id'),
          review: z.enum(['pending', 'kept', 'dropped']).optional(),
          text: z.string().max(1000).optional(),
          due: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
            .nullable()
            .optional()
        })
      )
      .min(1)
      .max(200)
  })
)

export const FleetCallsSearchParams = lazyZodSchema(() =>
  z.object({
    query: z.string().trim().min(1).max(500),
    owner: owner().nullable().optional(),
    limit: z.number().int().min(1).max(200).optional()
  })
)

export const FleetCallsPrepParams = lazyZodSchema(() => z.object({ owner: owner() }))
