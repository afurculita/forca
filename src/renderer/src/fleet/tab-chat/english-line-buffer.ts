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
  noteKey(): void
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
  let start: InputStart | null = null

  const markStart = (): void => {
    start?.marker.dispose()
    const marker = terminal.registerMarker(0)
    start = marker ? { marker, col: terminal.buffer.active.cursorX } : null
  }
  const clearStart = (): void => {
    start?.marker.dispose()
    start = null
  }

  terminal.parser.registerOscHandler(133, (data) => {
    const mark = data.charAt(0)
    if (mark === 'A') {
      atPrompt = true
      clearStart()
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

  return {
    atPrompt: () => atPrompt && inMainBuffer(),
    noteKey() {
      if (atPrompt && inMainBuffer() && (!start || start.marker.isDisposed)) {
        markStart()
      }
    },
    typedText() {
      if (!atPrompt || !inMainBuffer() || !start || start.marker.isDisposed) {
        return null
      }
      const buffer = terminal.buffer.active
      const cell = buffer.getNullCell()
      let text = ''
      for (let row = start.marker.line; row < start.marker.line + MAX_ROWS; row++) {
        const line = buffer.getLine(row)
        if (!line || (row > start.marker.line && !line.isWrapped)) {
          break
        }
        for (let col = row === start.marker.line ? start.col : 0; col < line.length; col++) {
          const current = line.getCell(col, cell)
          if (!current || current.getWidth() === 0 || isGhostCell(current)) {
            continue
          }
          text += current.getChars() || ' '
        }
      }
      return text.replace(RIGHT_PROMPT, '').trim()
    }
  }
}
