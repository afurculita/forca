import { create } from 'zustand'

const STORAGE_KEY = 'forca.look.v1'

/** "classic": upstream's grey look. "huecode": warm colours, the four-colour ring and glass touches. */
export type ForcaLook = 'classic' | 'huecode'

/** Reads the stored look; anything missing or broken means classic. */
export function parseForcaLook(raw: string | null | undefined): ForcaLook {
  if (!raw) {
    return 'classic'
  }
  try {
    const value: unknown = JSON.parse(raw)
    return typeof value === 'object' &&
      value !== null &&
      'look' in value &&
      value.look === 'huecode'
      ? 'huecode'
      : 'classic'
  } catch {
    return 'classic'
  }
}

function readStoredLook(): ForcaLook {
  try {
    return parseForcaLook(localStorage.getItem(STORAGE_KEY))
  } catch {
    return 'classic'
  }
}

type ForcaLookState = {
  look: ForcaLook
  setLook: (look: ForcaLook) => void
}

/** Forca fork: which look the app wears, kept in localStorage and shared by every window. */
export const useForcaLook = create<ForcaLookState>((set) => ({
  look: readStoredLook(),
  setLook: (look) => {
    set({ look })
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ look }))
    } catch {
      // Why: storage can be full or blocked; the look still applies to this window.
    }
  }
}))

/** Follows changes another window saves. Returns the cleanup. */
export function followOtherWindowsLook(): () => void {
  const onStorage = (event: StorageEvent): void => {
    if (event.key === STORAGE_KEY) {
      useForcaLook.setState({ look: parseForcaLook(event.newValue) })
    }
  }
  window.addEventListener('storage', onStorage)
  return () => window.removeEventListener('storage', onStorage)
}

/** Puts the look on <html>, where forca-look.css picks it up. */
export function applyForcaLook(look: ForcaLook, root: Pick<HTMLElement, 'dataset'>): void {
  if (look === 'huecode') {
    root.dataset.forcaLook = 'huecode'
  } else {
    delete root.dataset.forcaLook
  }
}
