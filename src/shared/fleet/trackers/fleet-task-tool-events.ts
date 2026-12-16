// Forca fork: what an agent did to a task, read from a shell call that ran `orca fleet-tasks` and
// its output, for the cards in the transcript (fleet/plans/tasks-in-chat.md, phase 2).
import type { FleetTaskRef } from './tracker-types'
import { refFromFleetTaskUri } from './fleet-task-status-match'
import { jsonRecord } from './json-record'

export type FleetTaskEventKind =
  | 'started'
  | 'finished'
  | 'asked'
  | 'check'
  | 'follow-up'
  | 'created'
  | 'updated'
  | 'commented'

export type FleetTaskEvent = {
  kind: FleetTaskEventKind
  key: string | null
  title: string | null
  ref: FleetTaskRef | null
  /** The handoff note, comment, or new status, when the command gave one. */
  note: string | null
}

const OPERATORS = new Set(['&&', '||', ';', '|', '\n'])

/** Shell words with quotes removed; operators stay as their own words. Good enough for CLI calls. */
export function shellWords(script: string): string[] {
  const words: string[] = []
  let word = ''
  let has = false
  let quote: '"' | "'" | null = null
  const push = (): void => {
    if (has) {
      words.push(word)
    }
    word = ''
    has = false
  }
  for (let i = 0; i < script.length; i += 1) {
    const ch = script[i]
    if (quote) {
      if (ch === quote) {
        quote = null
      } else if (ch === '\\' && quote === '"' && i + 1 < script.length) {
        i += 1
        word += script[i]
      } else {
        word += ch
      }
      continue
    }
    if (ch === '"' || ch === "'") {
      quote = ch
      has = true
    } else if (ch === '\\' && i + 1 < script.length) {
      i += 1
      if (script[i] !== '\n') {
        word += script[i]
        has = true
      }
    } else if (ch === '\n' || ch === ';' || ch === '|' || ch === '&') {
      push()
      const pair = script.slice(i, i + 2)
      if (pair === '&&' || pair === '||') {
        words.push(pair)
        i += 1
      } else if (ch !== '&') {
        words.push(ch)
      }
    } else if (/\s/.test(ch)) {
      push()
    } else {
      word += ch
      has = true
    }
  }
  push()
  return words
}

type Call = {
  verb: 'create' | 'update' | 'finish' | 'comment'
  target: string | null
  flags: Map<string, string>
}

function callsIn(script: string): Call[] {
  const words = shellWords(script)
  const calls: Call[] = []
  for (let i = 0; i < words.length; i += 1) {
    if (!/(^|\/)fleet-tasks$/.test(words[i])) {
      continue
    }
    let j = i + 1
    const first = words[j]
    let verb: Call['verb'] | null = null
    if (first === 'create' || first === 'update' || first === 'finish') {
      verb = first
    } else if (first === 'comment' && words[j + 1] === 'add') {
      verb = 'comment'
      j += 1
    }
    if (!verb) {
      continue
    }
    const flags = new Map<string, string>()
    let target: string | null = null
    for (j += 1; j < words.length && !OPERATORS.has(words[j]); j += 1) {
      const w = words[j]
      if (w.startsWith('--')) {
        const eq = w.indexOf('=')
        if (eq > 0) {
          flags.set(w.slice(2, eq), w.slice(eq + 1))
        } else if (
          j + 1 < words.length &&
          !words[j + 1].startsWith('--') &&
          !OPERATORS.has(words[j + 1])
        ) {
          flags.set(w.slice(2), words[j + 1])
          j += 1
        } else {
          flags.set(w.slice(2), '')
        }
      } else if (target === null) {
        target = w
      }
    }
    calls.push({ verb, target, flags })
    i = j
  }
  return calls
}

type Printed = {
  key: string | null
  title: string | null
  ref: FleetTaskRef | null
  status: string | null
}

/** The task the command printed, as text (`KEY Title`, `Task: …`, `Status: …`) or as `--json`. */
function printedTask(output: string | null): Printed | null {
  const text = output?.trim()
  if (!text) {
    return null
  }
  if (text.startsWith('{')) {
    try {
      const result = jsonRecord(jsonRecord(JSON.parse(text))?.result)
      const ref = jsonRecord(result?.ref)
      const status = jsonRecord(result?.status)
      const str = (value: unknown) => (typeof value === 'string' ? value : null)
      const adapter = str(ref?.adapter)
      const sourceId = str(ref?.sourceId)
      const id = str(ref?.id)
      return {
        key: str(result?.key),
        title: str(result?.title),
        ref:
          adapter && sourceId && id
            ? refFromFleetTaskUri(
                `forca-task:///${[adapter, sourceId, id].map(encodeURIComponent).join('/')}`
              )
            : null,
        status: str(status?.label)
      }
    } catch {
      return null
    }
  }
  const head = /^(\S+-\d+) (.+)$/m.exec(text)
  return {
    key: head?.[1] ?? null,
    title: head?.[2] ?? null,
    ref: refFromFleetTaskUri(/^Task: (\S+)$/m.exec(text)?.[1]),
    status: /^Status: (.+)$/m.exec(text)?.[1] ?? null
  }
}

function kindOf(call: Call, status: string | null): FleetTaskEventKind {
  if (call.verb === 'finish') {
    return 'finished'
  }
  if (call.verb === 'comment') {
    return 'commented'
  }
  if (call.verb === 'create') {
    const labels = (call.flags.get('labels') ?? '')
      .toLowerCase()
      .split(',')
      .map((l) => l.trim())
    return labels.includes('decision')
      ? 'asked'
      : labels.includes('verify')
        ? 'check'
        : labels.includes('follow-up')
          ? 'follow-up'
          : 'created'
  }
  const wanted = call.flags.get('status') ?? null
  if (wanted === null) {
    return 'updated'
  }
  const said = `${wanted} ${status ?? ''}`.toLowerCase()
  return /done|complete/.test(said)
    ? 'finished'
    : /progress|doing|start/.test(said)
      ? 'started'
      : 'updated'
}

/** One event per task change in the script; the output names the task when there is one call. */
export function fleetTaskEventsFrom(script: string, output: string | null): FleetTaskEvent[] {
  if (!script.includes('fleet-tasks')) {
    return []
  }
  const calls = callsIn(script)
  const printed = calls.length === 1 ? printedTask(output) : null
  return calls.map((call) => {
    const kind = kindOf(call, printed?.status ?? null)
    const targetRef = refFromFleetTaskUri(call.target ?? undefined)
    const note =
      kind === 'finished'
        ? (call.flags.get('handoff') ?? null)
        : kind === 'commented'
          ? (call.flags.get('body') ?? null)
          : kind === 'updated' && call.flags.get('status')
            ? `Status: ${call.flags.get('status')}`
            : null
    return {
      kind,
      key: printed?.key ?? (targetRef ? null : call.target),
      title: printed?.title ?? call.flags.get('title') ?? null,
      ref: printed?.ref ?? targetRef,
      note: note?.trim() || null
    }
  })
}
