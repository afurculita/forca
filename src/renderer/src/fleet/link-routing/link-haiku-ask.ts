import { useAppStore } from '@/store/index'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { runtimeTargetForOwnerEnvironment } from '@/runtime/rpc/targets/runtime-client-target'
import type { LinkHaikuResult } from '../../../../shared/fleet/link-haiku-prompt'
import { spaceOfWorktree } from '../spaces/space-data'
import { spaceLooks } from '../spaces/space-home'
import { showLinkSuggestion, type SuggestionWhy } from './LinkSuggestionChip'
import { currentUrl, moveLinkTo } from './link-moves'
import { senderPlace, type LinkSenderClue } from './link-rules'
import { useLinkRouting } from './link-routing-store'
import { namedSpaces, spaceNamedInTexts, spaceWorkspace } from './link-spaces'

/**
 * Forca fork (fleet/plans/link-routing.md, step 7, "ask Haiku"; link-routing-next.md, step 7): an
 * unsure link still lands at once. Then a space named in its Slack channel, page title or address,
 * else Haiku (switch off by default: it gets the address, page title and your space names), may
 * point to a space. A chip offers to move the link there, or the Unsorted row offers it. Nothing
 * moves by itself.
 */

/** Where an unsure link went: a tab, the Unsorted list, or out of Forca (null). */
export type UnsureLanding =
  | { kind: 'tab'; worktreeId: string; tabId: string | null }
  | { kind: 'unsorted'; id: string }
  | null

// The model runs the Claude CLI; give it time, since nothing waits on it.
const TIMEOUT_MS = 45_000

async function askHaiku(url: string): Promise<string | null> {
  const spaces = namedSpaces(useAppStore.getState())
  if (spaces.length === 0) {
    return null
  }
  const title = (await window.api.fleet?.linkRouting.pageTitle(url).catch(() => null)) ?? null
  const result = await callRuntimeRpc<LinkHaikuResult>(
    runtimeTargetForOwnerEnvironment(null),
    'fleetLinkRouting.ask',
    { url, title, spaces },
    { timeoutMs: TIMEOUT_MS }
  )
  const spaceId = result?.spaceId ?? null
  return spaces.some((space) => space.id === spaceId) ? spaceId : null
}

type Suggested = { spaceId: string; why: SuggestionWhy }

/** The host and path as words: `linear.app/acme/payments`. */
function addressText(url: string): string | null {
  if (!URL.canParse(url)) {
    return null
  }
  const { hostname, pathname } = new URL(url)
  const text = `${hostname.replace(/^www\./, '')}${pathname}`
  try {
    return decodeURIComponent(text)
  } catch {
    return text
  }
}

/**
 * A space named in the Slack channel, the page title or the address (link-routing-next.md, step
 * 7). The first of these that names a space decides; an unclear name suggests nothing.
 */
async function nameSuggestion(
  url: string,
  sender: LinkSenderClue | null
): Promise<Suggested | null> {
  const spaces = namedSpaces(useAppStore.getState())
  if (spaces.length === 0) {
    return null
  }
  const channel = sender ? senderPlace(sender.title, sender.name) : null
  const texts: [Extract<SuggestionWhy, { kind: 'name' }>['where'], () => Promise<string | null>][] =
    [
      ['channel', async () => channel],
      [
        'title',
        async () => (await window.api.fleet?.linkRouting.pageTitle(url).catch(() => null)) ?? null
      ],
      ['address', async () => addressText(url)]
    ]
  for (const [where, read] of texts) {
    const found = spaceNamedInTexts([await read()], spaces)
    if (found) {
      return found.clear ? { spaceId: found.space.id, why: { kind: 'name', where } } : null
    }
  }
  return null
}

async function suggestion(url: string, sender: LinkSenderClue | null): Promise<Suggested | null> {
  const { smart } = useLinkRouting.getState()
  const named = smart.names ? await nameSuggestion(url, sender) : null
  if (named || !smart.haiku) {
    return named
  }
  const spaceId = await askHaiku(url)
  return spaceId ? { spaceId, why: { kind: 'haiku' } } : null
}

async function suggest(
  url: string,
  landed: Exclude<UnsureLanding, null>,
  sender: LinkSenderClue | null
): Promise<void> {
  const found = await suggestion(url, sender)
  if (!found) {
    return
  }
  const { spaceId, why } = found
  if (landed.kind === 'unsorted') {
    useLinkRouting
      .getState()
      .suggestUnsorted(landed.id, spaceId, why.kind === 'name' ? 'name' : 'haiku')
    return
  }
  const state = useAppStore.getState()
  const { worktreeId, tabId } = landed
  if (spaceOfWorktree(state, worktreeId) === spaceId || !tabId) {
    return
  }
  const looks = spaceLooks(spaceId)
  showLinkSuggestion({
    why,
    spaceName: looks?.name ?? spaceId,
    spaceColor: looks?.color ?? null,
    onMove: () => {
      const now = useAppStore.getState()
      const target = spaceWorkspace(now, spaceId)
      if (!target) {
        return
      }
      const address = currentUrl(worktreeId, tabId, url)
      now.closeBrowserTab(tabId)
      moveLinkTo(target, address, url, sender)
    }
  })
}

/** After an unsure link lands: a space name in it, else Haiku (when on), may suggest a space. */
export function suggestLater(
  url: string,
  landed: UnsureLanding,
  sender: LinkSenderClue | null
): void {
  const { smart } = useLinkRouting.getState()
  if (landed && (smart.names || smart.haiku)) {
    void suggest(url, landed, sender).catch(() => {})
  }
}
