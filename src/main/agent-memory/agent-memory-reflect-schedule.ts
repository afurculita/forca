// When the nightly reflect runs: once a day after 03:00 local time, only while the computer is
// fully awake (no dark wake), and only while shared memory is on. One timer waits for the next
// 03:00; a Mac asleep then catches up when it wakes, and a check that finds it not fully awake
// tries again later, waiting longer each time. Each run reads the chats since the previous one; `reflect.json` in the
// memory folder keeps that point, the last slot run and the last outcome for Settings.
import * as z from 'zod'
import { join } from 'node:path'
import { readFile, writeFile } from 'node:fs/promises'
import { tidyUpSlot } from '../../shared/bots/soul-memory/bot-tidy-up'
import { lazyZodSchema } from '../../shared/schema/lazy-zod-schema'
import { systemBackgroundRunPower } from '../bots/automations/bot-background-run-power'
import type { Repo } from '../../shared/repository/repo-types'
import { type ReflectOutcome, reflectAgentMemory } from './agent-memory-reflect'
import type { ReflectGenerate } from './agent-memory-reflect-generate'
import { agentMemoryRoot } from './agent-memory-scopes'
import type { AgentMemoryService } from './agent-memory-service'

const DAY_MS = 24 * 60 * 60_000
/** The first check waits for startup to settle; a check that can't run retries, doubling to 1 h. */
const FIRST_CHECK_MS = 5 * 60_000
const RETRY_MS = { first: 5 * 60_000, max: 60 * 60_000 }

const ReflectStateSchema = lazyZodSchema(() =>
  z.object({
    lastSlot: z.string().optional(),
    through: z.string().optional(),
    last: z
      .object({
        at: z.string(),
        chats: z.number(),
        learned: z.number(),
        inbox: z.number(),
        tidied: z.number(),
        stale: z.number(),
        failed: z.array(z.string())
      })
      .optional()
  })
)

export type ReflectState = { lastSlot?: string; through?: string; last?: ReflectOutcome }

const statePath = (): string => join(agentMemoryRoot(), 'reflect.json')

export async function readReflectState(): Promise<ReflectState> {
  try {
    const parsed = ReflectStateSchema.safeParse(JSON.parse(await readFile(statePath(), 'utf8')))
    return parsed.success ? parsed.data : {}
  } catch {
    return {}
  }
}

/** "Orca learned 4 things and tidied 6. 2 wait in your inbox." */
export function reflectSummary(outcome: ReflectOutcome): string {
  const parts = [`Orca learned ${outcome.learned} things and tidied ${outcome.tidied}.`]
  if (outcome.inbox > 0) {
    parts.push(`${outcome.inbox} wait in your inbox.`)
  }
  return parts.join(' ')
}

export type ReflectScheduleDeps = {
  memory: () => AgentMemoryService
  generate: ReflectGenerate
  enabled: () => boolean
  known: () => { repos: readonly Repo[]; worktreeIds: readonly string[] }
  /** With sync, only the machine named in `reflect-host` reviews, so two never tidy at once. */
  reflectsHere: () => Promise<boolean>
  /** The morning line, as a desktop notification where there is a desktop. */
  notify: (line: string) => void
}

export function createReflectSchedule(deps: ReflectScheduleDeps) {
  const power = systemBackgroundRunPower()
  let running: Promise<ReflectOutcome> | null = null

  const run = (slot: number | null): Promise<ReflectOutcome> => {
    running ??= (async () => {
      const state = await readReflectState()
      const now = new Date()
      const since = state.through ? new Date(state.through) : new Date(now.getTime() - DAY_MS)
      const outcome = await reflectAgentMemory({
        memory: deps.memory(),
        generate: deps.generate,
        known: deps.known(),
        since,
        now: () => now
      })
      const next: ReflectState = {
        ...state,
        ...(slot === null ? {} : { lastSlot: new Date(slot).toISOString() }),
        // A run that failed outright reads the same chats next time.
        ...(outcome.failed.length === 0 || outcome.learned + outcome.tidied > 0
          ? { through: now.toISOString() }
          : {}),
        last: outcome
      }
      await writeFile(statePath(), `${JSON.stringify(next, null, 2)}\n`, 'utf8')
      return outcome
    })().finally(() => {
      running = null
    })
    return running
  }

  /** Runs when this slot hasn't run and the computer is fully awake. True when nothing is left
   *  to do before the next slot; false when it should look again soon. */
  const check = async (): Promise<boolean> => {
    if (running || !deps.enabled() || !(await deps.reflectsHere())) {
      return !running
    }
    const slot = tidyUpSlot(Date.now())
    const state = await readReflectState()
    if (state.lastSlot && Date.parse(state.lastSlot) >= slot) {
      return true
    }
    if (!power.settled() || !(await power.checkFullWake())) {
      return false
    }
    const outcome = await run(slot)
    if (outcome.learned + outcome.inbox + outcome.tidied > 0) {
      deps.notify(reflectSummary(outcome))
    }
    return true
  }

  let timer: NodeJS.Timeout | null = null
  let retryMs = RETRY_MS.first
  const wait = (ms: number): void => {
    timer = setTimeout(() => {
      void check()
        .catch((error: unknown) => {
          console.warn('[agent-memory] reflect failed', error)
          return true
        })
        .then((done) => {
          if (timer === null) {
            return
          }
          if (done) {
            retryMs = RETRY_MS.first
            // A minute past the next slot, so the slot math never lands on the one just run.
            wait(Math.max(60_000, tidyUpSlot(Date.now()) + DAY_MS - Date.now() + 60_000))
          } else {
            wait(retryMs)
            retryMs = Math.min(retryMs * 2, RETRY_MS.max)
          }
        })
    }, ms)
    timer.unref?.()
  }

  return {
    start: () => {
      if (timer === null) {
        wait(FIRST_CHECK_MS)
      }
    },
    stop: () => {
      if (timer) {
        clearTimeout(timer)
        timer = null
      }
    },
    /** A run now, outside the schedule: Settings' "Review now" and `orca memory reflect`. */
    runNow: () => run(null)
  }
}

export type ReflectSchedule = ReturnType<typeof createReflectSchedule>
