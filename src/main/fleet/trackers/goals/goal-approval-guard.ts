// Forca fork: only the person approves a plan (fleet/plans/task-keys-features.md, phase 3).
// The `orca` CLI is how agents reach the runtime, so a save from it may not turn a draft into an
// approved plan, directly or by making it a feature (features are always approved).
import type { FleetGoal, FleetGoalInput } from '../../../../shared/fleet/trackers/goal-types'

export const ONLY_PERSON_APPROVES = 'Only the person approves a plan. Ask them in the sidebar.'

/** Why an agent's save would approve a draft plan, or null when the save is fine. */
export function agentApprovalProblem(
  existing: FleetGoal | undefined,
  input: FleetGoalInput
): string | null {
  if (!existing || existing.approval === 'approved') {
    return null
  }
  if (input.approval === 'approved') {
    return ONLY_PERSON_APPROVES
  }
  if (input.kind === 'feature') {
    return 'A draft plan cannot become a feature until the person approves it in the sidebar.'
  }
  return null
}
