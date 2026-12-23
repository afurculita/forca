import { DEFAULT_SPACE_SECTIONS, parseSpaceSections, type SpaceSections } from './space-sections'

/** A space is one project (a repo id). The sidebar shows one space at a time. */
export type SpaceId = string

export type SleepAfter = '10m' | '30m' | '1h' | 'never'

/** How a project's Chats list is ordered. Chats that need you stay on top in every order. */
export type ChatSort = 'attention' | 'activity' | 'started' | 'workspace'

/** The All spaces sheet: cards by project group, or by the child workspace tree. */
export type SheetView = 'groups' | 'tree'

export const CHAT_SORTS: readonly ChatSort[] = ['attention', 'activity', 'started', 'workspace']

export function isChatSort(value: unknown): value is ChatSort {
  return typeof value === 'string' && CHAT_SORTS.some((sort) => sort === value)
}

export const SLEEP_AFTER_OPTIONS: readonly SleepAfter[] = ['10m', '30m', '1h', 'never']

const SLEEP_AFTER_MS: Record<SleepAfter, number | null> = {
  '10m': 10 * 60_000,
  '30m': 30 * 60_000,
  '1h': 60 * 60_000,
  never: null
}

export const DAY_MS = 24 * 60 * 60_000

/** How long a finished chat stays in Today: 1 hour, 1 day (default), 1 week. */
export const FINISHED_AFTER_OPTIONS: readonly number[] = [60 * 60_000, DAY_MS, 7 * DAY_MS]
/** With nothing saved, the dock holds this many spaces from the top of the list. */
const DEFAULT_DOCK_SIZE = 5

export type SpacesSaved = {
  /** Spaces mode: one project in the sidebar at a time. Off keeps today's long list. */
  on: boolean
  /** Spaces put in the dock, in dock order; null until the person changes it. */
  docked: SpaceId[] | null
  /** The workspace last used in each space, to come back to. */
  lastWorktree: Record<SpaceId, string>
  sleepAfter: SleepAfter
  /** Chats waiting for you in other spaces show in a small list at the top. */
  needsYou: boolean
  /** A finished chat leaves Today this long after it finished. */
  finishedAfterMs: number
  /** A two-finger swipe over the sidebar changes space. */
  swipeOn: boolean
  /** Tabs are switched from the sidebar only: each pane shows a quiet head, not a tab strip. */
  sidebarOnlyTabs: boolean
  /** Project groups folded in the spaces tree. */
  foldedGroups: string[]
  /** Links from other apps open as a tab in the current space, or in the link window. */
  linksIn: 'space' | 'window'
  /** The order of a project's Chats list. */
  chatSort: ChatSort
  /** How the All spaces sheet lists projects: by project group, or by child workspace tree. */
  sheetView: SheetView
  /** The space sidebar's own sections: their order and which are hidden. */
  sections: SpaceSections
}

export const DEFAULT_SPACES: SpacesSaved = {
  on: false,
  docked: null,
  lastWorktree: {},
  sleepAfter: '30m',
  needsYou: true,
  finishedAfterMs: DAY_MS,
  swipeOn: true,
  sidebarOnlyTabs: true,
  foldedGroups: [],
  linksIn: 'space',
  chatSort: 'attention',
  sheetView: 'tree',
  sections: DEFAULT_SPACE_SECTIONS
}

