// Forca fork: the claim check that is open (fleet/plans/wikipedia.md, step 4). One at a time: a
// new check replaces the last. Answers are kept while the app runs, so checking again is free.
import { create } from 'zustand'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { openLinkInNewBrowserTab } from '@/lib/browser/palette/open-client-hosted-link-beside-page'
import {
  CLAIM_MAX_CHARS,
  CLAIM_MIN_CHARS,
  CLAIM_SOURCE_URLS,
  CLAIM_URL_CHARS,
  type ClaimCheckReply
} from '../../../../shared/fleet/reading/reading-claim'

const TIMEOUT_MS = 90_000
const KEPT = 50

/** Where the card draws: over a web page, or inside a reading view. */
export type ClaimHost = 'page' | 'reading'

export type ClaimCheckStart = {
  host: ClaimHost
  pageId: string
  claim: string
  /** The point the card opens below, in window pixels. */
  at: { x: number; y: number }
  /** Opens a source in a tab. */
  open: (url: string) => void
  lang?: string
  /** A footnote's links: check the cited page instead of Wikipedia. */
  sourceUrls?: string[]
}

export type ClaimCheck = ClaimCheckStart & {
  id: number
  state: 'busy' | 'done' | 'failed'
  reply?: ClaimCheckReply
}

export const useClaimCheck = create<{ check: ClaimCheck | null }>(() => ({ check: null }))

const kept = new Map<string, ClaimCheckReply>()
let lastId = 0

/** Wikipedia's language for a check: the page's own wiki on Wikipedia, else the page language. */
export function claimLang(pageUrl: string, lang: string): string {
  try {
    const wiki = /^([a-z]{2,3}(?:-[a-z]+)?)\.(?:m\.)?wikipedia\.org$/i.exec(
      new URL(pageUrl).hostname
    )
    if (wiki) {
      return wiki[1].toLowerCase()
    }
  } catch {
    // Not a web address: fall through to the page language.
  }
  const primary = lang.split(/[-_]/)[0]?.toLowerCase() ?? ''
  return /^[a-z]{2,3}$/.test(primary) ? primary : 'en'
}

function keyOf(start: ClaimCheckStart, claim: string, urls: string[]): string {
  return JSON.stringify([urls.length > 0 ? urls : (start.lang ?? 'en'), claim])
}

export function startClaimCheck(start: ClaimCheckStart): void {
  const claim = start.claim.replace(/\s+/g, ' ').trim().slice(0, CLAIM_MAX_CHARS)
  if (claim.length < CLAIM_MIN_CHARS) {
    return
  }
  const sourceUrls = (start.sourceUrls ?? [])
    .filter((url) => url.length <= CLAIM_URL_CHARS)
    .slice(0, CLAIM_SOURCE_URLS)
  const id = ++lastId
  const key = keyOf(start, claim, sourceUrls)
  const known = kept.get(key)
  const base = { ...start, claim, sourceUrls, id }
  if (known) {
    useClaimCheck.setState({ check: { ...base, state: 'done', reply: known } })
    return
  }
  useClaimCheck.setState({ check: { ...base, state: 'busy' } })
  const finish = (patch: Pick<ClaimCheck, 'state' | 'reply'>): void => {
    const now = useClaimCheck.getState().check
    if (now?.id === id) {
      useClaimCheck.setState({ check: { ...now, ...patch } })
    }
  }
  callRuntimeRpc<ClaimCheckReply>(
    { kind: 'local' },
    'fleetReading.checkClaim',
    {
      pageId: start.pageId,
      claim,
      ...(start.lang ? { lang: start.lang } : {}),
      ...(sourceUrls.length > 0 ? { sourceUrls } : {})
    },
    { timeoutMs: TIMEOUT_MS }
  ).then(
    (reply) => {
      kept.delete(key)
      kept.set(key, reply)
      if (kept.size > KEPT) {
        const oldest = kept.keys().next().value
        if (oldest !== undefined) {
          kept.delete(oldest)
        }
      }
      finish({ state: 'done', reply })
    },
    () => finish({ state: 'failed', reply: undefined })
  )
}

export function retryClaimCheck(): void {
  const check = useClaimCheck.getState().check
  if (check) {
    const { id: _id, state: _state, reply: _reply, ...start } = check
    startClaimCheck(start)
  }
}

export function closeClaimCheck(): void {
  useClaimCheck.setState({ check: null })
}

/** "Check on Wikipedia" from a web page's right-click menu: sources open in new tabs beside it. */
export function checkPageClaim(input: {
  browserPageId: string
  worktreeId: string
  text: string
  pageUrl: string
  at: { x: number; y: number }
}): void {
  startClaimCheck({
    host: 'page',
    pageId: input.browserPageId,
    claim: input.text,
    at: { x: input.at.x, y: input.at.y },
    lang: claimLang(input.pageUrl, ''),
    open: (url) =>
      openLinkInNewBrowserTab({
        sourcePageId: input.browserPageId,
        worktreeId: input.worktreeId,
        url,
        activate: true
      })
  })
}
