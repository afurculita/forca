// Forca fork: Settings search entries Forca adds to the Agents pane.
import type { SettingsSearchEntry } from '@/components/settings/search/settings-search'
import { getChatWorkspaceSearchEntry } from '../chat-worktrees/chat-workspace-search'
import { getAgentRulesSearchEntry } from './agent-rules-search'

export const getForcaAgentsSearchEntries = (): SettingsSearchEntry[] => [
  getAgentRulesSearchEntry(),
  getChatWorkspaceSearchEntry()
]
