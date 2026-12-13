import { create } from 'zustand'
import { createNonSecureContextUuid } from '../../../../../shared/identifiers/non-secure-context-uuid'
import { readLocalJson, writeLocalJson } from './local-json'
import { parsePins, type FleetPin } from './pins-model'

const STORAGE_KEY = 'forca.browserNewTab.pins.v1'

type PinsState = {
  /** Every pin of every project, in the order the user arranged them. */
  pins: FleetPin[]
  setPins: (update: (pins: readonly FleetPin[]) => FleetPin[]) => void
}

export const useFleetPins = create<PinsState>((set) => ({
  pins: parsePins(readLocalJson(STORAGE_KEY)),
  setPins: (update) =>
    set((state) => {
      const pins = update(state.pins)
      writeLocalJson(STORAGE_KEY, pins)
      return { pins }
    })
}))

export function newPinId(): string {
  return createNonSecureContextUuid()
}
