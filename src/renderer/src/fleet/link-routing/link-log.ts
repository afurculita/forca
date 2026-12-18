import { z } from 'zod'
import { create } from 'zustand'
import { lazyZodSchema } from '../../../../shared/schema/lazy-zod-schema'
import { createNonSecureContextUuid } from '../../../../shared/identifiers/non-secure-context-uuid'
import { useAppStore } from '@/store/index'
import { readLocalJson, writeLocalJson } from '../browser/new-tab/local-json'
import type { LinkSenderClue } from './link-rules'
import { LinkRuleSchema } from './link-routing-store'
import type { LinkReason } from './link-route-types'

/**
 * Forca fork (fleet/plans/link-routing-next.md, step 1): a record of each link that landed in a
 * tab. The chip lasts seconds; the record keeps "Why here?", Move and Undo for later.
 */

const STORAGE_KEY = 'forca.link-log.v1'
const MAX_LANDINGS = 100
// A page may still change its address by itself this long after it lands (redirects, sign-in).
export const SETTLE_MS = 10_000

export type LandingRecord = {
  id: string
  /** The link as it landed, after cleaning. */
  url: string
  at: number
  worktreeId: string
  /** The page's browser tab. */
  tabId: string
  /** The link opened a new tab (not one already open), so Undo and Move may close it. */
  created: boolean
  quiet: boolean
  /** The workspace on screen when the link came. */
  before: string | null
  /** Null when no rule or clue placed it. */
  reason: LinkReason | null
  sender: LinkSenderClue | null
  /** The one signed-in profile the page opened in. */
  profile: string | null
  /** The page's address once it settled; a later change means you used the page. */
  settledUrl: string | null
}

const RecordsSchema = lazyZodSchema(() => {
  const reason = z.discriminatedUnion('clue', [
    z.object({ clue: z.literal('open-tab') }),
    z.object({ clue: z.literal('dev-server'), port: z.number() }),
    z.object({ clue: z.literal('agent'), agent: z.string().nullable() }),
    z.object({ clue: z.enum(['pr', 'mr', 'issue']), number: z.number() }),
    z.object({ clue: z.literal('branch'), branch: z.string() }),
    z.object({ clue: z.literal('repo'), repo: z.string() }),
    z.object({ clue: z.literal('rule'), rule: LinkRuleSchema }),
    z.object({ clue: z.literal('last-link') }),
    z.object({ clue: z.literal('app'), app: z.enum(['zoom', 'figma', 'slack']) }),
    z.object({ clue: z.literal('meeting') }),
    z.object({ clue: z.literal('meeting-event'), title: z.string(), space: z.string() }),
    z.object({
      clue: z.literal('preview'),
      branch: z.string().nullable(),
      number: z.number().nullable()
    }),
    z.object({ clue: z.literal('task'), task: z.string() }),
    z.object({ clue: z.literal('sign-in'), site: z.string() })
  ])
  const record = z.object({
    id: z.string(),
    url: z.string(),
    at: z.number(),
    worktreeId: z.string(),
    tabId: z.string(),
    created: z.boolean(),
    quiet: z.boolean(),
    before: z.string().nullable(),
    reason: reason.nullable(),
    sender: z
      .object({ app: z.string(), name: z.string(), title: z.string().nullable() })
      .nullable(),
    profile: z.string().nullable(),
    settledUrl: z.string().nullable()
  })
  // One bad record must not drop the rest.
  return z.array(z.unknown()).transform((items) =>
    items.flatMap((item) => {
      const parsed = record.safeParse(item)
      return parsed.success ? [parsed.data] : []
    })
  )
})

function load(): LandingRecord[] {
  const parsed = RecordsSchema.safeParse(readLocalJson(STORAGE_KEY) ?? [])
  return parsed.success ? parsed.data : []
}

type LinkLogState = {
  /** Newest first. */
  landings: LandingRecord[]
  record: (landing: Omit<LandingRecord, 'id' | 'at' | 'settledUrl'>) => LandingRecord
  settle: (id: string, url: string) => void
  forget: (id: string) => void
}

export const useLinkLog = create<LinkLogState>((set) => ({
  landings: load(),
  record: (landing) => {
    const entry: LandingRecord = {
      ...landing,
      id: createNonSecureContextUuid(),
      at: Date.now(),
      settledUrl: null
    }
    set((state) => ({ landings: [entry, ...state.landings].slice(0, MAX_LANDINGS) }))
    return entry
  },
  settle: (id, url) =>
    set((state) => ({
      landings: state.landings.map((entry) =>
        entry.id === id ? { ...entry, settledUrl: url } : entry
      )
    })),
  forget: (id) => set((state) => ({ landings: state.landings.filter((entry) => entry.id !== id) }))
}))

useLinkLog.subscribe((state, previous) => {
  if (state.landings !== previous.landings) {
    writeLocalJson(STORAGE_KEY, state.landings)
  }
})

/** Where the page is now: its workspace and address, or null once it is closed. */
export function pageNow(tabId: string): { worktreeId: string; url: string } | null {
  const all = useAppStore.getState().browserTabsByWorktree
  for (const [worktreeId, tabs] of Object.entries(all)) {
    const tab = tabs.find((entry) => entry.id === tabId)
    if (tab) {
      return { worktreeId, url: tab.url }
    }
  }
  return null
}

function withoutHash(url: string): string {
  const at = url.indexOf('#')
  return at === -1 ? url : url.slice(0, at)
}

/**
 * True when you used the page since it landed: it went to another address after it settled.
 * In its first seconds a page only redirects by itself, so it counts as unused.
 */
export function usedSinceLanding(landing: LandingRecord, now = Date.now()): boolean {
  const page = pageNow(landing.tabId)
  if (!page) {
    return true
  }
  if (now - landing.at < SETTLE_MS) {
    return false
  }
  return withoutHash(page.url) !== withoutHash(landing.settledUrl ?? landing.url)
}

/** Notes the page's address once it settled, so a later change counts as use. */
export function settleLater(landing: LandingRecord): void {
  setTimeout(() => {
    const page = pageNow(landing.tabId)
    if (page) {
      useLinkLog.getState().settle(landing.id, page.url)
    }
  }, SETTLE_MS)
}

/** The newest landing of this browser tab. */
export function landingOfTab(tabId: string): LandingRecord | null {
  return useLinkLog.getState().landings.find((entry) => entry.tabId === tabId) ?? null
}
