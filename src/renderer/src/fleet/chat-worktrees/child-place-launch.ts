// Forca fork (fleet/plans/child-workspaces.md, step 1b): a child that lives in another repo (a new
// branch from that repo's usual base) or in a folder (the folder as it is). The parent link is
// only a record, so any workspace can be the parent of any other.
import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { translate } from '@/i18n/i18n'
import { readIpcErrorDetail } from '@/runtime/errors/ipc-error'
import { launchAgentInNewTabWithOutcome } from '@/lib/agent-session/launch/new-tab/launch-agent-in-new-tab'
import { confirmWorkspaceSetupDecision } from '@/lib/workspace/creation/setup/workspace-setup-trust'
import { findKnownWorktreeById } from '@/store/slices/worktrees/listing/detected-worktree-meta'
import { slugifyForWorkspaceName } from '../../../../shared/workspace/naming/workspace-name'
import { pickApprovedSetupHashes } from '../../../../shared/worktree/creation/approved-setup-hashes'
import { setupHooksCreateSource } from '../../../../shared/worktree/setup-hooks-create-source'
import { createNonSecureContextUuid } from '../../../../shared/identifiers/non-secure-context-uuid'
import {
  childTitleFromPrompt,
  childWorktreeName
} from '../../../../shared/fleet/chat-worktrees/chat-workspace-choice'
import type { ChildPlace } from '../start-box/start-box-child'
import { launchInChildWorkspace, type LaunchArgs } from './chat-worktree-launch'
import { markMadeChild } from '../spaces/child-cleanup'

/** The line a child elsewhere gets: where it was started from, so the agent can read that code. */
function startedFromNote(prompt: string, parentName: string, parentPath: string): string {
  const note = translate(
    'fleet.childWorkspaces.startedFromNote',
    'You were started from {{name}} ({{path}}). Read it if you need its code.',
    { name: parentName, path: parentPath }
  )
  return `${prompt.trimEnd()}\n\n${note}`
}

/** A new worktree in `repoId` from its usual base, named after the task. Null (with a toast) on failure. */
async function createRepoChild(repoId: string, title: string | null): Promise<string | null> {
  const confirmed = await confirmWorkspaceSetupDecision(
    useAppStore.getState,
    repoId,
    'inherit',
    undefined,
    () => false,
    undefined,
    setupHooksCreateSource({})
  )
  if (confirmed === 'cancelled') {
    return null
  }
  const suffix = createNonSecureContextUuid().slice(0, 4)
  const name = childWorktreeName(slugifyForWorkspaceName(title ?? ''), suffix)
  try {
    const created = await useAppStore
      .getState()
      .createWorktree(
        repoId,
        name,
        undefined,
        confirmed.setupDecision,
        undefined,
        'terminal_context_menu',
        title ?? undefined,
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
        pickApprovedSetupHashes(confirmed)
      )
    markMadeChild(created.worktree.id)
    return created.worktree.id
  } catch (error) {
    toast.error(
      readIpcErrorDetail(error) ??
        translate('fleet.childWorkspaces.createFailed', 'Could not make the child workspace.')
    )
    return null
  }
}

/** Starts the chat in a child that lives in another repo or a folder, under the workspace it was
 *  asked in. If the child can't be made, the chat starts here, so the typed task is not lost.
 *  `title` names a new repo child; `onWorkspace` hears where the chat went before it opens. */
export async function launchChatInChildPlace(
  launch: LaunchArgs,
  place: Exclude<ChildPlace, { kind: 'branch' }>,
  options: { title?: string; onWorkspace?: (worktreeId: string) => void } = {}
): Promise<void> {
  const parentId = launch.worktreeId
  const childId =
    place.kind === 'repo'
      ? await createRepoChild(place.repoId, options.title ?? childTitleFromPrompt(launch.prompt))
      : place.worktreeId
  if (!childId || childId === parentId) {
    options.onWorkspace?.(parentId)
    launchAgentInNewTabWithOutcome(launch)
    return
  }
  // A failed link still leaves a usable workspace; the chat goes there anyway.
  await useAppStore
    .getState()
    .assignWorktreeParent(childId, { parentWorktreeId: parentId })
    .catch(() => undefined)
  const parent = findKnownWorktreeById(useAppStore.getState(), parentId)
  launchInChildWorkspace(
    launch,
    childId,
    (text) => startedFromNote(text, parent?.displayName ?? '', parent?.path ?? ''),
    options.onWorkspace
  )
}
