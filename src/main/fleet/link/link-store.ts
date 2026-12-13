import { app } from 'electron'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { lazyZodSchema } from '../../../shared/schema/lazy-zod-schema'

const LinkStoreSchema = lazyZodSchema(() =>
  z.object({
    lastWorkspaceId: z.string().optional(),
    previousBrowser: z.object({ name: z.string(), path: z.string() }).optional(),
    askedDefaultBrowser: z.boolean().optional()
  })
)

export type LinkStore = z.infer<typeof LinkStoreSchema>

let cached: Promise<LinkStore> | null = null

function storePath(): string {
  return join(app.getPath('userData'), 'fleet-link.json')
}

async function loadFromDisk(): Promise<LinkStore> {
  try {
    const parsed = LinkStoreSchema.safeParse(JSON.parse(await readFile(storePath(), 'utf8')))
    return parsed.success ? parsed.data : {}
  } catch {
    return {}
  }
}

/** Read once from disk, then served from memory; only this module writes the file. */
export function readLinkStore(): Promise<LinkStore> {
  cached ??= loadFromDisk()
  return cached
}

export async function updateLinkStore(update: Partial<LinkStore>): Promise<void> {
  const next = { ...(await readLinkStore()), ...update }
  cached = Promise.resolve(next)
  await writeFile(storePath(), JSON.stringify(next, null, 2))
}
