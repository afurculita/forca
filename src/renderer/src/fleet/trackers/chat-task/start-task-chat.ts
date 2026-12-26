// Forca fork: the command box's `#` "Start ‹agent› on KEY" row: a chat in the room, told the
// task's brief (as a phase's Start tells it), linked to the task and moved to In progress
// (fleet/plans/tasks-redesign.md, In a chat). Its agent then starts with `ORCA_TASK` set.
import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { getExecutionHostIdForWorktree } from '@/lib/workspace/ownership/worktree-runtime-owner'
import { runtimeRpcTargetForAuthorityKey } from '@/runtime/rpc/targets/runtime-client-target'
import type { TabAgentLaunchOption } from '@/components/tab-bar/create-entry/tab-agent-launch-options'
import { phaseStartPrompt } from '../../../../../shared/fleet/trackers/phase-start'
import type { FleetTaskSummary } from '../../../../../shared/fleet/trackers/tracker-types'
import { errorText, fleetTrackersClient } from '../fleet-trackers-client'
import { handoffsFor, markStarted } from '../sidebar/start-phase-chat'
import { whenNewChat } from '../../chat-worktrees/when-new-chat'

type Launch = (option: TabAgentLaunchOption) => boolean | void | Promise<boolean>

async function briefFor(worktreeId: string, task: FleetTaskSummary) {
  // A direct-SSH workspace has no runtime of its own; its tasks are this computer's.
  const target = runtimeRpcTargetForAuthorityKey(
    getExecutionHostIdForWorktree(useAppStore.getState(), worktreeId)
  )
  const client = fleetTrackersClient(target ?? { kind: 'local' })
  const full = await client.get(task.ref)
  const goalId = full.planning?.goalId
  const [goals, handoffs] = await Promise.all([
    goalId ? client.goals().catch(() => []) : Promise.resolve([]),
    handoffsFor(client, full)
  ])
  const goal = goals.find((entry) => entry.id === goalId) ?? null
  return { client, full, prompt: phaseStartPrompt({ task: full, goal, handoffs }) }
}

/** False when the box cannot launch an agent here. */
export function startTaskChat(
  row: { option: TabAgentLaunchOption; task: FleetTaskSummary },
  entry: { worktreeId: string; onLaunchAgentOption?: Launch; onDidOpenEntry?: () => void }
): boolean {
  const { onLaunchAgentOption: launch } = entry
  const setup = row.option.setup
  if (!launch || !setup) {
    return false
  }
  void briefFor(entry.worktreeId, row.task)
    .then(async ({ client, full, prompt }) => {
      whenNewChat(entry.worktreeId, (chatId) => {
        markStarted(client, full, chatId).catch((caught: unknown) => toast.error(errorText(caught)))
      })
      if ((await launch({ ...row.option, setup: { ...setup, prompt } })) !== false) {
        entry.onDidOpenEntry?.()
      }
    })
    .catch((caught: unknown) => toast.error(errorText(caught)))
  return true
}
