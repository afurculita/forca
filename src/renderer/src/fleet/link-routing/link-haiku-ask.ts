import { useAppStore } from '@/store/index'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { runtimeTargetForOwnerEnvironment } from '@/runtime/rpc/targets/runtime-client-target'
import type { LinkHaikuResult } from '../../../../shared/fleet/link-haiku-prompt'
import { spaceOfWorktree } from '../spaces/space-data'
import { spaceLooks } from '../spaces/space-home'
import { showLinkSuggestion } from './LinkSuggestionChip'
import { currentUrl, moveLinkTo } from './link-moves'
import type { LinkSenderClue } from './link-rules'
import { useLinkRouting } from './link-routing-store'
import { namedSpaces, spaceWorkspace } from './link-spaces'

/**
 * Forca fork (fleet/plans/link-routing.md, step 7, "ask Haiku"): with the switch on in Settings ›
 * Links (off by default), an unsure link still lands at once; Haiku then gets its address, page
 * title and your space names. When it names a space, a chip offers to move the link there, or the
 * Unsorted row offers it. Nothing moves by itself.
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

async function suggest(
  url: string,
  landed: Exclude<UnsureLanding, null>,
  sender: LinkSenderClue | null
): Promise<void> {
  const spaceId = await askHaiku(url)
  if (!spaceId) {
    return
  }
  if (landed.kind === 'unsorted') {
    useLinkRouting.getState().suggestUnsorted(landed.id, spaceId)
    return
  }
  const state = useAppStore.getState()
  const { worktreeId, tabId } = landed
  if (spaceOfWorktree(state, worktreeId) === spaceId || !tabId) {
    return
  }
  const looks = spaceLooks(spaceId)
  showLinkSuggestion({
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

export function askHaikuLater(
  url: string,
  landed: UnsureLanding,
  sender: LinkSenderClue | null
): void {
  if (landed && useLinkRouting.getState().smart.haiku) {
    void suggest(url, landed, sender).catch(() => {})
  }
}
