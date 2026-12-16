// Forca fork: Start on a phase: a new chat in the workspace, linked to the task, told the task, the
// plan and the notes from the phase before (fleet/plans/work-in-forca.md, phase B).
import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { translate } from '@/i18n/i18n'
import { launchChatPerSetting } from '../../chat-worktrees/chat-worktree-launch'
import { captureAgentTabLaunchContext } from '@/lib/agent-session/launch/pane/agent-tab-launch-context'
import { resolveTerminalAgentTabShortcut } from '@/components/terminal/keyboard-shortcuts/terminal-agent-tab-shortcut'
import type { AppState } from '@/store/types'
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

// A host can take a few seconds to give the new chat its session id.
const NEW_CHAT_WAIT_MS = 20_000

/** The handoff note on each finished task this one waits on. */
async function handoffsFor(client: FleetTrackersClient, task: FleetTask): Promise<PhaseHandoff[]> {
  const before = (task.planning?.waitsOn ?? []).filter((wait) => wait.done)
  const notes = await Promise.all(
    before.map(async (wait): Promise<PhaseHandoff | null> => {
      const note = handoffNote(await client.comments(wait.ref).catch(() => []))
      return note ? { key: wait.key, title: wait.title, note } : null
    })
  )
  return notes.filter((note): note is PhaseHandoff => note !== null)
}

const chatIdsIn = (state: AppState, worktreeId: string): Set<string> =>
  new Set(
    (state.unifiedTabsByWorktree[worktreeId] ?? []).flatMap((tab) =>
      tab.contentType === 'agent-session' && tab.entityId ? [tab.entityId] : []
    )
  )

/** Calls `done` with the session id of the first chat that was not in the workspace before. */
function whenNewChat(worktreeId: string, done: (chatId: string) => void): void {
  const before = chatIdsIn(useAppStore.getState(), worktreeId)
  const find = (state: AppState) =>
    [...chatIdsIn(state, worktreeId)].find((id) => !before.has(id)) ?? null
  const stop = useAppStore.subscribe((state) => {
    const found = find(state)
    if (found) {
      finish()
      done(found)
    }
  })
  const timer = setTimeout(() => finish(), NEW_CHAT_WAIT_MS)
  const finish = (): void => {
    stop()
    clearTimeout(timer)
  }
}

/** Moves the task to In progress and links the chat, so the sidebar shows it at once. */
async function markStarted(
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

/** Opens the phase's chat in a workspace of the task's project. Errors show as a toast. */
export async function startPhaseChat(args: {
  target: RuntimeClientTarget
  worktreeId: string
  ref: FleetTaskRef
  source: 'sidebar' | 'task_page'
}): Promise<void> {
  const client = fleetTrackersClient(args.target)
  try {
    const task = await client.get(args.ref)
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
      return
    }
    const goal = goals.find((entry) => entry.id === goalId) ?? null
    const context = captureAgentTabLaunchContext(args.worktreeId)
    // The chat may start in its own worktree (Settings > Agents > Where new chats work).
    const watch = (worktreeId: string): void =>
      whenNewChat(worktreeId, (chatId) => {
        markStarted(client, task, chatId).catch((caught: unknown) => {
          toast.error(errorText(caught))
        })
      })
    launchChatPerSetting(
      {
        requestId: createNonSecureContextUuid(),
        focusIntent: context.focusIntent,
        agent,
        worktreeId: args.worktreeId,
        groupId: context.groupId,
        launchSource: args.source,
        prompt: phaseStartPrompt({ task, goal, handoffs }),
        promptDelivery: 'submit-after-ready'
      },
      watch
    )
  } catch (caught) {
    toast.error(
      translate('fleet.sidebarWork.startFailed', 'Could not start the phase: {{error}}', {
        error: errorText(caught)
      })
    )
  }
}
