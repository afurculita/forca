import React from 'react'
import { useSpaces } from './spaces-store'
import { SpaceSidebar } from './SpaceSidebar'
import { FleetWorkSection } from '../trackers/sidebar/FleetWorkSection'

/**
 * Seam for upstream's WorktreeList: in spaces mode the sidebar shows one project at a time
 * (SpaceSidebar); otherwise upstream's long list, with the Work section above it
 * (fleet/plans/work-in-forca.md, phase A).
 */
export function withFleetSpaces<P extends object>(List: React.ComponentType<P>): React.FC<P> {
  function FleetSpacesOrList(props: P): React.JSX.Element {
    const on = useSpaces((state) => state.on)
    return on ? (
      <SpaceSidebar />
    ) : (
      <>
        <FleetWorkSection />
        <List {...props} />
      </>
    )
  }
  return FleetSpacesOrList
}
