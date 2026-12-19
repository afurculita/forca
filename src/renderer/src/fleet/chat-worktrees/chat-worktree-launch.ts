// Forca fork: a new chat can work in its own worktree, a child of the workspace it was started from
// (fleet/plans/chat-worktrees.md, phase 1).
import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import type { AppStoreKey } from '@/store/use-app-store-keys'
import { findKnownWorktreeById } from '@/store/slices/worktrees/listing/detected-worktree-meta'
import type { WorktreeOperationRouteState } from '@/lib/workspace/ownership/worktree-operation-route'
import { translate } from '@/i18n/i18n'
import { readIpcErrorDetail } from '@/runtime/errors/ipc-error'
import { resolveOwner } from '@/lib/workspace/ownership/resolve-owner'
import { activateAndRevealWorktree } from '@/lib/workspace/activation/worktree-activation'
import { confirmWorkspaceSetupDecision } from '@/lib/workspace/creation/setup/workspace-setup-trust'
import { launchAgentInNewTabWithOutcome } from '@/lib/agent-session/launch/new-tab/launch-agent-in-new-tab'
import { selectWorktreeActivityStatus } from '@/components/sidebar/workspace-card/activity/use-worktree-activity-status'
import { slugifyForWorkspaceName } from '../../../../shared/workspace/naming/workspace-name'
import { FLOATING_TERMINAL_WORKTREE_ID } from '../../../../shared/workspace/identity/floating-workspace-id'
import { pickApprovedSetupHashes } from '../../../../shared/worktree/creation/approved-setup-hashes'
import { setupHooksCreateSource } from '../../../../shared/worktree/setup-hooks-create-source'
import type { ExecutionHostId } from '../../../../shared/execution-host/execution-host'
import { createNonSecureContextUuid } from '../../../../shared/identifiers/non-secure-context-uuid'
import {
  chatNeedsOwnWorktree,
  chatWorkspaceChoice,
  chatWorktreeName,
  childTitleFromPrompt,
  childWorktreeName
} from '../../../../shared/fleet/chat-worktrees/chat-workspace-choice'
import { uncommittedFiles } from '../spaces/child-state-store'
import { markMadeChild } from '../spaces/child-cleanup'

export type LaunchArgs = Parameters<typeof launchAgentInNewTabWithOutcome>[0]

type BranchSource = {
  repoId: string
  branch: string
  name: string
  path: string
  hostId: ExecutionHostId | undefined
}

/** Every store field branchSource reads (its worktree lookup and owner check), so a React
 *  selector can wake on these alone. */
export const BRANCH_SOURCE_KEYS = [
  'worktreesByRepo',
  'folderWorkspaces',
  'repos',
  'projectGroups',
  'detectedWorktreesByRepo',
  'floatingWorkspacePath',
  'settings',
  'runtimeEnvironments',
  'restoredRuntimeHostIdByWorkspaceSessionKey',
  'activeWorktreeId',
  'activeWorkspaceExecutionHostId',
  'runtimeEnvironmentCatalogHydrated',
  'removedRuntimeEnvironmentIds'
] as const satisfies readonly AppStoreKey[]
type BranchSourceKey = (typeof BRANCH_SOURCE_KEYS)[number]
// Completeness, not just membership: a field the readers take that the list lacks fails to compile.
type AssertNoMissingKey<T extends never> = T
export type BranchSourceKeysAreComplete = AssertNoMissingKey<
  Exclude<
    keyof WorktreeOperationRouteState | keyof Parameters<typeof findKnownWorktreeById>[0],
    BranchSourceKey
  >
>
export type BranchSourceState = Pick<AppState, BranchSourceKey>

