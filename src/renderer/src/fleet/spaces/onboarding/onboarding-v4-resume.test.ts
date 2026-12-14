import { describe, expect, it } from 'vitest'
import { remapOpenOnboardingLastCompletedStep } from '@/components/onboarding/onboarding-flow-state'
import {
  STEPS,
  stepIndexAfterCompletedStep
} from '@/components/onboarding/use-onboarding-flow-types'

function resumesOn(lastCompletedStep: number): string {
  const remapped = remapOpenOnboardingLastCompletedStep({
    flowVersion: 4,
    lastCompletedStep,
    outcome: null
  })
  return STEPS[stepIndexAfterCompletedStep(remapped)].id
}

describe('an onboarding saved at version 4', () => {
  it('resumes on the step after the last one finished, with Workspaces right after Look', () => {
    expect(resumesOn(-1)).toBe('agent_surface')
    expect(resumesOn(1)).toBe('theme')
    // Step 2 was Look; the new Workspaces step comes next.
    expect(resumesOn(2)).toBe('workspaces')
    expect(resumesOn(3)).toBe('windows_terminal')
    expect(resumesOn(4)).toBe('notifications')
  })
})
