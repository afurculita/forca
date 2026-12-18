import { z } from 'zod'
import { create } from 'zustand'
import { lazyZodSchema } from '../../../../shared/schema/lazy-zod-schema'
import { createNonSecureContextUuid } from '../../../../shared/identifiers/non-secure-context-uuid'
import { readLocalJson, writeLocalJson } from '../browser/new-tab/local-json'
import { useSpaces } from '../spaces/spaces-store'
import {
  MAX_MOVES,
  reorderRules,
  type LearnedMove,
  type LinkRule,
  type LinkRuleMatch,
  type LinkRuleTarget
} from './link-rules'

/**
 * Forca fork (fleet/plans/link-routing.md, steps 2–7): Settings › Links, kept in localStorage like
 * the other fork stores.
 */

const STORAGE_KEY = 'forca.link-rules.v1'

/** Where a link goes when no rule or clue placed it. */
export type LinkFallback = 'on-screen' | 'link-window' | 'unsorted'

/** A link routed to another workspace: switch there (default), or land quietly (step 6). */
export type LinkLanding = 'switch' | 'quiet'

/** A link that landed quietly and is not seen yet: its space's dock square counts it. */
export type QuietLink = { worktreeId: string; tabId: string; spaceId: string | null; at: number }

/** A link Forca was not sure about, kept in the sidebar's Unsorted list. */
export type UnsortedLink = {
  id: string
  url: string
  /** The app that sent it, kept so a Move from the list still teaches per sender. */
  sender: { app: string; name: string; title: string | null } | null
  at: number
  /** The space Haiku, or a space name in the link, points to (step 7): a one-click Move. */
  suggestion?: string | null
  suggestedBy?: 'haiku' | 'name'
}

// The Unsorted list keeps this many links, newest first.
const MAX_UNSORTED = 30

export type SmartRoutes = {
  openTab: boolean
  devServer: boolean
  agentLinks: boolean
  forge: boolean
  /** Which app sent a link, and its window title (step 3). */
  sender: boolean
  learn: boolean
  /** Unwrap safe-link redirects and drop tracking parameters (step 4). */
  clean: boolean
  /** Follow bit.ly, t.co and other short links to see where they go (step 4). */
  expand: boolean
  /** Meeting and design links open in their Mac apps; Meet goes to your other browser. */
  zoomApp: boolean
  meetBrowser: boolean
  figmaApp: boolean
  slackApp: boolean
  /** A new tab opens in the one profile signed in to the site (step 7). */
  profile: boolean
  /** A call whose calendar event names a project opens that project and its notes (step 7). */
  meetings: boolean
  /** Ask Haiku about unsure links: sends the address and page title (step 7, off by default). */
  haiku: boolean
  /** Sign-in returns, task links and preview deploys (link-routing-next.md, step 6). */
  signIn: boolean
  tasks: boolean
  previews: boolean
  /** A space named in the channel, page title or address is suggested (next.md, step 7). */
  names: boolean
}

const ALL_SMART: SmartRoutes = {
  openTab: true,
  devServer: true,
  agentLinks: true,
  forge: true,
  sender: true,
  learn: true,
  clean: true,
  expand: true,
  zoomApp: true,
  meetBrowser: true,
  figmaApp: true,
  slackApp: true,
  profile: true,
  meetings: true,
  haiku: false,
  signIn: true,
  tasks: true,
  previews: true,
  names: true
}

/** An app that sent links lately, for the rule form and Try a link. */
export type KnownSender = { app: string; name: string }

// How many sending apps Settings › Links offers to pick from.
const MAX_SENDERS = 12

/** One rule as saved. The link log keeps a copy of the rule that placed each link. */
export const LinkRuleSchema = lazyZodSchema(() => {
  const match = z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('site'), value: z.string() }),
    z.object({ kind: z.literal('contains'), value: z.string() }),
    z.object({ kind: z.literal('exact'), value: z.string() }),
    z.object({ kind: z.literal('sender-app'), app: z.string(), name: z.string() }),
    z.object({
      kind: z.literal('sender-title'),
      app: z.string(),
      name: z.string(),
      value: z.string()
    })
  ])
  const target = z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('space'), spaceId: z.string() }),
    z.object({ kind: z.literal('on-screen') }),
    z.object({ kind: z.literal('link-window') }),
    z.object({ kind: z.literal('system-browser') })
  ])
  return z.object({
    id: z.string(),
    enabled: z.boolean(),
    match,
    target,
    source: z.enum(['manual', 'learned', 'arc']),
    uses: z.number().optional().catch(undefined)
  })
})

