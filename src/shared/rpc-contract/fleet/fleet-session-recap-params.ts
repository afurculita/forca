// Forca fork: params for the `fleetSessionRecap.*` runtime methods (fleet/plans/session-recap.md).
import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'
import {
  isSessionRecapAwayMinutes,
  isSessionRecapModel,
  type SessionRecapAwayMinutes,
  type SessionRecapModel
} from '../../fleet/session-recap/session-recap-types'

// Factories, not constants: each schema is built lazily, the first time a method parses params.
const sessionId = () => z.string().regex(/^[\w-][\w.-]{0,199}$/)
const text = (max: number) => z.string().max(max)
const count = () => z.number().int().min(0).max(10_000_000)
const agentState = () => z.enum(['working', 'idle', 'done', 'failed', 'stopped'])

const facts = () =>
  z.object({
    files: z
      .array(
        z.object({
          path: text(4096),
          added: count(),
          removed: count(),
          deleted: z.boolean(),
          agents: z.array(text(200)).max(32)
        })
      )
      .max(2000),
    added: count(),
    removed: count(),
    agents: z
      .array(
        z.object({
          id: text(200),
          name: text(400),
          job: text(2000),
          state: agentState(),
          last: text(400).optional(),
          parent: text(200).optional()
        })
      )
      .max(200),
    now: text(400).nullable(),
    working: z.boolean(),
    partial: z.boolean(),
    at: z.number()
  })

const summary = () =>
  z.object({
    headline: text(400),
    done: z.array(text(400)).max(20),
    now: text(400).nullable(),
    needsYou: text(400).nullable(),
    model: text(64),
    at: z.number(),
    cursor: text(400).nullable()
  })

export const FleetSessionRecapIdParams = lazyZodSchema(() => z.object({ sessionId: sessionId() }))

export const FleetSessionRecapFactsParams = lazyZodSchema(() =>
  z.object({ sessionId: sessionId(), facts: facts() })
)

export const FleetSessionRecapSummarizeParams = lazyZodSchema(() =>
  z.object({
    sessionId: sessionId(),
    events: text(20_000),
    cursor: text(400).nullable(),
    facts: facts(),
    previous: summary().optional()
  })
)

export const FleetSessionRecapConfigParams = lazyZodSchema(() =>
  z.object({
    model: z.custom<SessionRecapModel>(isSessionRecapModel, 'Unknown recap model').optional(),
    awayMinutes: z
      .custom<SessionRecapAwayMinutes>(isSessionRecapAwayMinutes, 'Unknown away minutes')
      .optional()
  })
)

export const FleetSessionRecapCatchUpParams = lazyZodSchema(() =>
  z.object({
    sessionId: sessionId(),
    events: text(20_000),
    facts: facts(),
    since: z.number().optional(),
    prompts: count().optional(),
    asked: z.boolean().optional()
  })
)
