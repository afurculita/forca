import { snapshotText } from '../../tab-titles/tab-title-sources'

// Forca fork (LOCAL-264): the server log's lines, each with the moment it first showed up, so a
// failed request can jump to the lines printed around it.

export type ServerLogLine = {
  text: string
  /** When this line first showed up, in ms since epoch. Null for lines already there when the log opened. */
  at: number | null
}

/** A terminal snapshot as plain lines, without the blank lines below the last output. */
export function snapshotLines(data: string): string[] {
  const lines = snapshotText(data)
    .split('\n')
    .map((line) => line.trimEnd())
  while (lines.length > 0 && lines.at(-1) === '') {
    lines.pop()
  }
  return lines
}

/**
 * Where `next` picks up from `previous`: the smallest shift where every line of `previous` but
 * its last (which may still be redrawn, like a spinner) is still in `next`. Null when nothing
 * lines up, as after the terminal was cleared.
 */
function overlapShift(previous: readonly ServerLogLine[], next: readonly string[]): number | null {
  const settled = previous.length - 1
  for (let shift = 0; shift <= settled; shift++) {
    const count = settled - shift
    if (count > next.length) {
      continue
    }
    let same = true
    for (let i = 0; i < count; i++) {
      if (previous[shift + i]?.text !== next[i]) {
        same = false
        break
      }
    }
    if (same) {
      return shift
    }
  }
  return null
}

/**
 * The new lines, keeping the times of lines seen before. Lines new since the last read get
 * `newAt` (null when the reads had a long gap, so their moment is unknown). On the first read
 * (`previous` is null) no line has a time: they came before the log opened.
 */
export function mergeTimedLines(
  previous: readonly ServerLogLine[] | null,
  next: readonly string[],
  newAt: number | null
): ServerLogLine[] {
  if (previous === null) {
    return next.map((text) => ({ text, at: null }))
  }
  if (previous.length === 0) {
    return next.map((text) => ({ text, at: newAt }))
  }
  const shift = overlapShift(previous, next)
  if (shift === null) {
    return next.map((text) => ({ text, at: newAt }))
  }
  const kept = previous.length - 1 - shift
  return next.map((text, index) => {
    if (index < kept) {
      return { text, at: previous[shift + index]?.at ?? null }
    }
    // The last line seen before keeps its time while it is only redrawn.
    const last = previous.at(-1)
    if (index === kept && last && last.text === text) {
      return { text, at: last.at }
    }
    return { text, at: newAt }
  })
}

/** True when both hold the same lines with the same times, so nothing needs drawing again. */
export function sameLines(a: readonly ServerLogLine[], b: readonly ServerLogLine[]): boolean {
  return (
    a.length === b.length &&
    a.every((line, index) => line.text === b[index]?.text && line.at === b[index]?.at)
  )
}

/** How long before and after a failed request its log lines count as "from that moment". */
const BEFORE_MS = 1_000
const AFTER_MS = 2_000

export type MomentLines =
  | { kind: 'lines'; first: number; last: number }
  /** The moment came before the log started keeping times. */
  | { kind: 'before-log' }
  /** The server printed nothing from then on. */
  | { kind: 'no-output' }

/**
 * The lines printed around moment `at`: first and last index (inclusive). When none printed in
 * that window, the first line printed after it. `since` is when the log started keeping times.
 */
export function linesAroundMoment(
  lines: readonly ServerLogLine[],
  at: number,
  since: number
): MomentLines {
  if (at < since - BEFORE_MS) {
    return { kind: 'before-log' }
  }
  let first = -1
  let last = -1
  for (let index = 0; index < lines.length; index++) {
    const lineAt = lines[index]?.at
    if (lineAt == null || lineAt < at - BEFORE_MS) {
      continue
    }
    if (first === -1) {
      first = index
    }
    if (lineAt > at + AFTER_MS) {
      break
    }
    last = index
  }
  if (first === -1) {
    return { kind: 'no-output' }
  }
  return { kind: 'lines', first, last: last === -1 ? first : last }
}