export function sleepAfterMs(value: SleepAfter): number | null {
  return SLEEP_AFTER_MS[value]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function isSleepAfter(value: unknown): value is SleepAfter {
  return typeof value === 'string' && SLEEP_AFTER_OPTIONS.some((option) => option === value)
}

/** Reads saved settings; anything missing or broken falls back to the default. */
export function parseSpacesSaved(value: unknown): SpacesSaved {
  if (!isRecord(value)) {
    return { ...DEFAULT_SPACES, lastWorktree: {}, foldedGroups: [] }
  }
  const docked = Array.isArray(value.docked)
    ? value.docked.filter((id): id is string => typeof id === 'string')
    : null
  const lastWorktree: Record<SpaceId, string> = {}
  if (isRecord(value.lastWorktree)) {
    for (const [space, worktreeId] of Object.entries(value.lastWorktree)) {
      if (typeof worktreeId === 'string') {
        lastWorktree[space] = worktreeId
      }
    }
  }
  const finished = value.finishedAfterMs
  return {
    on: value.on === true,
    docked,
    lastWorktree,
    sleepAfter: isSleepAfter(value.sleepAfter) ? value.sleepAfter : DEFAULT_SPACES.sleepAfter,
    needsYou: value.needsYou !== false,
    finishedAfterMs:
      typeof finished === 'number' && Number.isFinite(finished) && finished > 0
        ? finished
        : DEFAULT_SPACES.finishedAfterMs,
    swipeOn: value.swipeOn !== false,
    sidebarOnlyTabs: value.sidebarOnlyTabs !== false,
    foldedGroups: Array.isArray(value.foldedGroups)
      ? value.foldedGroups.filter((id): id is string => typeof id === 'string')
      : [],
    linksIn: value.linksIn === 'window' ? 'window' : 'space',
    chatSort: isChatSort(value.chatSort) ? value.chatSort : DEFAULT_SPACES.chatSort,
    sheetView: value.sheetView === 'groups' ? 'groups' : 'tree',
    sections: parseSpaceSections(value.sections)
  }
}

/** The spaces put in the dock; the first few spaces until the person changes it. */
export function dockedSpaces(
  docked: readonly SpaceId[] | null,
  spaces: readonly SpaceId[]
): SpaceId[] {
  return [...(docked ?? spaces.slice(0, DEFAULT_DOCK_SIZE))]
}

/** The space a swipe moves to; null at either end of the dock (it does not wrap). */
export function stepSpace(
  order: readonly SpaceId[],
  current: SpaceId | null,
  direction: 1 | -1
): SpaceId | null {
  const index = current ? order.indexOf(current) : -1
  if (index < 0) {
    return order[direction === 1 ? 0 : order.length - 1] ?? null
  }
  return order[index + direction] ?? null
}

/** Puts a space in the dock or takes it out, starting from what the dock shows today. */
export function toggleDocked(
  docked: readonly SpaceId[] | null,
  spaces: readonly SpaceId[],
  id: SpaceId
): SpaceId[] {
  const current = dockedSpaces(docked, spaces)
  return current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]
}

/** Moves a docked space one place left (-1) or right (1) in the dock; the ends stay put. */
export function moveDocked(
  docked: readonly SpaceId[] | null,
  spaces: readonly SpaceId[],
  id: SpaceId,
  direction: 1 | -1
): SpaceId[] {
  const order = dockedSpaces(docked, spaces)
  const from = order.indexOf(id)
  const to = from + direction
  if (from === -1 || to < 0 || to >= order.length) {
    return order
  }
  order[from] = order[to]
  order[to] = id
  return order
}

export type ChatState = 'working' | 'blocked' | 'waiting' | 'done' | 'idle' | 'unverifiable'

export function isWaitingForYou(state: ChatState): boolean {
  return state === 'waiting' || state === 'blocked'
}

/** A chat stays in Today until it has been finished for `afterMs`. Search still finds it. */
export function showsInToday(
  chat: { state: ChatState; finishedAt: number | null },
  now: number,
  afterMs: number
): boolean {
  if (chat.state !== 'done' && chat.state !== 'idle') {
    return true
  }
  return chat.finishedAt === null || now - chat.finishedAt < afterMs
}

export type SleepCandidate = {
  pageId: string
  space: SpaceId
  /** The tab shows the blue "still running" dot (a page still loading). */
  running: boolean
  /** The room's agent is working or waiting for you. */
  roomBusy: boolean
}

/**
 * The pages to put to sleep now: pages of rooms in spaces you left at least `sleepMs` ago.
 * The space on screen, a running tab and a busy room never sleep.
 */
export function pagesToSleep(args: {
  candidates: readonly SleepCandidate[]
  leftAt: Readonly<Record<SpaceId, number>>
  current: SpaceId | null
  now: number
  sleepMs: number | null
}): string[] {
  if (args.sleepMs === null) {
    return []
  }
  const sleepMs = args.sleepMs
  return args.candidates
    .filter((page) => {
      const left = args.leftAt[page.space]
      return (
        page.space !== args.current &&
        left !== undefined &&
        args.now - left >= sleepMs &&
        !page.running &&
        !page.roomBusy
      )
    })
    .map((page) => page.pageId)
}