/** The workspace a chat worktree can branch from: a git worktree on a branch that this window owns. */
export function branchSource(state: BranchSourceState, worktreeId: string): BranchSource | null {
  if (worktreeId === FLOATING_TERMINAL_WORKTREE_ID) {
    return null
  }
  const worktree = findKnownWorktreeById(state, worktreeId)
  const branch = worktree?.branch?.trim().replace(/^refs\/heads\//, '')
  const repo = state.repos.find((entry) => entry.id === worktree?.repoId)
  if (!worktree || !branch || worktree.isArchived || worktree.isBare || !repo) {
    return null
  }
  if (repo.kind === 'folder') {
    return null
  }
  const owner = resolveOwner(state, { workspaceId: worktreeId })
  // Why: a workspace another window or server owns would need its launch sent there; keep those here.
  if (owner.kind !== 'resolved' || owner.owner.endpoint.kind === 'environment') {
    return null
  }
  return {
    repoId: worktree.repoId,
    branch,
    name: worktree.displayName || branch,
    path: worktree.path,
    hostId: owner.owner.at
  }
}

/** True when a chat in this workspace could get its own worktree. */
export function canBranchChatWorktree(state: BranchSourceState, worktreeId: string): boolean {
  return branchSource(state, worktreeId) !== null
}

/** True when the setting says a chat started in this workspace gets its own worktree. */
export function wantsOwnChatWorktree(worktreeId: string): boolean {
  const state = useAppStore.getState()
  const choice = chatWorkspaceChoice(state.settings?.chatWorkspace)
  if (choice === 'here') {
    return false
  }
  const status = selectWorktreeActivityStatus(state, worktreeId)
  return chatNeedsOwnWorktree(choice, {
    canBranch: canBranchChatWorktree(state, worktreeId),
    busy: status === 'working' || status === 'permission'
  })
}

/** Makes a child worktree of `worktreeId` on a new branch from its branch. Null (with a toast) on failure.
 *  `title` (the task's first words) names it; without one it is "Chat from <parent>". */
export async function createChatWorktree(
  worktreeId: string,
  options: { title?: string | null } = {}
): Promise<string | null> {
  const store = useAppStore.getState()
  const source = branchSource(store, worktreeId)
  if (!source) {
    return null
  }
  const confirmed = await confirmWorkspaceSetupDecision(
    useAppStore.getState,
    source.repoId,
    'inherit',
    source.hostId,
    () => false,
    undefined,
    setupHooksCreateSource({ baseBranch: source.branch })
  )
  if (confirmed === 'cancelled') {
    return null
  }
  const suffix = createNonSecureContextUuid().slice(0, 4)
  const title = options.title ?? null
  const name = title
    ? childWorktreeName(slugifyForWorkspaceName(title), suffix)
    : chatWorktreeName(slugifyForWorkspaceName(source.name), suffix)
  const displayName =
    title ??
    translate('fleet.chatWorktrees.displayName', 'Chat from {{name}}', {
      name: source.name
    })
  try {
    const created = await store.createWorktree(
      source.repoId,
      name,
      source.branch,
      confirmed.setupDecision,
      undefined,
      'terminal_context_menu',
      displayName,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      { executionHostId: source.hostId, ...pickApprovedSetupHashes(confirmed) }
    )
    const childId = created.worktree.id
    markMadeChild(childId)
    // The sidebar nests it under the workspace it came from; a failed nesting still leaves a usable worktree.
    await useAppStore
      .getState()
      .assignWorktreeParent(childId, {
        parentWorktreeId: worktreeId,
        ...(source.hostId ? { executionHostId: source.hostId } : {})
      })
      .catch(() => undefined)
    return childId
  } catch (error) {
    toast.error(
      readIpcErrorDetail(error) ??
        translate('fleet.chatWorktrees.createFailed', 'Could not make a worktree for the chat.')
    )
    return null
  }
}

/** The line a child's first message ends with, so the agent leaves its work ready to merge. */
function childPromptNote(prompt: string, parentName: string): string {
  const note = translate(
    'fleet.childWorkspaces.promptNote',
    'You are in a child workspace of {{name}}, on its own branch. Commit your work when you finish.',
    { name: parentName }
  )
  return `${prompt.trimEnd()}\n\n${note}`
}

/** Starts the chat in a new child worktree; if that can't be made, starts it here as asked.
 *  `onWorkspace` hears where the chat went before it opens. `asked`: the person asked for a child
 *  (⌃Enter or "+" in the Start box), so a workspace that can't have one says why. `title` names the
 *  child (a task's key and title); without it, the message's first words do. */
export async function launchChatInOwnWorktree(
  launch: LaunchArgs,
  onWorkspace?: (worktreeId: string) => void,
  options: { asked?: boolean; title?: string } = {}
): Promise<void> {
  const source = branchSource(useAppStore.getState(), launch.worktreeId)
  if (!source && options.asked) {
    toast.info(
      translate(
        'fleet.childWorkspaces.startedHere',
        "Started here: this workspace can't have a child branch."
      )
    )
  }
  const childId = source
    ? await createChatWorktree(launch.worktreeId, {
        title: options.title ?? childTitleFromPrompt(launch.prompt)
      })
    : null
  if (!childId) {
    onWorkspace?.(launch.worktreeId)
    launchAgentInNewTabWithOutcome(launch)
    return
  }
  launchInChildWorkspace(
    launch,
    childId,
    (text) => childPromptNote(text, source?.name ?? ''),
    onWorkspace
  )
  void sayEditsStayed(launch.worktreeId, source?.name ?? '')
}

/** The child starts from the parent's last commit; say so when the parent has edits it left out. */
async function sayEditsStayed(parentId: string, parentName: string): Promise<void> {
  const edits = await uncommittedFiles(parentId)
  if (!edits) {
    return
  }
  toast.message(
    edits === 1
      ? translate(
          'fleet.childWorkspaces.editStayed',
          'Started from the last commit. 1 edited file stayed in {{name}}.',
          { name: parentName }
        )
      : translate(
          'fleet.childWorkspaces.editsStayed',
          'Started from the last commit. {{count}} edited files stayed in {{name}}.',
          { count: edits, name: parentName }
        )
  )
}

/** Opens the chat in `childId` instead of the workspace it was asked in. `note` adds the child's
 *  line to a first message that is sent (a draft stays as typed). */
export function launchInChildWorkspace(
  launch: LaunchArgs,
  childId: string,
  note: (prompt: string) => string,
  onWorkspace?: (worktreeId: string) => void
): void {
  // The captured focus and pane group belong to the old workspace.
  launch.focusIntent?.cancel()
  const { focusIntent: _focus, groupId: _group, ...rest } = launch
  onWorkspace?.(childId)
  const prompt =
    rest.prompt?.trim() && rest.promptDelivery !== 'draft' ? note(rest.prompt) : rest.prompt
  launchAgentInNewTabWithOutcome({
    ...rest,
    ...(prompt !== undefined ? { prompt } : {}),
    worktreeId: childId,
    beforeSurfaceOpen: () =>
      activateAndRevealWorktree(childId, {
        sidebarRevealBehavior: 'auto',
        providesInitialSurface: true
      }) !== false
  })
}

/** The one call entry points use: starts here, or in its own worktree when the setting says so. */
export function launchChatPerSetting(
  launch: LaunchArgs,
  onWorkspace?: (worktreeId: string) => void
): void {
  if (wantsOwnChatWorktree(launch.worktreeId)) {
    void launchChatInOwnWorktree(launch, onWorkspace)
    return
  }
  onWorkspace?.(launch.worktreeId)
  launchAgentInNewTabWithOutcome(launch)
}