const SavedSchema = lazyZodSchema(() => {
  const sender = z.object({ app: z.string(), name: z.string() })
  return z.object({
    rules: z.array(LinkRuleSchema).catch([]),
    smart: z
      .object({
        openTab: z.boolean(),
        devServer: z.boolean(),
        agentLinks: z.boolean(),
        forge: z.boolean(),
        sender: z.boolean(),
        learn: z.boolean(),
        clean: z.boolean(),
        expand: z.boolean(),
        zoomApp: z.boolean(),
        meetBrowser: z.boolean(),
        figmaApp: z.boolean(),
        slackApp: z.boolean(),
        profile: z.boolean(),
        meetings: z.boolean(),
        haiku: z.boolean(),
        signIn: z.boolean(),
        tasks: z.boolean(),
        previews: z.boolean(),
        names: z.boolean()
      })
      .partial()
      .catch({}),
    fallback: z
      .enum(['on-screen', 'last-link', 'link-window', 'unsorted'])
      // "Where the last link went" is gone (link-routing-next.md): nobody could predict it.
      .transform((value) => (value === 'last-link' ? 'on-screen' : value))
      .optional()
      .catch(undefined),
    landing: z.enum(['switch', 'quiet']).optional().catch(undefined),
    unsorted: z
      .array(
        z.object({
          id: z.string(),
          url: z.string(),
          sender: z
            .object({ app: z.string(), name: z.string(), title: z.string().nullable() })
            .nullable(),
          at: z.number(),
          suggestion: z.string().nullable().optional(),
          suggestedBy: z.enum(['haiku', 'name']).optional()
        })
      )
      .catch([]),
    moves: z
      .array(
        z.object({
          site: z.string(),
          spaceId: z.string(),
          at: z.number(),
          sender: sender.extend({ place: z.string().nullable() }).optional()
        })
      )
      .catch([]),
    declined: z.array(z.string()).catch([]),
    senders: z.array(sender).catch([])
  })
})

export type LinkRoutingSettings = {
  rules: LinkRule[]
  smart: SmartRoutes
  fallback: LinkFallback
  landing: LinkLanding
  /** Unsure links waiting in the sidebar, newest first. */
  unsorted: UnsortedLink[]
  moves: LearnedMove[]
  declined: string[]
  /** Apps that sent links lately, newest first. */
  senders: KnownSender[]
}

function load(): LinkRoutingSettings {
  const parsed = SavedSchema.safeParse(readLocalJson(STORAGE_KEY) ?? {})
  const data = parsed.success ? parsed.data : null
  // Before Settings › Links, Settings › Spaces chose between the screen and the link window.
  const oldChoice: LinkFallback =
    useSpaces.getState().linksIn === 'window' ? 'link-window' : 'on-screen'
  return {
    rules: data?.rules ?? [],
    smart: { ...ALL_SMART, ...data?.smart },
    fallback: data?.fallback ?? oldChoice,
    landing: data?.landing ?? 'switch',
    unsorted: data?.unsorted ?? [],
    moves: data?.moves ?? [],
    declined: data?.declined ?? [],
    senders: data?.senders ?? []
  }
}

