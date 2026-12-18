// Forca fork (fleet/plans/dev-pill.md, step 3): the four tools the pill shows on hover. One list
// for the person, kept in localStorage like the other fleet settings, shared by every window.
import { create } from 'zustand'
import { createSharedLocalJson } from '../../shared-local-json/shared-local-json'
import { parsePins, togglePin, type DevToolId, type PinChange } from './dev-tools-model'

type Saved = { pins: DevToolId[] }

const shared = createSharedLocalJson<Saved>({
  key: 'forca.devPill.pins.v1',
  parse: (raw) => ({ pins: parsePins(raw) }),
  // The list is one value: two windows pinning at once keep the last list.
  split: () => false
})

export const useDevToolPins = create<Saved>(() => shared.load())

export function toggleDevToolPin(id: DevToolId): PinChange['outcome'] {
  const change = togglePin(useDevToolPins.getState().pins, id)
  if (change.outcome !== 'full') {
    useDevToolPins.setState({ pins: change.pins })
    shared.save()
  }
  return change.outcome
}

shared.connect(
  () => ({ pins: useDevToolPins.getState().pins }),
  (value) => useDevToolPins.setState(value)
)
