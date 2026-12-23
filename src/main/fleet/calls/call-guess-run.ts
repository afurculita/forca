// Forca fork: makes and keeps the project guess for new calls (fleet/plans/calls.md, phase 3).
// The guess sits in <call>/guess.json and is made again when projects or match rules change.
import { basename, join } from 'node:path'
import { z } from 'zod'
import { lazyZodSchema } from '../../../shared/schema/lazy-zod-schema'
import type { Repo } from '../../../shared/repository/repo-types'
import type { CallMeta } from '../../../shared/fleet/calls/call-types'
import { callProjectSettings } from '../../../shared/fleet/calls/calls-config'
import {
  guessCallProject,
  guessRulesStamp,
  type CallGuess,
  type CallGuessProject
} from '../../../shared/fleet/calls/call-guess'
import { prefixesOf } from '../../../shared/fleet/trackers/task-keys'
import { localKeysOf } from '../trackers/local/local-task-keys'
import { writeFileAtomic } from '../trackers/atomic-write'
import { callFolder, readCall, readCallsConfig, readJson } from './calls-store'
import { calendarEventAt } from './call-calendar'

const GUESS_FILE = 'guess.json'

export type SavedCallGuess = { stamp: string; guess: CallGuess | null; event: string | null }

const savedSchema = lazyZodSchema(() =>
  z.object({
    stamp: z.string(),
    guess: z
      .object({ owner: z.string(), score: z.number(), reasons: z.array(z.string()) })
      .nullable(),
    event: z.string().nullable()
  })
)

export async function readCallGuess(root: string, id: string): Promise<SavedCallGuess | null> {
  return readJson(join(callFolder(root, id), GUESS_FILE), savedSchema)
}

export async function guessProjects(
  root: string,
  repos: readonly Repo[]
): Promise<CallGuessProject[]> {
  const config = await readCallsConfig(root)
  const keys = await localKeysOf(repos).catch(() => new Map())
  return repos.map((repo) => {
    const settings = callProjectSettings(config, repo.id)
    const repoKeys = keys.get(repo.id)
    return {
      id: repo.id,
      names: [...new Set([repo.displayName, basename(repo.path)])],
      words: settings.matchWords,
      domains: settings.matchDomains,
      prefixes: repoKeys ? prefixesOf(repoKeys) : []
    }
  })
}

async function guessOne(
  root: string,
  meta: CallMeta,
  projects: readonly CallGuessProject[],
  stamp: string
): Promise<void> {
  const { transcript } = await readCall(root, meta.id)
  const event = await calendarEventAt(meta.startedAt, meta.durationMs)
  const guess = guessCallProject(
    {
      title: meta.title,
      text: transcript.segments.map((segment) => segment.text).join('\n'),
      event
    },
    projects
  )
  if (guess && event) {
    guess.reasons.push(`calendar: ${event.title}`)
  }
  const saved: SavedCallGuess = { stamp, guess, event: event?.title ?? null }
  await writeFileAtomic(join(callFolder(root, meta.id), GUESS_FILE), JSON.stringify(saved))
}

let running: Promise<number> | null = null

/** Guesses every unassigned call that has no current guess. Returns how many it made. */
export function refreshCallGuesses(
  root: string,
  calls: readonly CallMeta[],
  repos: readonly Repo[]
): Promise<number> {
  running ??= (async () => {
    const projects = await guessProjects(root, repos)
    const stamp = guessRulesStamp(projects)
    let made = 0
    for (const meta of calls) {
      if (meta.owner !== null || meta.state === 'ignored') {
        continue
      }
      const saved = await readCallGuess(root, meta.id)
      if (saved?.stamp === stamp) {
        continue
      }
      await guessOne(root, meta, projects, stamp).catch(() => undefined)
      made += 1
    }
    return made
  })().finally(() => {
    running = null
  })
  return running
}
