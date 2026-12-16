// How two machines' copies of the shared memory merge, file by file, so a sync never stops on a
// conflict. Facts are single lines: both sides' lines are kept, minus the lines either side
// removed. A line gone from one side since the base (the last commit both share) is removed,
// whether an agent or the person's own editor took it out, unless the merged history shows it
// added back after the base (an Undo). Other lines follow their latest recorded change; for the
// inbox, `removed.log` names the lines either machine kept or dropped.
import { createHash } from 'node:crypto'
import { parseBotMemoryFacts } from '../bot-memory-lines'
import { type AgentMemoryHistoryRow, parseAgentMemoryHistory } from './agent-memory-history-rows'

const linesOf = (text: string | null): string[] => (text ?? '').split(/\r?\n/)

function factLineSet(text: string | null): Set<string> {
  const lines = linesOf(text)
  return new Set(parseBotMemoryFacts(text ?? '').map((fact) => lines[fact.line].trim()))
}

/** Lines changed since the base on only one side stay removed; lines both sides kept stay. */
function removedSinceBase(
  line: string,
  base: Set<string>,
  ours: Set<string>,
  theirs: Set<string>
): boolean {
  return base.has(line) && (!ours.has(line) || !theirs.has(line))
}

/** Both sides' history rows, each once, oldest first. */
export function mergeHistoryRows(
  ours: string | null,
  theirs: string | null
): AgentMemoryHistoryRow[] {
  const byId = new Map<string, AgentMemoryHistoryRow>()
  for (const row of [
    ...parseAgentMemoryHistory(ours ?? ''),
    ...parseAgentMemoryHistory(theirs ?? '')
  ]) {
    byId.set(row.id, row)
  }
  return [...byId.values()].toSorted((a, b) => a.at.localeCompare(b.at))
}

export function mergeHistoryText(ours: string | null, theirs: string | null): string {
  return mergeHistoryRows(ours, theirs)
    .map((row) => `${JSON.stringify(row)}\n`)
    .join('')
}

/** For each line of one scope's MEMORY.md, whether its latest recorded change added or removed it. */
type LineChange = { kind: 'added' | 'removed'; at: number }

function latestChanges(
  rows: readonly AgentMemoryHistoryRow[],
  scopeKey: string
): Map<string, LineChange> {
  const latest = new Map<string, LineChange>()
  for (const row of rows) {
    if (row.scope !== scopeKey) {
      continue
    }
    const at = Date.parse(row.at)
    for (const removed of row.change.removed) {
      latest.set(removed.line.trim(), { kind: 'removed', at })
    }
    for (const added of row.change.added) {
      latest.set(added.line.trim(), { kind: 'added', at })
    }
  }
  return latest
}

const dateOf = (line: string): string => /^- (\d{4}-\d{2}-\d{2})\b/.exec(line)?.[1] ?? ''

// Forca fork: a fact's identity leaves out its topic tag (" · topic: x", before any source), so a
// fact both machines filed under different topics merges into one line, not two.
const TOPIC_TAG = /\s+\u00b7\s+topic:\s*[a-z0-9][a-z0-9-]{0,39}(?=\s+\u00b7\s+from:|\s*$)/i
export const factMergeKey = (line: string): string => line.trim().replace(TOPIC_TAG, '')

/**
 * One scope's MEMORY.md from both sides. Ours keeps its order and its non-fact lines; their new
 * facts go in above our first fact, newest first, as the file keeps them.
 */
export function mergeMemoryText(input: {
  base: string | null
  ours: string
  theirs: string
  history: readonly AgentMemoryHistoryRow[]
  scopeKey: string
  /** When the base was committed (ms); null when the two sides share no commit. */
  baseAt: number | null
}): string {
  const latest = latestChanges(input.history, input.scopeKey)
  const base = factLineSet(input.base)
  const ours = factLineSet(input.ours)
  const theirs = factLineSet(input.theirs)
  const keep = (line: string): boolean => {
    const change = latest.get(line)
    if (removedSinceBase(line, base, ours, theirs)) {
      return change?.kind === 'added' && input.baseAt !== null && change.at > input.baseAt
    }
    return change ? change.kind === 'added' : true
  }
  // Forca fork: their line is new only when no fact we keep (or they add) is the same fact.
  const known = new Set([...ours].filter(keep).map(factMergeKey))
  const added = [...theirs]
    .filter((line) => !ours.has(line) && keep(line))
    .filter((line) => !known.has(factMergeKey(line)) && known.add(factMergeKey(line)))
    .toSorted((a, b) => dateOf(b).localeCompare(dateOf(a)))
  const out: string[] = []
  let placed = added.length === 0
  for (const raw of linesOf(input.ours)) {
    const line = raw.trim()
    if (ours.has(line)) {
      if (!placed) {
        out.push(...added)
        placed = true
      }
      if (keep(line)) {
        out.push(raw)
      }
    } else {
      out.push(raw)
    }
  }
  if (!placed) {
    while (out.length > 0 && out.at(-1)?.trim() === '') {
      out.pop()
    }
    out.push(...added, '')
  }
  return out.join('\n')
}

/** `removed.log`: one `<time> <hash>` line per inbox line kept or dropped, on either machine. */
export function inboxLineHash(line: string): string {
  return createHash('sha256').update(line.trim()).digest('hex').slice(0, 16)
}

export function inboxRemovalLog(lines: readonly string[], at: string): string {
  return lines.map((line) => `${at} ${inboxLineHash(line)}\n`).join('')
}

/** Both sides' lines of an append-only file (removed.log, archive.md), each once, ours first. */
export function mergeAppendOnly(ours: string | null, theirs: string | null): string {
  const seen = new Set<string>()
  const out: string[] = []
  for (const line of [...linesOf(ours), ...linesOf(theirs)]) {
    if (line.trim() !== '' && !seen.has(line)) {
      seen.add(line)
      out.push(line)
    }
  }
  return out.length > 0 ? `${out.join('\n')}\n` : ''
}

const isInboxEntry = (line: string): boolean => /^- \[[^\]]+\] /.test(line.trim())

/** inbox.md from both sides, without entries either machine kept or dropped. */
export function mergeInboxText(input: {
  base: string | null
  ours: string
  theirs: string
  removedLog: string
}): string {
  const removed = new Set(linesOf(input.removedLog).flatMap((line) => line.split(' ')[1] ?? []))
  const entries = (text: string | null) =>
    new Set(
      linesOf(text)
        .filter(isInboxEntry)
        .map((line) => line.trim())
    )
  const base = entries(input.base)
  const ours = entries(input.ours)
  const theirs = entries(input.theirs)
  const keep = (line: string): boolean =>
    !removed.has(inboxLineHash(line)) && !removedSinceBase(line, base, ours, theirs)
  const out = linesOf(input.ours).filter((raw) => !isInboxEntry(raw) || keep(raw.trim()))
  while (out.length > 0 && out.at(-1)?.trim() === '') {
    out.pop()
  }
  const added = [...theirs].filter((line) => !ours.has(line) && keep(line))
  return `${[...out, ...added].join('\n')}\n`
}

/** Any other file: one side's text when only it changed since the base, else both sides' lines. */
export function mergeOtherText(base: string | null, ours: string, theirs: string): string {
  if (ours === theirs || theirs === base) {
    return ours
  }
  return ours === base ? theirs : mergeAppendOnly(ours, theirs)
}
