// Forca fork: the menu bar menu lists the chats that need you and how many agents work.
// The window works this out and sends it to main; main shows it in the tray menu.

export const FLEET_TRAY_CHANNELS = {
  /** Window to main: the chats that need you right now. */
  digest: 'fleet:tray:digest',
  /** Main to window: the person picked something in the tray menu. */
  command: 'fleet:tray:command'
} as const

/** Most chats the menu lists; the rest show as "N more". */
export const TRAY_CHAT_LIMIT = 5

export type TrayChat = {
  /** The chat's pane key; the window finds the chat again from it. */
  key: string
  title: string
  /** The workspace the chat runs in. */
  place: string
  /** waiting: asked something or needs a permission. done: finished and not seen yet. */
  state: 'waiting' | 'done'
}

export type TrayDigest = {
  chats: TrayChat[]
  /** Chats that need you beyond the listed ones. */
  more: number
  /** Agents working right now. */
  working: number
}

export type TrayCommand = { kind: 'new-chat' } | { kind: 'tasks' } | { kind: 'chat'; key: string }

export const EMPTY_TRAY_DIGEST: TrayDigest = { chats: [], more: 0, working: 0 }

/** Menu action ids; the macOS menu bar helper accepts only these (native/menu-bar-macos). */
export const FORCA_TRAY_CHAT_ACTIONS = [
  'forca-chat-0',
  'forca-chat-1',
  'forca-chat-2',
  'forca-chat-3',
  'forca-chat-4'
] as const
export const FORCA_TRAY_ACTIONS = [
  'forca-new-chat',
  'forca-go-to',
  'forca-tasks',
  ...FORCA_TRAY_CHAT_ACTIONS
] as const
export type ForcaTrayAction = (typeof FORCA_TRAY_ACTIONS)[number]

const MAX_TEXT = 80

function text(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }
  const clean = value.replace(/\s+/g, ' ').trim()
  if (!clean) {
    return null
  }
  return clean.length > MAX_TEXT ? `${clean.slice(0, MAX_TEXT - 1)}…` : clean
}

function count(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(999, Math.max(0, Math.trunc(value)))
    : 0
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function chat(entry: unknown): TrayChat | null {
  if (!isRecord(entry)) {
    return null
  }
  const key = typeof entry.key === 'string' && entry.key.length <= 512 ? entry.key : null
  const title = text(entry.title)
  if (!key || !title || (entry.state !== 'waiting' && entry.state !== 'done')) {
    return null
  }
  return { key, title, place: text(entry.place) ?? '', state: entry.state }
}

/** The window's message checked and trimmed; anything odd becomes empty, never an error. */
export function readTrayDigest(raw: unknown): TrayDigest {
  if (!isRecord(raw)) {
    return EMPTY_TRAY_DIGEST
  }
  const all = Array.isArray(raw.chats) ? raw.chats.slice(0, 50) : []
  const chats = all.map(chat).filter((entry): entry is TrayChat => entry !== null)
  return {
    chats: chats.slice(0, TRAY_CHAT_LIMIT),
    more: count(raw.more) + Math.max(0, chats.length - TRAY_CHAT_LIMIT),
    working: count(raw.working)
  }
}

export type FleetTrayApi = {
  publish: (digest: TrayDigest) => void
  onCommand: (listener: (command: TrayCommand) => void) => () => void
}
