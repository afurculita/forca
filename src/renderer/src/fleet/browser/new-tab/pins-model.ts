/** A pinned site. `scope` is a project scope key; null shows the pin in every project. */
export type FleetPin = {
  id: string
  name: string
  url: string
  scope: string | null
}

export function visiblePins(pins: readonly FleetPin[], scope: string | null): FleetPin[] {
  return pins.filter((pin) => pin.scope === null || pin.scope === scope)
}

/** Adds `https://` to a bare address; null when there is nothing to open. */
export function normalizePinUrl(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) {
    return null
  }
  const withScheme = /^[a-z][a-z\d+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`
  try {
    return new URL(withScheme).href
  } catch {
    return null
  }
}

/** The name a pin gets when none is typed: the host without `www.`. */
export function defaultPinName(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, '') || url
  } catch {
    return url
  }
}

export function isPinned(pins: readonly FleetPin[], scope: string | null, url: string): boolean {
  const key = comparableUrl(url)
  return visiblePins(pins, scope).some((pin) => comparableUrl(pin.url) === key)
}

function comparableUrl(url: string): string {
  return url.trim().replace(/\/+$/, '').toLowerCase()
}

export function removePin(
  pins: readonly FleetPin[],
  id: string
): { pins: FleetPin[]; removed: FleetPin | null; index: number } {
  const index = pins.findIndex((pin) => pin.id === id)
  if (index === -1) {
    return { pins: [...pins], removed: null, index }
  }
  return { pins: pins.filter((pin) => pin.id !== id), removed: pins[index] ?? null, index }
}

/** Puts a removed pin back where it was (an Undo). */
export function restorePin(pins: readonly FleetPin[], pin: FleetPin, index: number): FleetPin[] {
  if (pins.some((existing) => existing.id === pin.id)) {
    return [...pins]
  }
  const next = [...pins]
  next.splice(Math.max(0, Math.min(index, next.length)), 0, pin)
  return next
}

export function updatePin(
  pins: readonly FleetPin[],
  id: string,
  patch: Partial<Omit<FleetPin, 'id'>>
): FleetPin[] {
  return pins.map((pin) => (pin.id === id ? { ...pin, ...patch } : pin))
}

/**
 * Moves `id` next to `targetId` in the saved order. The page shows a filtered list, so moving in
 * the full list keeps pins of other projects where they were.
 */
export function movePin(
  pins: readonly FleetPin[],
  id: string,
  targetId: string,
  place: 'before' | 'after'
): FleetPin[] {
  const moving = pins.find((pin) => pin.id === id)
  if (!moving || id === targetId || !pins.some((pin) => pin.id === targetId)) {
    return [...pins]
  }
  const rest = pins.filter((pin) => pin.id !== id)
  const targetIndex = rest.findIndex((pin) => pin.id === targetId)
  rest.splice(place === 'before' ? targetIndex : targetIndex + 1, 0, moving)
  return rest
}

/** Moves a pin one place left or right among the pins this scope shows (the keyboard path). */
export function shiftPin(
  pins: readonly FleetPin[],
  scope: string | null,
  id: string,
  delta: -1 | 1
): FleetPin[] {
  const shown = visiblePins(pins, scope)
  const index = shown.findIndex((pin) => pin.id === id)
  const neighbor = shown[index + delta]
  if (index === -1 || !neighbor) {
    return [...pins]
  }
  return movePin(pins, id, neighbor.id, delta < 0 ? 'before' : 'after')
}

/** Keeps only well-formed pins from saved data. */
export function parsePins(value: unknown): FleetPin[] {
  if (!Array.isArray(value)) {
    return []
  }
  return value.flatMap((raw): FleetPin[] => {
    if (
      !raw ||
      typeof raw !== 'object' ||
      !('id' in raw && typeof raw.id === 'string') ||
      !('name' in raw && typeof raw.name === 'string') ||
      !('url' in raw && typeof raw.url === 'string')
    ) {
      return []
    }
    const scope = 'scope' in raw && typeof raw.scope === 'string' ? raw.scope : null
    return [{ id: raw.id, name: raw.name, url: raw.url, scope }]
  })
}
