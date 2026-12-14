// Forca fork: turns the end of a background command's raw output into plain lines for its card.

/** Most bytes the card asks for at once. */
export const COMMAND_OUTPUT_TAIL_MAX_BYTES = 64 * 1024
/** What a card asks for by default. */
export const COMMAND_OUTPUT_TAIL_BYTES = 16 * 1024
/** A provider task id: letters, digits, "-" and "_" only, so it can never name another path. */
export const COMMAND_OUTPUT_TASK_ID = /^[A-Za-z0-9_-]{1,128}$/

export type CommandOutputTail = {
  /** The last lines, cleaned. */
  text: string
  /** The file's whole size in bytes. */
  size: number
  /** True when the file holds more than `text` shows. */
  cut: boolean
}

// Colour and cursor codes, and the other terminal escapes a command can print.
// eslint-disable-next-line no-control-regex
const ESCAPES = /\x1b\[[0-?]*[ -/]*[@-~]|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b[@-Z\\-_]/g

/** Drops terminal escapes, keeps only what a progress line last drew, and trims a cut first line. */
export function cleanCommandOutput(raw: string, cut: boolean): string {
  const lines = raw
    .replace(ESCAPES, '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    // A progress bar rewrites its line with "\r": only the last draw shows.
    .map((line) => {
      const parts = line.split('\r')
      return parts.findLast((part) => part.length > 0) ?? ''
    })
  // A tail read starts mid-line; that partial line says nothing useful.
  if (cut && lines.length > 1) {
    lines.shift()
  }
  return lines.join('\n').replace(/\s+$/, '')
}

/** The last line with text, for the card's one-line view. */
export function lastCommandOutputLine(text: string): string | null {
  const lines = text.split('\n')
  for (let index = lines.length - 1; index >= 0; index--) {
    const line = lines[index]?.trim()
    if (line) {
      return line
    }
  }
  return null
}