type LinkRoutingState = LinkRoutingSettings & {
  /** Quiet landings not seen yet. Not saved: they are about this run's tabs. */
  quiet: QuietLink[]
  setLanding: (landing: LinkLanding) => void
  noteQuiet: (link: QuietLink) => void
  /** You looked at a workspace: its quiet links are seen. */
  seeQuiet: (worktreeId: string) => void
  /** A quiet link's tab was undone or moved. */
  dropQuiet: (tabId: string) => void
  /** Returns the new entry's id. */
  addUnsorted: (link: Omit<UnsortedLink, 'id' | 'at'>) => string
  suggestUnsorted: (id: string, spaceId: string, by: 'haiku' | 'name') => void
  removeUnsorted: (id: string) => void
  clearUnsorted: () => void
  /** Adds rules, turned on, and returns them as made. */
  addRules: (
    rules: { match: LinkRuleMatch; target: LinkRuleTarget; source: LinkRule['source'] }[]
  ) => LinkRule[]
  updateRule: (id: string, change: Partial<Pick<LinkRule, 'enabled' | 'match' | 'target'>>) => void
  removeRule: (id: string) => void
  moveRule: (from: number, to: number) => void
  setSmart: (key: keyof SmartRoutes, on: boolean) => void
  setFallback: (fallback: LinkFallback) => void
  /** A rule placed a link: its use count goes up. */
  countRuleUse: (id: string) => void
  recordMove: (move: LearnedMove) => void
  /** The user said No to an offer; `key` is from `offerKey` or `senderOfferKey`. */
  decline: (key: string) => void
  noteSender: (sender: KnownSender) => void
}

export const useLinkRouting = create<LinkRoutingState>((set, get) => ({
  ...load(),
  quiet: [],
  setLanding: (landing) => set({ landing }),
  noteQuiet: (link) =>
    set((state) => ({
      quiet: [...state.quiet.filter((known) => known.tabId !== link.tabId), link]
    })),
  seeQuiet: (worktreeId) =>
    set((state) =>
      state.quiet.some((link) => link.worktreeId === worktreeId)
        ? { quiet: state.quiet.filter((link) => link.worktreeId !== worktreeId) }
        : state
    ),
  dropQuiet: (tabId) =>
    set((state) => ({ quiet: state.quiet.filter((link) => link.tabId !== tabId) })),
  addUnsorted: (link) => {
    const id = createNonSecureContextUuid()
    set({
      unsorted: [
        { ...link, id, at: Date.now() },
        ...get().unsorted.filter((known) => known.url !== link.url)
      ].slice(0, MAX_UNSORTED)
    })
    return id
  },
  suggestUnsorted: (id, spaceId, by) =>
    set((state) => ({
      unsorted: state.unsorted.map((link) =>
        link.id === id ? { ...link, suggestion: spaceId, suggestedBy: by } : link
      )
    })),
  removeUnsorted: (id) =>
    set((state) => ({ unsorted: state.unsorted.filter((link) => link.id !== id) })),
  clearUnsorted: () => set({ unsorted: [] }),
  addRules: (added) => {
    const made = added.map((rule) => ({ ...rule, id: createNonSecureContextUuid(), enabled: true }))
    set((state) => ({ rules: [...state.rules, ...made] }))
    return made
  },
  updateRule: (id, change) =>
    set((state) => ({
      rules: state.rules.map((rule) => (rule.id === id ? { ...rule, ...change } : rule))
    })),
  removeRule: (id) => set((state) => ({ rules: state.rules.filter((rule) => rule.id !== id) })),
  moveRule: (from, to) => set((state) => ({ rules: reorderRules(state.rules, from, to) })),
  setSmart: (key, on) => set((state) => ({ smart: { ...state.smart, [key]: on } })),
  setFallback: (fallback) => set({ fallback }),
  countRuleUse: (id) =>
    set((state) => ({
      rules: state.rules.map((rule) =>
        rule.id === id ? { ...rule, uses: (rule.uses ?? 0) + 1 } : rule
      )
    })),
  recordMove: (move) => set((state) => ({ moves: [...state.moves, move].slice(-MAX_MOVES) })),
  decline: (key) => set((state) => ({ declined: [...state.declined, key] })),
  noteSender: (sender) =>
    set((state) => {
      if (state.senders[0]?.app === sender.app && state.senders[0].name === sender.name) {
        return state
      }
      const others = state.senders.filter((known) => known.app !== sender.app)
      return { senders: [sender, ...others].slice(0, MAX_SENDERS) }
    })
}))

useLinkRouting.subscribe((state) => {
  const { rules, smart, fallback, landing, unsorted, moves, declined, senders } = state
  writeLocalJson(STORAGE_KEY, {
    rules,
    smart,
    fallback,
    landing,
    unsorted,
    moves,
    declined,
    senders
  })
})
