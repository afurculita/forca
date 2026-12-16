// Forca fork: knows when a terminal sits at a shell prompt and reads what the user typed there
// (fleet/plans/tab-chat.md, step 4). Shell integration prints OSC 133: A when a prompt starts, B
// (PowerShell only) when it ends, C when a command starts. The typed text begins where the cursor
// was on the first key after the prompt, kept with an xterm marker so it survives scrolling.
import type { IBufferCell, IMarker, Terminal } from '@xterm/xterm'

const MAX_ROWS = 24
// zsh draws RPROMPT at the right edge of the input row; English never holds a run of spaces.
const RIGHT_PROMPT = /\s{3,}\S.*$/

export type PromptTracker = {
  /** True between a prompt and the next command start, in the main screen buffer. */
  atPrompt(): boolean
  /** Call on each key before xterm handles it: the first one marks where typing starts. */
  noteKey(event: KeyboardEvent): void
  /** What Forca itself just put on the line (null: unknown), after it cleared or pasted. */
  setTyped(text: string | null): void
  /** What the user typed at the prompt, or null when it cannot be read. */
  typedText(): string | null
}

type InputStart = { marker: IMarker; col: number }

// zsh-autosuggestions and similar draw the guessed rest of the line dim or in grey.
function isGhostCell(cell: IBufferCell): boolean {
  return cell.isDim() !== 0 || (cell.isFgPalette() && cell.getFgColor() === 8)
}

export function trackShellPrompt(terminal: Terminal): PromptTracker {
  let atPrompt = false
  // Where the prompt began (mark A) and where typing began (first key after it).
  let prompt: InputStart | null = null
  let start: InputStart | null = null
  // The prompt as last seen, to find typing that started before mark A was parsed.
  let promptText: string | null = null
  // The keys typed since the start, while every key was one we can follow; the shell's echo can
  // lag behind them when the machine is busy.
  let shadow: string | null = null

  const markHere = (previous: InputStart | null): InputStart | null => {
    previous?.marker.dispose()
    const marker = terminal.registerMarker(0)
    return marker ? { marker, col: terminal.buffer.active.cursorX } : null
  }
  const live = (point: InputStart | null): point is InputStart =>
    point !== null && !point.marker.isDisposed

  /** Screen text from a point to the end of its logical line, or to `endCol` on that row. */
  const readFrom = (from: InputStart, endCol?: number): string => {
    const buffer = terminal.buffer.active
    const cell = buffer.getNullCell()
    let text = ''
    for (let row = from.marker.line; row < from.marker.line + MAX_ROWS; row++) {
      const line = buffer.getLine(row)
      if (!line || (row > from.marker.line && !line.isWrapped)) {
        break
      }
      const last = endCol === undefined ? line.length : Math.min(endCol, line.length)
      for (let col = row === from.marker.line ? from.col : 0; col < last; col++) {
        const current = line.getCell(col, cell)
        if (!current || current.getWidth() === 0 || isGhostCell(current)) {
          continue
        }
        text += current.getChars() || ' '
      }
      if (endCol !== undefined) {
        break
      }
    }
    return text
  }

  const markStart = (): void => {
    start = markHere(start)
    if (live(prompt) && start && prompt.marker.line === start.marker.line) {
      promptText = readFrom(prompt, start.col) || null
    }
  }
  const clearStart = (): void => {
    start?.marker.dispose()
    start = null
    shadow = null
  }

  terminal.parser.registerOscHandler(133, (data) => {
    const mark = data.charAt(0)
    if (mark === 'A') {
      atPrompt = true
      clearStart()
      prompt = markHere(prompt)
    } else if (mark === 'B') {
      atPrompt = true
      markStart()
    } else if (mark === 'C') {
      atPrompt = false
      clearStart()
    }
    // Other handlers (upstream hides the marks) still need to see them.
    return false
  })

  const inMainBuffer = (): boolean => terminal.buffer.active.type === 'normal'

  const typed = (): string | null => {
    if (live(start)) {
      const screen = readFrom(start).replace(RIGHT_PROMPT, '').trim()
      return shadow !== null && shadow.trim().startsWith(screen) ? shadow : screen
    }
    // Keys typed before mark A was parsed: strip the prompt as it looked last time.
    if (live(prompt) && promptText) {
      const line = readFrom(prompt)
      return line.startsWith(promptText) ? line.slice(promptText.length) : null
    }
    return null
  }

  return {
    atPrompt: () => atPrompt && inMainBuffer(),
    noteKey(event) {
      if (atPrompt && inMainBuffer() && !live(start)) {
        markStart()
        shadow = ''
      }
      if (shadow === null) {
        return
      }
      if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
        shadow += event.key
      } else if (event.key === 'Backspace' && !event.altKey && !event.metaKey) {
        shadow = shadow.slice(0, -1)
      } else {
        shadow = null
      }
    },
    setTyped(text) {
      shadow = live(start) ? text : null
    },
    typedText() {
      if (!atPrompt || !inMainBuffer()) {
        return null
      }
      const text = typed()
      return text === null ? null : text.replace(RIGHT_PROMPT, '').trim()
    }
  }
}
