import { describe, expect, it } from 'vitest'
import { normalizeLoadedOnboardingState } from '../../persistence/applying-settings/onboarding-normalization'
import { getDefaultOnboardingState } from '../../../shared/onboarding/onboarding-defaults'

describe('loading an onboarding saved at version 4', () => {
  it('keeps its step numbers and moves it to version 5', () => {
    const loaded = normalizeLoadedOnboardingState(
      { flowVersion: 4, lastCompletedStep: 2, outcome: null, closedAt: null },
      getDefaultOnboardingState()
    )
    expect(loaded).toMatchObject({ flowVersion: 5, lastCompletedStep: 2, closedAt: null })
    // Older versions renumber step 3; version 4's step 3 (integrations) must stay 3.
    const later = normalizeLoadedOnboardingState(
      { flowVersion: 4, lastCompletedStep: 3, outcome: null, closedAt: null },
      getDefaultOnboardingState()
    )
    expect(later.lastCompletedStep).toBe(3)
  })

  it('keeps a finished onboarding finished', () => {
    const loaded = normalizeLoadedOnboardingState(
      { flowVersion: 4, lastCompletedStep: 5, outcome: 'completed', closedAt: 1 },
      getDefaultOnboardingState()
    )
    expect(loaded).toMatchObject({ flowVersion: 5, lastCompletedStep: 5, outcome: 'completed' })
  })
})
