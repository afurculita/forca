// Forca fork: takes in every Krisp call folder (<folder>/<call name>/transcript.txt) not seen yet.
import { access, readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseKrispTranscript } from '../../../shared/fleet/calls/krisp-transcript-parse'
import { callIdFor, importCall, isFolder } from './calls-store'

async function exists(path: string): Promise<boolean> {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

export type KrispScanResult = { folder: string; found: boolean; added: string[]; skipped: number }

export async function scanKrispFolder(root: string, folder: string): Promise<KrispScanResult> {
  if (!(await isFolder(folder))) {
    return { folder, found: false, added: [], skipped: 0 }
  }
  const added: string[] = []
  let skipped = 0
  for (const name of (await readdir(folder)).sort()) {
    const transcriptPath = join(folder, name, 'transcript.txt')
    if (await exists(join(root, callIdFor('krisp', name), 'meta.json'))) {
      skipped += 1
      continue
    }
    let text: string
    try {
      text = await readFile(transcriptPath, 'utf8')
    } catch {
      continue // Not a call folder, or Krisp is still writing it.
    }
    const parsed = parseKrispTranscript(text)
    if (parsed.transcript.segments.length === 0) {
      continue
    }
    const result = await importCall(root, {
      source: 'krisp',
      sourceKey: name,
      parsed,
      fallbackTitle: name,
      original: { path: transcriptPath }
    })
    if (result.added) {
      added.push(result.meta.id)
    }
  }
  return { folder, found: true, added, skipped }
}
