import { app } from 'electron'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { lazyZodSchema } from '../../../shared/schema/lazy-zod-schema'
import type { RelayServerChoice } from '../../../shared/fleet/relay-server'
import { setSavedRelayServer } from './relay-server-choice'

// Forca fork (LOCAL-349): the Settings relay server choice, kept beside the app's settings.
// Files saved before 'orca-sign-in' existed hold 'orca' or 'own' and still read as they are.

function choiceSchema() {
  return z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('orca') }),
    z.object({ kind: z.literal('own'), signInUrl: z.string(), relayUrl: z.string() }),
    z.object({ kind: z.literal('orca-sign-in'), relayUrl: z.string(), tokenUrl: z.string() })
  ])
}

const RelayServerChoiceSchema = lazyZodSchema(choiceSchema)
const StoreSchema = lazyZodSchema(() => z.object({ choice: choiceSchema().optional() }))

function storePath(): string {
  return join(app.getPath('userData'), 'fleet-relay-server.json')
}

export function parseRelayServerChoice(value: unknown): RelayServerChoice | null {
  const parsed = RelayServerChoiceSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}

async function loadRelayServerChoice(): Promise<RelayServerChoice | null> {
  try {
    const parsed = StoreSchema.safeParse(JSON.parse(await readFile(storePath(), 'utf8')))
    return parsed.success ? (parsed.data.choice ?? null) : null
  } catch {
    return null
  }
}

let loaded: Promise<void> = Promise.resolve()

/**
 * Started before the app is ready: a few-byte read that ends long before the relay host's first
 * install, which waits for the window and the proxy.
 */
export function startLoadingRelayServerChoice(): void {
  loaded = loadRelayServerChoice().then(setSavedRelayServer)
}

export function whenRelayServerChoiceLoaded(): Promise<void> {
  return loaded
}

export async function saveRelayServerChoice(choice: RelayServerChoice): Promise<void> {
  await writeFile(storePath(), JSON.stringify({ choice }, null, 2))
}
