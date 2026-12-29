// Forca fork: Assign to bot: the task's brief goes to the bot's Home chat, which is linked to the
// task first, and the task moves to In progress (fleet/plans/tasks-redesign.md, "In bots").
import { botTarget, type BotRef } from '@/lib/bot-hosts'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { openBotChat } from '@/lib/bot-home-open'
import { phaseStartPrompt } from '../../../../../shared/fleet/trackers/phase-start'
import type { FleetTaskRef } from '../../../../../shared/fleet/trackers/tracker-types'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import { fleetTrackersClient } from '../fleet-trackers-client'
import { handoffsFor, markStarted } from '../sidebar/start-phase-chat'

const LOCAL: RuntimeClientTarget = { kind: 'local' }

/** Links the bot's Home to the task, then sends it the brief; returns the Home's session id. */
export async function assignTaskToBot(
  bot: BotRef,
  ref: FleetTaskRef,
  target: RuntimeClientTarget = LOCAL
): Promise<string> {
  const client = fleetTrackersClient(target)
  const task = await client.get(ref)
  const goalId = task.planning?.goalId
  const [goals, handoffs, sessionId] = await Promise.all([
    goalId ? client.goals().catch(() => []) : Promise.resolve([]),
    handoffsFor(client, task),
    openBotChat(bot)
  ])
  const goal = goals.find((entry) => entry.id === goalId) ?? null
  // Linked before the brief lands, so the bot's `orca fleet-tasks show` finds the task at once.
  await markStarted(client, task, sessionId)
  const sent = await callRuntimeRpc<{ sessionId: string }>(
    botTarget(bot),
    'fleetTrackers.sendToBot',
    {
      botId: bot.id,
      prompt: phaseStartPrompt({ task, goal, handoffs })
    }
  )
  // A Home replaced in between took the brief: it is the chat that works on the task.
  if (sent.sessionId !== sessionId) {
    await client.update(ref, { chatId: sent.sessionId })
  }
  return sent.sessionId
}
