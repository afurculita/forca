// Forca fork: how the proxy reads a page's accessibility tree for the agent's CDP client. The tree
// travels as text (cdp-text-reply-session.ts), and an action's settle can fetch it ahead, while the
// page still rests, so the read that follows finds it ready (fleet/plans/fast-browser-actions.md).
import type { WebContents } from 'electron'
import { readRemoteCliAdmittedPage } from '../../routing/input-ownership/remote-cli-page-admission'
import { CdpResultText, canReplyAsText, requestCdpResultText } from './cdp-text-reply-session'

const AX_TREE_METHOD = 'Accessibility.getFullAXTree'
// The read follows its settle within a helper start (about 10 ms). A tree left longer, behind
// another page's read, could miss a later change, so it is not served.
const USABLE_FOR_MS = 250
// Password values reach the tree as bullets, written raw or as \u escapes; those replies get parsed and masked.
const BULLETS = /[\u2022\u25CF\u25E6\u25A0]|\\u(?:2022|25cf|25e6|25a0)/i

type Prefetch = { tree: Promise<CdpResultText | null>; usableUntil: number | null }

const prefetches = new WeakMap<WebContents, Prefetch>()

export type AxTreePrefetch = {
  /** The page provably did not change since the fetch began: the next read may take this tree. */
  use: () => void
  drop: () => void
}

/** Starts fetching the whole tree now. Only `use` lets a read take it, and only once. */
export function prefetchAxTree(guest: WebContents): AxTreePrefetch {
  const entry: Prefetch = {
    tree: requestCdpResultText(guest, AX_TREE_METHOD, {}),
    usableUntil: null
  }
  prefetches.set(guest, entry)
  const current = (): boolean => prefetches.get(guest) === entry
  return {
    use: () => {
      if (current()) {
        entry.usableUntil = Date.now() + USABLE_FOR_MS
      }
    },
    drop: () => {
      if (current()) {
        prefetches.delete(guest)
      }
    }
  }
}

function takePrefetch(
  guest: WebContents,
  params: Record<string, unknown>
): Promise<CdpResultText | null> | null {
  const entry = prefetches.get(guest)
  // A frame or depth request wants a different tree.
  if (!entry || entry.usableUntil === null || Object.keys(params).length > 0) {
    return null
  }
  prefetches.delete(guest)
  return Date.now() <= entry.usableUntil ? entry.tree : null
}

/**
 * Sends a command; the root session's accessibility tree comes back as CdpResultText when it can.
 * Anything else, and any text read that fails, goes through `send` as before.
 */
export async function readCdpReply(
  guest: WebContents,
  method: string,
  params: Record<string, unknown>,
  sessionId: string | undefined,
  send: () => Promise<unknown>
): Promise<unknown> {
  if (method !== AX_TREE_METHOD || sessionId !== undefined || !canReplyAsText(guest)) {
    return send()
  }
  // The same admission checks as the usual read, before and after.
  const text = await readRemoteCliAdmittedPage(
    guest.id,
    () => takePrefetch(guest, params) ?? requestCdpResultText(guest, method, params)
  )
  return text ?? send()
}

/** A tree that may show a password field is parsed, so the mask can work on it. */
export function withMaskableAxNodes(result: unknown): unknown {
  if (!(result instanceof CdpResultText) || !BULLETS.test(result.json)) {
    return result
  }
  const parsed: unknown = JSON.parse(result.json)
  return parsed
}
