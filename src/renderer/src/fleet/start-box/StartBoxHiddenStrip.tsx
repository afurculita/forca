// Forca fork (fleet/plans/launcher-sidebar.md): a room pane draws no tab strip, but the Start box
// opens a pane's "+" menu, which lives in its tab bar. While the box targets such a pane, the
// strip mounts here unseen and inert; the menu itself shows under the box.
import React from 'react'
import { useStartBox } from './start-box-store'

export function useStartBoxTargetsPane(groupId: string): boolean {
  return useStartBox((state) => state.groupId === groupId)
}

export function StartBoxHiddenStrip({
  children
}: {
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div
      inert
      data-start-box-hidden-strip
      className="pointer-events-none absolute start-0 top-0 h-0 w-0 overflow-hidden opacity-0"
    >
      {children}
    </div>
  )
}
