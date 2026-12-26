// Forca fork: the calls store, one folder per call under ~/.orca/calls (fleet/plans/calls.md).
// Never inside a repo: transcripts hold the person's own plans and talk.
// No Electron import: the headless runtime reaches this file too.
import { createHash } from 'node:crypto'
import { z } from 'zod'
import { lazyZodSchema } from '../../../shared/schema/lazy-zod-schema'
import { homedir } from 'node:os'
import { copyFile, mkdir, readdir, readFile, stat } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { connectorStateFolder } from '../../bots/core/profile-state-root'
import { writeFileAtomic } from '../trackers/atomic-write'
import type {
  CallMeta,
  CallSource,
  CallState,
  CallTranscript,
  ParsedCall
} from '../../../shared/fleet/calls/call-types'
import {
  CALL_DECISION_TARGETS,
  CALL_NOTE_TARGETS,
  CALL_OTHERS_TARGETS,
  CALL_REVIEW_MODES,
  CALL_TASK_TARGETS,
  type CallProjectSettings,
  type CallsConfig,
  defaultKrispFolder
} from '../../../shared/fleet/calls/calls-config'

export function callsRoot(): string {
  return connectorStateFolder('calls')
}

const CONFIG_FILE = 'config.json'
const META_FILE = 'meta.json'
const TRANSCRIPT_FILE = 'transcript.json'
const ID_PATTERN = /^[a-f0-9]{12}$/

export class CallUserError extends Error {
  override name = 'CallUserError'
}

export function callIdFor(source: CallSource, sourceKey: string): string {
  return createHash('sha256').update(`${source}:${sourceKey}`).digest('hex').slice(0, 12)
}

export function callFolder(root: string, id: string): string {
  if (!ID_PATTERN.test(id)) {
    throw new CallUserError(`No call with id "${id}".`)
  }
  return join(root, id)
}

const CALL_STATES = ['new', 'assigned', 'extracted', 'reviewed', 'applied', 'ignored'] as const

const transcriptSchema = lazyZodSchema(() =>
  z.object({
    segments: z.array(
      z.object({ speaker: z.string(), startMs: z.number().nullable(), text: z.string() })
    )
  })
)

const metaSchema = lazyZodSchema(() =>
  z.object({
    id: z.string(),
    source: z.enum(['krisp', 'file']),
    sourceKey: z.string(),
    title: z.string(),
    startedAt: z.string().nullable(),
    durationMs: z.number().nullable(),
    owner: z.string().nullable(),
    state: z.enum(CALL_STATES),
    speakerNames: z.record(z.string(), z.string()),
    importedAt: z.string()
  })
)

const savedConfigSchema = lazyZodSchema(() =>
  z.object({
    krisp: z.object({ enabled: z.boolean(), folder: z.string() }).partial().optional(),
    myName: z.string().nullable().optional(),
    projects: z
      .record(
        z.string(),
        z
          .object({
            tasks: z.enum(CALL_TASK_TARGETS),
            othersItems: z.enum(CALL_OTHERS_TARGETS),
            decisions: z.enum(CALL_DECISION_TARGETS),
            notes: z.enum(CALL_NOTE_TARGETS),
            notesFolder: z.string().nullable(),
            review: z.enum(CALL_REVIEW_MODES),
            matchWords: z.array(z.string()),
            matchDomains: z.array(z.string())
          })
          .partial()
      )
      .optional()
  })
)

/** A JSON file read through its schema; missing, broken or unknown-shaped files read as null. */
export async function readJson<T>(path: string, schema: z.ZodType<T>): Promise<T | null> {
  try {
    return schema.safeParse(JSON.parse(await readFile(path, 'utf8'))).data ?? null
  } catch {
    return null
  }
}

export async function readCallsConfig(root: string): Promise<CallsConfig> {
  const saved = await readJson(join(root, CONFIG_FILE), savedConfigSchema)
  return {
    krisp: {
      enabled: saved?.krisp?.enabled ?? true,
      folder: saved?.krisp?.folder || defaultKrispFolder(homedir())
    },
    myName: saved?.myName ?? null,
    projects: saved?.projects ?? {}
  }
}

export type CallsConfigPatch = {
  myName?: string | null
  krispEnabled?: boolean
  krispFolder?: string
  repoId?: string
  project?: Partial<CallProjectSettings>
}

