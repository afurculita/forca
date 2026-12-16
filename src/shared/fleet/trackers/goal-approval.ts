// Forca fork: what the planning chat hears when the user sends a draft plan back
// (fleet/plans/work-in-forca.md, phase D).
import type { FleetGoal } from './goal-types'
import { planPathIn } from './phase-start'

export function sendBackMessage(
  goal: Pick<FleetGoal, 'id' | 'name' | 'description'>,
  note: string
): string {
  const plan = planPathIn(goal.description)
  return [
    `The plan for the goal "${goal.name}" was sent back. Change it:`,
    note.trim(),
    '',
    `Update ${plan ?? 'the plan'} and the goal's tasks. Then run \`orca fleet-tasks goals update ${goal.id} --draft\` to ask for approval again.`
  ].join('\n')
}
