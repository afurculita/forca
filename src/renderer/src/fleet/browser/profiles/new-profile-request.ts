import { create } from 'zustand'
import type { ExecutionHostId } from '../../../../../shared/execution-host/execution-host'

/** A profile to make, or one Forca made by itself that still needs its "start with" answer. */
export type NewProfileTarget =
  /** hostId null: the host Settings shows, as upstream's own dialog does. */
  | { kind: 'new'; hostId: ExecutionHostId | null; worktreeId: string | null }
  | { kind: 'existing'; profileId: string; name: string }

type NewProfileRequests = {
  target: NewProfileTarget | null
  /** After "Import from another browser", the import window for this profile. */
  importProfileId: string | null
  open: (target: NewProfileTarget) => void
  close: () => void
  setImportProfileId: (profileId: string | null) => void
}

export const useNewProfileRequests = create<NewProfileRequests>((set) => ({
  target: null,
  importProfileId: null,
  open: (target) => set({ target }),
  close: () => set({ target: null }),
  setImportProfileId: (importProfileId) => set({ importProfileId })
}))
