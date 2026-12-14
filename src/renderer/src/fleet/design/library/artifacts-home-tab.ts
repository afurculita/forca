// Which tab the Artifacts page shows. Forca's designs fill All and Designs; Shared is upstream's own list.
import { useState } from 'react'

export type FleetArtifactsTab = 'all' | 'designs' | 'shared'

export type FleetArtifactsTabState = {
  tab: FleetArtifactsTab
  setTab: (tab: FleetArtifactsTab) => void
}

/** Why module-level: reopening the page lands on the tab the user left, for this app session. */
let lastTab: FleetArtifactsTab = 'all'

export function useFleetArtifactsTab(): FleetArtifactsTabState {
  const [tab, setTabState] = useState<FleetArtifactsTab>(lastTab)
  return {
    tab,
    setTab: (next) => {
      lastTab = next
      setTabState(next)
    }
  }
}
