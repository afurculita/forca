// Forca fork: Start on a phase: a new chat in a child workspace, linked to the task, told the task,
// the plan and the notes from the phase before (fleet/plans/work-in-forca.md, phase B). The child is
// a new branch of the workspace you are in when the task's project is its repo, else a new branch
// of the task's repo, still under the workspace you are in. A task whose child is still around
// opens it instead (fleet/plans/child-workspaces.md, step 5).
import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { translate } from '@/i18n/i18n'
import { findKnownWorktreeById } from '@/store/slices/worktrees/listing/detected-worktree-meta'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import { activateAndRevealWorktree } from '@/lib/workspace/activation/worktree-activation'
import { launchAgentInNewTabWithOutcome } from '@/lib/agent-session/launch/new-tab/launch-agent-in-new-tab'
import {
  canBranchChatWorktree,
  launchChatInOwnWorktree,
  type LaunchArgs
} from '../../chat-worktrees/chat-worktree-launch'
import { launchChatInChildPlace } from '../../chat-worktrees/child-place-launch'
import { whenNewChat } from '../../chat-worktrees/when-new-chat'
import { liveTaskChild, taskLinkItem } from '../work/task-child-model'
import { linkWorkspaceToTasks } from '../work/task-child'
import { captureAgentTabLaunchContext } from '@/lib/agent-session/launch/pane/agent-tab-launch-context'
import { resolveTerminalAgentTabShortcut } from '@/components/terminal/keyboard-shortcuts/terminal-agent-tab-shortcut'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { TuiAgent } from '../../../../../shared/agent-launch/catalog/tui-agent'
import { createNonSecureContextUuid } from '../../../../../shared/identifiers/non-secure-context-uuid'
import { autoStatusMove } from '../../../../../shared/fleet/trackers/fleet-auto-status'
import {
  handoffNote,
  phaseStartPrompt,
  type PhaseHandoff
} from '../../../../../shared/fleet/trackers/phase-start'
import type { FleetTask, FleetTaskRef } from '../../../../../shared/fleet/trackers/tracker-types'
import { errorText, fleetTrackersClient, type FleetTrackersClient } from '../fleet-trackers-client'
import { notifyFleetTasksChanged } from '../work/fleet-task-change-events'

/** The handoff note on each finished task this one waits on. */
export async function handoffsFor(
  client: FleetTrackersClient,
  task: FleetTask
): Promise<PhaseHandoff[]> {
  const before = (task.planning?.waitsOn ?? []).filter((wait) => wait.done)
  const notes = await Promise.all(
    before.map(async (wait): Promise<PhaseHandoff | null> => {
      const note = handoffNote(await client.comments(wait.ref).catch(() => []))
      return note ? { key: wait.key, title: wait.title, note } : null
    })
  )
  return notes.filter((note): note is PhaseHandoff => note !== null)
}

/** Moves the task to In progress and links the chat, so the sidebar shows it at once. */
export async function markStarted(
  client: FleetTrackersClient,
  task: FleetTask,
  chatId: string
): Promise<void> {
  const fields = await client.fields(task.ref.adapter, task.ref.sourceId).catch(() => null)
  const status = fields ? autoStatusMove('started', task.status, fields.statuses) : null
  await client.update(task.ref, { chatId, ...(status ? { statusId: status.id } : {}) })
  notifyFleetTasksChanged()
}

function resolveAgent(worktreeId: string): Promise<TuiAgent | null> {
  const resolved = resolveTerminalAgentTabShortcut({
    activeWorktreeId: worktreeId,
    keybindings: useAppStore.getState().keybindings,
    matchShortcut: (actionId) => actionId === 'tab.newAgent'
  })
  return resolved.agent
    ? Promise.resolve(resolved.agent)
    : (resolved.pendingAgent ?? Promise.resolve(null))
}

/** The task's child that is still around, if any. */
function liveChildOf(task: FleetTask): string | null {
  const state = useAppStore.getState()
  const child = liveTaskChild(
    Object.values(selectWorktreesByRepo(state)).flat(),
    (id) => Boolean(state.worktreeLineageById[id]?.parentWorktreeId),
    task
  )
  return child?.id ?? null
}