export async function updateCallsConfig(
  root: string,
  patch: CallsConfigPatch
): Promise<CallsConfig> {
  const config = await readCallsConfig(root)
  if (patch.krispEnabled !== undefined) {
    config.krisp.enabled = patch.krispEnabled
  }
  if (patch.krispFolder !== undefined) {
    config.krisp.folder = patch.krispFolder
  }
  if (patch.myName !== undefined) {
    config.myName = patch.myName?.trim() || null
  }
  if (patch.repoId && patch.project) {
    config.projects[patch.repoId] = { ...config.projects[patch.repoId], ...patch.project }
  }
  await writeFileAtomic(join(root, CONFIG_FILE), `${JSON.stringify(config, null, 2)}\n`)
  return config
}

export async function listCalls(root: string): Promise<CallMeta[]> {
  let names: string[]
  try {
    names = await readdir(root)
  } catch {
    return []
  }
  const metas = await Promise.all(
    names
      .filter((name) => ID_PATTERN.test(name))
      .map((name) => readJson(join(root, name, META_FILE), metaSchema))
  )
  return metas
    .filter((meta): meta is CallMeta => meta !== null)
    .sort((a, b) => (b.startedAt ?? b.importedAt).localeCompare(a.startedAt ?? a.importedAt))
}

export async function readCall(
  root: string,
  id: string
): Promise<{ meta: CallMeta; transcript: CallTranscript }> {
  const folder = callFolder(root, id)
  const meta = await readJson(join(folder, META_FILE), metaSchema)
  const transcript = await readJson(join(folder, TRANSCRIPT_FILE), transcriptSchema)
  if (!meta || !transcript) {
    throw new CallUserError(`No call with id "${id}".`)
  }
  return { meta, transcript }
}

export type ImportCallInput = {
  source: CallSource
  sourceKey: string
  parsed: ParsedCall
  fallbackTitle: string
  owner?: string | null
  /** The original file, kept as it came in. Either a path to copy or text to write. */
  original: { path: string } | { name: string; text: string }
  now?: Date
}

/** Saves a call. A call seen before (same source and key) is left as it is. */
export async function importCall(
  root: string,
  input: ImportCallInput
): Promise<{ meta: CallMeta; added: boolean }> {
  const id = callIdFor(input.source, input.sourceKey)
  const folder = callFolder(root, id)
  const existing = await readJson(join(folder, META_FILE), metaSchema)
  if (existing) {
    return { meta: existing, added: false }
  }
  const owner = input.owner ?? null
  const meta: CallMeta = {
    id,
    source: input.source,
    sourceKey: input.sourceKey,
    title: input.parsed.title?.trim() || input.fallbackTitle,
    startedAt: input.parsed.startedAt,
    durationMs: input.parsed.durationMs,
    owner,
    state: owner ? 'assigned' : 'new',
    speakerNames: {},
    importedAt: (input.now ?? new Date()).toISOString()
  }
  await mkdir(join(folder, 'source'), { recursive: true })
  const original = input.original
  await ('path' in original
    ? copyFile(original.path, join(folder, 'source', basename(original.path)))
    : writeFileAtomic(join(folder, 'source', basename(original.name)), original.text))
  await writeFileAtomic(join(folder, TRANSCRIPT_FILE), JSON.stringify(input.parsed.transcript))
  // meta.json last: a call shows in the list only once all its files are there.
  await writeFileAtomic(join(folder, META_FILE), `${JSON.stringify(meta, null, 2)}\n`)
  return { meta, added: true }
}

export type CallPatch = {
  title?: string
  owner?: string | null
  state?: CallState
  speakerNames?: Record<string, string>
}

export async function updateCall(root: string, id: string, patch: CallPatch): Promise<CallMeta> {
  const { meta } = await readCall(root, id)
  const next: CallMeta = { ...meta }
  if (patch.title !== undefined) {
    next.title = patch.title.trim() || meta.title
  }
  if (patch.owner !== undefined) {
    next.owner = patch.owner
    // Picking an owner moves a new call on; clearing it sends it back to the inbox.
    if (patch.state === undefined && (meta.state === 'new' || meta.state === 'assigned')) {
      next.state = patch.owner ? 'assigned' : 'new'
    }
  }
  if (patch.state !== undefined) {
    next.state = patch.state
  }
  if (patch.speakerNames) {
    const names = { ...meta.speakerNames }
    for (const [label, name] of Object.entries(patch.speakerNames)) {
      if (name.trim()) {
        names[label] = name.trim()
      } else {
        delete names[label]
      }
    }
    next.speakerNames = names
  }
  await writeFileAtomic(join(callFolder(root, id), META_FILE), `${JSON.stringify(next, null, 2)}\n`)
  return next
}

/** True when the path is a folder that exists. */
export async function isFolder(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory()
  } catch {
    return false
  }
}
