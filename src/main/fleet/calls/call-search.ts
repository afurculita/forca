// Forca fork: searches call transcripts (fleet/plans/calls.md, phase 3), for `orca calls search`,
// the Calls page and the Calls section of `orca search`. A line matches when it holds every word.
import type { CallSearchHit } from '../../../shared/fleet/calls/call-find-types'
import { speakerDisplayName } from '../../../shared/fleet/calls/call-types'
import { listCalls, readCall } from './calls-store'

const SNIPPET_CHARS = 200
const MAX_HITS_PER_CALL = 3

function words(query: string): string[] {
  return query
    .toLowerCase()
    .split(/\s+/)
    .map((word) => word.replace(/^["']+|["']+$/g, ''))
    .filter((word) => word.length > 0)
}

function snippet(text: string, first: string): string {
  if (text.length <= SNIPPET_CHARS) {
    return text
  }
  const at = Math.max(0, text.toLowerCase().indexOf(first) - 60)
  const cut = text.slice(at, at + SNIPPET_CHARS)
  return `${at > 0 ? '…' : ''}${cut}${at + SNIPPET_CHARS < text.length ? '…' : ''}`
}

export async function searchCalls(
  root: string,
  query: string,
  options: { owner?: string | null; limit: number }
): Promise<CallSearchHit[]> {
  const wanted = words(query)
  if (wanted.length === 0) {
    return []
  }
  const hits: CallSearchHit[] = []
  for (const meta of await listCalls(root)) {
    if (meta.state === 'ignored' || (options.owner !== undefined && meta.owner !== options.owner)) {
      continue
    }
    const { transcript } = await readCall(root, meta.id).catch(() => ({ transcript: null }))
    let found = 0
    for (const segment of transcript?.segments ?? []) {
      const line = segment.text.toLowerCase()
      if (!wanted.every((word) => line.includes(word))) {
        continue
      }
      hits.push({
        callId: meta.id,
        title: meta.title,
        startedAt: meta.startedAt,
        owner: meta.owner,
        speaker: segment.speaker ? speakerDisplayName(meta, segment.speaker) : '',
        startMs: segment.startMs,
        snippet: snippet(segment.text, wanted[0])
      })
      found += 1
      if (found >= MAX_HITS_PER_CALL || hits.length >= options.limit) {
        break
      }
    }
    if (hits.length >= options.limit) {
      break
    }
  }
  return hits
}
