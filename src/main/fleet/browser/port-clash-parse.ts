// Forca fork (LOCAL-260): finds "this port is taken" in a terminal's output. Pure, so tests need
// no Electron. Only real failures count: vite and next print "Port 3000 is in use, trying 3001"
// and move on by themselves, so a line must say EADDRINUSE or "already in use".

const CLASH_LINE = /EADDRINUSE|already in use/i
// CSI, OSC and two-byte escapes: colours and titles around the error text.
// oxlint-disable-next-line no-control-regex -- terminal escapes are control characters.
const ESCAPES = /\x1b\[[0-?]*[ -/]*[@-~]|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b[@-_]/g
// Lines after the error where node prints its error object (`port: 3000`).
const NEARBY_LINES = 12

/** Cheap first look, run on every chunk a terminal prints. */
export function mayHoldPortClash(chunk: string): boolean {
  return chunk.includes('EADDRINUSE') || chunk.includes('already in use')
}

function validPort(value: string | undefined, min: number): number | null {
  const port = Number(value)
  return Number.isInteger(port) && port >= min && port <= 65_535 ? port : null
}

/** The port named on a clash line, e.g. `:::3000`, `port 3000`, `('127.0.0.1', 8000)`. */
function portOnLine(line: string): number | null {
  const named = validPort(/\bport\s+(\d{2,5})\b/i.exec(line)?.[1], 1)
  if (named) {
    return named
  }
  // The last `:NNNN` on the line; a clock like `12:34:56` is below 1024, so it never counts.
  const colon = [...line.matchAll(/:(\d{2,5})(?!\d)/g)].pop()?.[1]
  const afterColon = validPort(colon, 1024)
  if (afterColon) {
    return afterColon
  }
  return validPort(/,\s*(\d{2,5})\)/.exec(line)?.[1], 1024)
}

/**
 * The port a server could not listen on, or null. Knows node (`EADDRINUSE ... :::3000`), vite's
 * strict port, rails, Go, uvicorn and wrangler. Python's http.server names no port, so it is null.
 */
export function findPortClash(text: string): number | null {
  const lines = text.replace(ESCAPES, '').split(/\r\n|\r|\n/)
  for (let index = 0; index < lines.length; index++) {
    if (!CLASH_LINE.test(lines[index])) {
      continue
    }
    const port = portOnLine(lines[index])
    if (port) {
      return port
    }
    for (const next of lines.slice(index + 1, index + 1 + NEARBY_LINES)) {
      const nearby = validPort(/^\s*port:\s*(\d{2,5})\b/.exec(next)?.[1], 1)
      if (nearby) {
        return nearby
      }
    }
  }
  return null
}
