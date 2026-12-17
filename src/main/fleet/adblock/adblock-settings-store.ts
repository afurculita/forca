// Forca fork: the ad blocker's settings, kept in <userData>/forca-adblock/settings.json. Read once
// at start, since every request asks for them.
import { readFileSync } from 'node:fs'
import { mkdir, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  parseAdblockSettings,
  type AdblockSettings
} from '../../../shared/fleet/adblock/adblock-types'
import { adblockDir } from './adblock-lists'

let current: AdblockSettings | null = null
let writes: Promise<void> = Promise.resolve()

function filePath(): string {
  return join(adblockDir(), 'settings.json')
}

export function readAdblockSettings(): AdblockSettings {
  if (!current) {
    let saved: unknown = null
    try {
      saved = JSON.parse(readFileSync(filePath(), 'utf8'))
    } catch {
      // No file yet: Brave's defaults.
    }
    current = parseAdblockSettings(saved)
  }
  return current
}

/** Applies a change and saves it; saves run one at a time, in order. */
export function writeAdblockSettings(change: Partial<AdblockSettings>): AdblockSettings {
  const next = parseAdblockSettings({ ...readAdblockSettings(), ...change })
  current = next
  const save = async (): Promise<void> => {
    await mkdir(adblockDir(), { recursive: true })
    const path = filePath()
    await writeFile(`${path}.tmp`, JSON.stringify(next, null, 2))
    await rename(`${path}.tmp`, path)
  }
  writes = writes.then(save, save).catch((error: unknown) => {
    console.warn('[adblock] settings were not saved:', error)
  })
  return next
}
