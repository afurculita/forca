import type { OnboardingChecklistState, OnboardingState } from './onboarding-state-types'

// Share the final wizard step across backfill, clamps and UI.
export const ONBOARDING_FINAL_STEP = 5
// Forca fork: 5 adds the Workspaces step after Look.
export const ONBOARDING_FLOW_VERSION = 5

export function getDefaultOnboardingState(): OnboardingState {
  return {
    flowVersion: ONBOARDING_FLOW_VERSION,
    closedAt: null,
    outcome: null,
    lastCompletedStep: -1,
    checklist: {
      addedRepo: false,
      choseAgent: false,
      ranFirstAgent: false,
      ranSecondAgentOnSameTask: false,
      triedCmdJ: false,
      shapedSidebar: false,
      reviewedDiff: false,
      openedPr: false,
      addedFolder: false,
      openedFile: false,
      ranAgentOnFile: false,
      dismissed: false
    } satisfies OnboardingChecklistState
  }
}
