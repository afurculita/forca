// Forca fork (FOR-432): upstream's titlebar back and forward ask here first. Type imports only, so
// the store does not load the place history (and the store) while it is being built.
import type { AppState } from '@/store/types'

type PlaceStepper = {
  step: (direction: 1 | -1) => boolean
  canStep: (state: AppState, direction: 1 | -1) => boolean
}

let stepper: PlaceStepper | null = null

/** Set at startup by registerFleetSpaces; returns the unset. */
export function setPlaceHistoryStepper(next: PlaceStepper): () => void {
  stepper = next
  return () => {
    if (stepper === next) {
      stepper = null
    }
  }
}

/** True when back (-1) or forward (1) went to a place; false leaves upstream's history to act. */
export function stepPlaceHistoryFirst(direction: 1 | -1): boolean {
  return stepper?.step(direction) ?? false
}

export function canStepPlaceHistory(state: AppState, direction: 1 | -1): boolean {
  return stepper?.canStep(state, direction) ?? false
}
