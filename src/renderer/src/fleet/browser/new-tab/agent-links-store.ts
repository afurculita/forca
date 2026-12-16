import { create } from 'zustand'
import { useAppStore } from '@/store/index'
import {
  isAgentLinkCandidate,
  type FleetPrintedUrlEvent
} from '../../../../../shared/fleet/browser-agent-links'
import type { BrowserTabCreateRequest } from '../../../../../shared/browser/workspaces/browser-tab-create-request'
import {
  addAgentLink,
  agentForTerminal,
  latestAgentInWorkspace,
  parseAgentLinks,
  type FleetAgentLink
} from './agent-links-model'
import { readLocalJson, writeLocalJson } from './local-json'
import { registerFleetPortClash } from '../port-clash/port-clash-listen'

const STORAGE_KEY = 'forca.browserNewTab.agentLinks.v1'
const NO_LINKS: FleetAgentLink[] = []

type AgentLinksState = {
  byWorktree: Record<string, FleetAgentLink[]>
  add: (worktreeId: string, link: FleetAgentLink) => void
}

let saveTimer: ReturnType<typeof setTimeout> | null = null

export const useFleetAgentLinks = create<AgentLinksState>((set, get) => ({
  byWorktree: parseAgentLinks(readLocalJson(STORAGE_KEY)),
  add: (worktreeId, link) => {
    set((state) => ({
      byWorktree: {
        ...state.byWorktree,
        [worktreeId]: addAgentLink(state.byWorktree[worktreeId] ?? NO_LINKS, link)
      }
    }))
    // Why a short delay: an agent can print many URLs in one burst; one write covers them.
    if (saveTimer === null) {
      saveTimer = setTimeout(() => {
        saveTimer = null
        writeLocalJson(STORAGE_KEY, get().byWorktree)
      }, 1000)
    }
  }
}))

export function useWorkspaceAgentLinks(worktreeId: string): FleetAgentLink[] {
  return useFleetAgentLinks((s) => s.byWorktree[worktreeId] ?? NO_LINKS)
}

function onPrintedUrl(event: FleetPrintedUrlEvent): void {
  const state = useAppStore.getState()
  const agent = agentForTerminal({
    ptyId: event.ptyId,
    ptyIdsByTabId: state.ptyIdsByTabId,
    statuses: state.agentStatusByPaneKey.values()
  })
  // A plain shell's output is not an agent's link.
  if (agent === null) {
    return
  }
  useFleetAgentLinks.getState().add(event.worktreeId, {
    url: event.url,
    at: event.at,
    agent,
    source: 'printed'
  })
}

/**
 * Listens for URLs terminals print. Called once when the window starts. Also listens for servers
 * that fail on a taken port (LOCAL-260): the same terminal-output watch in main finds both.
 */
export function registerFleetAgentLinks(): () => void {
  const stopUrls = window.api.fleet?.browser.onPrintedUrl(onPrintedUrl) ?? (() => {})
  const stopClashes = registerFleetPortClash()
  return () => {
    stopUrls()
    stopClashes()
  }
}

/**
 * Records a tab that main asked this window to open in the background: the CLI and the agent
 * browser bridge. A person's own opens ask to be shown (`activate`); extensions name a fallback.
 */
export function recordFleetAgentOpenedLink(
  worktreeId: string,
  request: Pick<BrowserTabCreateRequest, 'url' | 'activate' | 'fallbackWorktreeId'>
): void {
  if (
    request.activate === true ||
    request.fallbackWorktreeId ||
    !isAgentLinkCandidate(request.url)
  ) {
    return
  }
  const statuses = useAppStore.getState().agentStatusByPaneKey.values()
  useFleetAgentLinks.getState().add(worktreeId, {
    url: request.url,
    at: Date.now(),
    agent: latestAgentInWorkspace(worktreeId, statuses),
    source: 'opened'
  })
}