/**
 * Starts the chat in a child of the workspace you are in (`launch.worktreeId`). `projectWorktreeId`
 * is a workspace of the task's project: when that is another repo, the child is made there. A
 * workspace that can't have a child (a folder) starts the chat in the project's workspace.
 */
function startInChild(
  launch: LaunchArgs,
  projectWorktreeId: string,
  title: string,
  onWorkspace: (worktreeId: string) => void
): void {
  const state = useAppStore.getState()
  const parent = findKnownWorktreeById(state, launch.worktreeId)
  const project = findKnownWorktreeById(state, projectWorktreeId)
  const projectRepo = state.repos.find((repo) => repo.id === project?.repoId)
  if (parent && project && parent.repoId === project.repoId) {
    if (canBranchChatWorktree(state, parent.id)) {
      void launchChatInOwnWorktree(launch, onWorkspace, { title })
      return
    }
  } else if (parent && projectRepo && projectRepo.kind !== 'folder') {
    void launchChatInChildPlace(
      launch,
      { kind: 'repo', repoId: projectRepo.id, name: projectRepo.displayName },
      { title, onWorkspace }
    )
    return
  }
  // No child here: the chat starts in the task's project as before.
  const { focusIntent, groupId: _group, ...rest } = launch
  if (projectWorktreeId !== launch.worktreeId) {
    focusIntent?.cancel()
  }
  onWorkspace(projectWorktreeId)
  launchAgentInNewTabWithOutcome({
    ...rest,
    ...(projectWorktreeId === launch.worktreeId ? { focusIntent, groupId: launch.groupId } : {}),
    worktreeId: projectWorktreeId
  })
}

/** Opens the phase's chat in a workspace of the task's project. Errors show as a toast. */
export async function startPhaseChat(args: {
  target: RuntimeClientTarget
  worktreeId: string
  ref: FleetTaskRef
  source: 'sidebar' | 'task_page'
  /** Added after the task's brief, like a late answer to a question the task asked. */
  opening?: string
}): Promise<boolean> {
  const client = fleetTrackersClient(args.target)
  try {
    const task = await client.get(args.ref)
    const live = liveChildOf(task)
    if (live) {
      activateAndRevealWorktree(live)
      return true
    }
    const goalId = task.planning?.goalId
    const [goals, handoffs, agent] = await Promise.all([
      goalId ? client.goals() : Promise.resolve([]),
      handoffsFor(client, task),
      resolveAgent(args.worktreeId)
    ])
    if (!agent) {
      toast.message(
        translate(
          'auto.components.Terminal.5b2c1a9e44',
          'No agent CLI detected — install one or pick a default agent in Settings.'
        )
      )
      return false
    }
    const goal = goals.find((entry) => entry.id === goalId) ?? null
    const parentId = useAppStore.getState().activeWorktreeId ?? args.worktreeId
    const context = captureAgentTabLaunchContext(parentId)
    const onWorkspace = (worktreeId: string): void => {
      if (worktreeId !== parentId && worktreeId !== args.worktreeId) {
        linkWorkspaceToTasks(worktreeId, [taskLinkItem(task)]).catch(() => undefined)
      }
      whenNewChat(worktreeId, (chatId) => {
        markStarted(client, task, chatId).catch((caught: unknown) => {
          toast.error(errorText(caught))
        })
      })
    }
    startInChild(
      {
        requestId: createNonSecureContextUuid(),
        focusIntent: context.focusIntent,
        agent,
        worktreeId: parentId,
        groupId: context.groupId,
        launchSource: args.source,
        prompt: [phaseStartPrompt({ task, goal, handoffs }), args.opening]
          .filter(Boolean)
          .join('\n\n'),
        promptDelivery: 'submit-after-ready'
      },
      args.worktreeId,
      `${task.key} ${task.title}`,
      onWorkspace
    )
    return true
  } catch (caught) {
    toast.error(
      translate('fleet.sidebarWork.startFailed', 'Could not start the phase: {{error}}', {
        error: errorText(caught)
      })
    )
    return false
  }
}
