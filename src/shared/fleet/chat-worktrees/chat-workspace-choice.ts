// Forca fork: where a new chat works (fleet/plans/chat-worktrees.md).

/** Where a new chat works: this workspace, always its own worktree, or its own only while another agent is busy here. */
export type ChatWorkspaceChoice = 'here' | 'own' | 'own-when-busy'

export const CHAT_WORKSPACE_CHOICES: readonly ChatWorkspaceChoice[] = [
  'here',
  'own',
  'own-when-busy'
]

export function chatWorkspaceChoice(value: unknown): ChatWorkspaceChoice {
  return CHAT_WORKSPACE_CHOICES.find((choice) => choice === value) ?? 'here'
}

/** True when a new chat should get its own worktree. `canBranch` is false for folders and floating terminals. */
export function chatNeedsOwnWorktree(
  choice: ChatWorkspaceChoice,
  workspace: { canBranch: boolean; busy: boolean }
): boolean {
  if (!workspace.canBranch) {
    return false
  }
  return choice === 'own' || (choice === 'own-when-busy' && workspace.busy)
}

/** A child's title from the task typed for it: its first five words, one line, at most 48 characters. */
export function childTitleFromPrompt(prompt: string | undefined): string | null {
  const words = (prompt ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 5)
  const title = words.join(' ').slice(0, 48).trim()
  return title || null
}

/** The child's worktree name from its title's slug, e.g. `fix-the-login-k3f9`. */
export function childWorktreeName(titleSlug: string, suffix: string): string {
  const base = titleSlug.slice(0, 40).replace(/-+$/, '')
  return base ? `${base}-${suffix}` : `child-${suffix}`
}

/** A short worktree name for a chat started from `sourceName`, e.g. `forca-chat-k3f9`. */
export function chatWorktreeName(sourceSlug: string, suffix: string): string {
  const base = sourceSlug.slice(0, 40).replace(/-+$/, '')
  return base ? `${base}-chat-${suffix}` : `chat-${suffix}`
}
