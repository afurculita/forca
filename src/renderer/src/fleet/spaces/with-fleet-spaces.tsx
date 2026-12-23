import React from 'react'
import { useSpaces } from './spaces-store'
import { useForcaSpacesListShown } from './spaces-rail'
import { SpaceSidebar } from './SpaceSidebar'
import { FleetWorkSection } from '../trackers/sidebar/FleetWorkSection'
import { ChatRenameDialog } from '../sidebar-menus/ChatRenameDialog'

/**
 * Seam for upstream's WorktreeList: under the Spaces rail button the sidebar shows one project at a
 * time (SpaceSidebar). Under Workspaces in spaces mode it is upstream's plain list; with spaces mode
 * off, upstream's list with the Work section above it (fleet/plans/work-in-forca.md, phase A).
 */
export function withFleetSpaces<P extends object>(List: React.ComponentType<P>): React.FC<P> {
  function FleetSpacesOrList(props: P): React.JSX.Element {
    const on = useSpaces((state) => state.on)
    const spacesShown = useForcaSpacesListShown()
    return (
      <>
        {spacesShown ? (
          <SpaceSidebar />
        ) : (
          <>
            {on ? null : <FleetWorkSection />}
            <List {...props} />
          </>
        )}
        {/* "Rename…" from a chat row's menu, in either sidebar. */}
        <ChatRenameDialog />
      </>
    )
  }
  return FleetSpacesOrList
}
