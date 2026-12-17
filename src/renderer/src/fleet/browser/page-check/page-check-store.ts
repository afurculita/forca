import { useSyncExternalStore } from 'react'
import type { AgentMessageTarget } from '@/lib/agent-session/messaging/agent-message-target'
import type { FleetPageCheckResult, FleetPageShot } from '../../../../../shared/fleet/page-check'

// Forca fork (LOCAL-268): the last page check per agent pane, for the card in its chat.

export type PageCheckEntry = {
  worktreeId: string
  browserPageId: string
  target: AgentMessageTarget
  url: string
} & (
  | { phase: 'checking' }
  | { phase: 'ready'; result: FleetPageCheckResult; before: FleetPageShot | null }
)

const byPaneKey = new Map<string, PageCheckEntry>()
const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of listeners) {
    listener()
  }
}

export function setPageCheck(paneKey: string, entry: PageCheckEntry | null): void {
  if (entry) {
    byPaneKey.set(paneKey, entry)
  } else if (!byPaneKey.delete(paneKey)) {
    return
  }
  emit()
}

export function pageCheckOf(paneKey: string): PageCheckEntry | undefined {
  return byPaneKey.get(paneKey)
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function usePageCheck(paneKey: string | null): PageCheckEntry | undefined {
  return useSyncExternalStore(subscribe, () => (paneKey ? byPaneKey.get(paneKey) : undefined))
}
