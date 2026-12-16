// Forca fork: Settings search entry for "Where new chats work" (fleet/plans/chat-worktrees.md).
import type { SettingsSearchEntry } from '@/components/settings/search/settings-search'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import { translate } from '@/i18n/i18n'

export const CHAT_WORKSPACE_SECTION_ID = 'agents-fleet-chat-workspace'

export const getChatWorkspaceTitle = (): string =>
  translate('fleet.chatWorktrees.title', 'Where new chats work')

export const getChatWorkspaceDescription = (): string =>
  translate(
    'fleet.chatWorktrees.description',
    'A chat in its own worktree gets a new branch, so two agents never edit the same files. It shows under its workspace in the sidebar.'
  )

export const getChatWorkspaceSearchEntry = createLocalizedCatalog((): SettingsSearchEntry => ({
  targetSectionId: CHAT_WORKSPACE_SECTION_ID,
  title: getChatWorkspaceTitle(),
  description: getChatWorkspaceDescription(),
  keywords: [
    translate('fleet.chatWorktrees.keywordWorktree', 'worktree'),
    translate('fleet.chatWorktrees.keywordBranch', 'branch'),
    translate('fleet.chatWorktrees.keywordParallel', 'parallel'),
    translate('fleet.chatWorktrees.keywordChat', 'new chat')
  ]
}))
