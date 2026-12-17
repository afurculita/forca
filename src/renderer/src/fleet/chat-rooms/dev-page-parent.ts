import { useAppStore } from '@/store/index'
import { workspacePortScanKeyForTarget } from '@/lib/workspace-ports/workspace-port-scan-requests'
import { refreshWorkspacePortScanForTarget } from '@/lib/workspace-ports/workspace-port-scan-refresh'
import { localPageAddress } from '../../../../shared/fleet/local-pages'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { WorkspacePort } from '../../../../shared/workspace/ports/workspace-ports'
import { findDevServerPort } from '../browser/dev-badge/dev-badge-model'
import { roomTerminalForPty } from './dev-page-parent-model'
import { workspaceOwners, type ChatKey } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

// Room tree, LOCAL-316: a local page the agent opens sits under the room's terminal that serves
// its port. The dev badge's facts find that terminal: the port's process, then its terminal.

const LOCAL_TARGET: RuntimeClientTarget = { kind: 'local' }

function localPorts(): readonly WorkspacePort[] {
  const key = workspacePortScanKeyForTarget(LOCAL_TARGET)
  return useAppStore.getState().workspacePortScansByKey[key]?.ports ?? []
}

function pageUrl(browserPageId: string): string | null {
  const state = useAppStore.getState()
  for (const pages of Object.values(state.browserPagesByWorkspace)) {
    const page = pages?.find((entry) => entry.id === browserPageId)
    if (page) {
      return page.url
    }
  }
  for (const tabs of Object.values(state.browserTabsByWorktree)) {
    const tab = tabs?.find((entry) => entry.id === browserPageId)
    if (tab) {
      return tab.url
    }
  }
  return null
}

/** The server on this Mac behind `url`. A server the agent just started may be newer than the last scan. */
async function serverFor(url: string): Promise<WorkspacePort | null> {
  const known = findDevServerPort(url, localPorts())
  if (known?.pid) {
    return known
  }
  await refreshWorkspacePortScanForTarget({
    runtimeTarget: LOCAL_TARGET,
    fresh: true,
    replaceWorkspacePortScans: useAppStore.getState().replaceWorkspacePortScans,
    getWorkspacePortScansByKey: () => useAppStore.getState().workspacePortScansByKey
  })
  return findDevServerPort(url, localPorts())
}

// A page's address and a fresh port scan can lag the page opening: look again a few times.
const TRY_AT_MS = [0, 1_000, 3_000, 8_000]

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

/** The page's place under the chat, as it was linked: anything else means it moved since. */
function stillUnderChat(worktreeId: string, tabId: string, chat: ChatKey): boolean {
  const link = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId).links[tabId]
  return link?.chat === chat && !link.from
}

/** The room terminal serving the page, or null. 'not-local' ends the search early. */
async function findServingTerminal(
  worktreeId: string,
  chat: ChatKey,
  browserPageId: string
): Promise<string | null | 'not-local'> {
  const api = window.api.fleet?.devServer
  const url = pageUrl(browserPageId)
  if (!api || (url && !localPageAddress(url))) {
    return 'not-local'
  }
  const server = url ? await serverFor(url) : null
  const info = server?.pid ? await api.info(server.pid) : null
  if (!info?.ptyId || info.ptyWorktreeId !== worktreeId) {
    return null
  }
  const app = useAppStore.getState()
  return roomTerminalForPty({
    ptyId: info.ptyId,
    chat,
    tabs: app.unifiedTabsByWorktree[worktreeId] ?? [],
    ptyIdsByTabId: app.ptyIdsByTabId,
    links: workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId).links
  })
}

/**
 * Moves a page the chat's agent opened under the room terminal that serves it. With no such
 * terminal, or once the page has another place, it stays where it is (under the chat).
 */
export async function placeDevPageUnderItsTerminal(
  worktreeId: string,
  tabId: string,
  chat: ChatKey,
  browserPageId: string
): Promise<void> {
  let waited = 0
  for (const at of TRY_AT_MS) {
    await delay(at - waited)
    waited = at
    if (!stillUnderChat(worktreeId, tabId, chat)) {
      return
    }
    const terminal = await findServingTerminal(worktreeId, chat, browserPageId)
    if (terminal === 'not-local') {
      return
    }
    // Checked again: the person may have moved the page while the scan ran.
    if (terminal && stillUnderChat(worktreeId, tabId, chat)) {
      const owners = useChatTabOwners.getState()
      const link = workspaceOwners(owners.byWorkspace, worktreeId).links[tabId]
      owners.link(worktreeId, tabId, chat, link?.by ?? 'agent', { at: link?.at, from: terminal })
      return
    }
  }
}
