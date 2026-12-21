// Forca fork: a call's pulled-out items (extract.json) and its notes file, next to the call in the
// calls store (fleet/plans/calls.md, phase 2).
import { join } from 'node:path'
import { z } from 'zod'
import { lazyZodSchema } from '../../../shared/schema/lazy-zod-schema'
import {
  CALL_ITEM_KINDS,
  type CallExtract,
  type CallItemReview
} from '../../../shared/fleet/calls/call-items'
import { writeFileAtomic } from '../trackers/atomic-write'
import { CallUserError, callFolder, readJson } from './calls-store'

const EXTRACT_FILE = 'extract.json'

const extractSchema = lazyZodSchema(() =>
  z.object({
    summary: z.string(),
    model: z.string(),
    extractedAt: z.string(),
    items: z.array(
      z.object({
        id: z.string(),
        kind: z.enum(CALL_ITEM_KINDS),
        text: z.string(),
        owner: z.string().nullable(),
        due: z.string().nullable(),
        taskKey: z.string().nullable(),
        quote: z.string(),
        startMs: z.number().nullable(),
        speaker: z.string(),
        review: z.enum(['pending', 'kept', 'dropped']),
        applied: z
          .object({
            target: z.enum(['task', 'comment', 'decision', 'notes']),
            ref: z.string(),
            at: z.string()
          })
          .nullable()
      })
    )
  })
)

export async function readCallExtract(root: string, id: string): Promise<CallExtract | null> {
  return readJson(join(callFolder(root, id), EXTRACT_FILE), extractSchema)
}

export async function writeCallExtract(
  root: string,
  id: string,
  extract: CallExtract
): Promise<void> {
  await writeFileAtomic(
    join(callFolder(root, id), EXTRACT_FILE),
    `${JSON.stringify(extract, null, 2)}\n`
  )
}

export type CallItemPatch = { review?: CallItemReview; text?: string; due?: string | null }

/** Keep, drop or reword items before Apply. An applied item no longer changes. */
export async function reviewCallItems(
  root: string,
  id: string,
  changes: readonly { itemId: string; patch: CallItemPatch }[]
): Promise<CallExtract> {
  const extract = await readCallExtract(root, id)
  if (!extract) {
    throw new CallUserError('Pull out the items first.')
  }
  const byId = new Map(changes.map((change) => [change.itemId, change.patch]))
  for (const itemId of byId.keys()) {
    if (!extract.items.some((item) => item.id === itemId)) {
      throw new CallUserError(`No item "${itemId}" in this call.`)
    }
  }
  const next: CallExtract = {
    ...extract,
    items: extract.items.map((item) => {
      const patch = byId.get(item.id)
      if (!patch || item.applied) {
        return item
      }
      return {
        ...item,
        ...(patch.review ? { review: patch.review } : {}),
        ...(patch.text?.trim() ? { text: patch.text.trim() } : {}),
        ...(patch.due !== undefined ? { due: patch.due } : {})
      }
    })
  }
  await writeCallExtract(root, id, next)
  return next
}

/** The notes file kept next to the call, when the project keeps notes in the calls store. */
export function callNotesPath(root: string, id: string): string {
  return join(callFolder(root, id), 'notes.md')
}
