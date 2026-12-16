import { z } from 'zod'
import { create } from 'zustand'
import { lazyZodSchema } from '../../../../shared/schema/lazy-zod-schema'
import { createNonSecureContextUuid } from '../../../../shared/identifiers/non-secure-context-uuid'
import { readLocalJson, writeLocalJson } from '../browser/new-tab/local-json'
import { useSpaces } from '../spaces/spaces-store'
import {
  MAX_MOVES,
  offerKey,
  reorderRules,
  type LearnedMove,
  type LinkRule,
  type LinkRuleMatch,
  type LinkRuleTarget
} from './link-rules'

/**
 * Forca fork (fleet/plans/link-routing.md, step 2): Settings › Links, kept in localStorage like
 * the other fork stores.
 */

const STORAGE_KEY = 'forca.link-rules.v1'

/** Where a link goes when no rule or clue placed it. */
export type LinkFallback = 'on-screen' | 'last-link' | 'link-window'

export type SmartRoutes = {
  openTab: boolean
  devServer: boolean
  agentLinks: boolean
  forge: boolean
  learn: boolean
}

const ALL_SMART: SmartRoutes = {
  openTab: true,
  devServer: true,
  agentLinks: true,
  forge: true,
  learn: true
}

const SavedSchema = lazyZodSchema(() => {
  const match = z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('site'), value: z.string() }),
    z.object({ kind: z.literal('contains'), value: z.string() }),
    z.object({ kind: z.literal('exact'), value: z.string() })
  ])
  const target = z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('space'), spaceId: z.string() }),
    z.object({ kind: z.literal('on-screen') }),
    z.object({ kind: z.literal('link-window') }),
    z.object({ kind: z.literal('system-browser') })
  ])
  return z.object({
    rules: z
      .array(
        z.object({
          id: z.string(),
          enabled: z.boolean(),
          match,
          target,
          source: z.enum(['manual', 'learned', 'arc'])
        })
      )
      .catch([]),
    smart: z
      .object({
        openTab: z.boolean(),
        devServer: z.boolean(),
        agentLinks: z.boolean(),
        forge: z.boolean(),
        learn: z.boolean()
      })
      .partial()
      .catch({}),
    fallback: z.enum(['on-screen', 'last-link', 'link-window']).optional().catch(undefined),
    lastLanded: z.string().nullable().catch(null),
    moves: z.array(z.object({ site: z.string(), spaceId: z.string(), at: z.number() })).catch([]),
    declined: z.array(z.string()).catch([])
  })
})

export type LinkRoutingSettings = {
  rules: LinkRule[]
  smart: SmartRoutes
  fallback: LinkFallback
  /** The workspace the last outside link opened in, for the "where the last link went" fallback. */
  lastLanded: string | null
  moves: LearnedMove[]
  declined: string[]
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
    lastLanded: data?.lastLanded ?? null,
    moves: data?.moves ?? [],
    declined: data?.declined ?? []
  }
}

type LinkRoutingState = LinkRoutingSettings & {
  addRules: (
    rules: { match: LinkRuleMatch; target: LinkRuleTarget; source: LinkRule['source'] }[]
  ) => void
  updateRule: (id: string, change: Partial<Pick<LinkRule, 'enabled' | 'match' | 'target'>>) => void
  removeRule: (id: string) => void
  moveRule: (from: number, to: number) => void
  setSmart: (key: keyof SmartRoutes, on: boolean) => void
  setFallback: (fallback: LinkFallback) => void
  setLastLanded: (worktreeId: string) => void
  recordMove: (move: LearnedMove) => void
  decline: (site: string, spaceId: string) => void
}

export const useLinkRouting = create<LinkRoutingState>((set) => ({
  ...load(),
  addRules: (added) =>
    set((state) => ({
      rules: [
        ...state.rules,
        ...added.map((rule) => ({ ...rule, id: createNonSecureContextUuid(), enabled: true }))
      ]
    })),
  updateRule: (id, change) =>
    set((state) => ({
      rules: state.rules.map((rule) => (rule.id === id ? { ...rule, ...change } : rule))
    })),
  removeRule: (id) => set((state) => ({ rules: state.rules.filter((rule) => rule.id !== id) })),
  moveRule: (from, to) => set((state) => ({ rules: reorderRules(state.rules, from, to) })),
  setSmart: (key, on) => set((state) => ({ smart: { ...state.smart, [key]: on } })),
  setFallback: (fallback) => set({ fallback }),
  setLastLanded: (worktreeId) => set({ lastLanded: worktreeId }),
  recordMove: (move) => set((state) => ({ moves: [...state.moves, move].slice(-MAX_MOVES) })),
  decline: (site, spaceId) =>
    set((state) => ({ declined: [...state.declined, offerKey(site, spaceId)] }))
}))

useLinkRouting.subscribe((state) => {
  const { rules, smart, fallback, lastLanded, moves, declined } = state
  writeLocalJson(STORAGE_KEY, { rules, smart, fallback, lastLanded, moves, declined })
})
