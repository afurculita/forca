import { screen, type BrowserWindow, type Input, type WebContents } from 'electron'

export type LinkShortcut =
  | 'send'
  | 'systemBrowser'
  | 'togglePicker'
  | 'close'
  | 'copyUrl'
  | 'reload'
  | 'back'
  | 'forward'

const PLAIN_KEYS: Record<string, LinkShortcut> = {
  o: 'send',
  k: 'togglePicker',
  w: 'close',
  l: 'copyUrl',
  r: 'reload',
  '[': 'back',
  ']': 'forward'
}

function hasCommand(input: Input): boolean {
  return process.platform === 'darwin' ? input.meta && !input.control : input.control && !input.meta
}

/** ⌘O sends, ⌥⌘O opens the system browser (⌘⇧O is Orca's "Open markdown tab"). */
function shortcutFor(input: Input): LinkShortcut | null {
  if (input.type !== 'keyDown' || !hasCommand(input)) {
    return null
  }
  const key = input.key.toLowerCase()
  if (key === 'o' && input.alt && !input.shift) {
    return 'systemBrowser'
  }
  return input.alt || input.shift ? null : (PLAIN_KEYS[key] ?? null)
}

/** Catches the keys in both the top bar and the page, before the page or the app menu sees them. */
export function installLinkShortcuts(
  contents: WebContents,
  run: (shortcut: LinkShortcut) => void
): void {
  contents.on('before-input-event', (event, input) => {
    const shortcut = shortcutFor(input)
    if (shortcut) {
      event.preventDefault()
      run(shortcut)
    }
  })
}

const CASCADE_STEP = 26

/** Each new link window opens a little below and right of the last one, wrapping at the screen edge. */
export function cascadePosition(
  last: BrowserWindow | undefined,
  size: { width: number; height: number }
): { x: number; y: number } | undefined {
  if (!last) {
    return undefined
  }
  const [x, y] = last.getPosition()
  const area = screen.getDisplayMatching(last.getBounds()).workArea
  const next = { x: x + CASCADE_STEP, y: y + CASCADE_STEP }
  const fits =
    next.x + size.width <= area.x + area.width && next.y + size.height <= area.y + area.height
  return fits ? next : { x: area.x + CASCADE_STEP, y: area.y + CASCADE_STEP }
}
