import { useRef, useState } from 'react'
import { DropdownMenuContent } from '@/components/ui/dropdown-menu'
import type { WorkspacePort } from '../../../../../shared/workspace/ports/workspace-ports'
import type { FleetBuildStatus } from '../../../../../shared/fleet/build-status'
import type { DevServer } from './use-dev-server'
import type { ServerTerminal } from './use-server-terminal'
import { DevPanelHeader } from './DevPanelHeader'
import { DevPanelSearch } from './DevPanelSearch'
import { DevPanelSwitches } from './DevPanelSwitches'
import { DevPanelTiles } from './DevPanelTiles'
import { DevPanelFooter } from './DevPanelFooter'
import { onPanelArrowKey } from './dev-panel-keys'

// Forca fork (fleet/plans/dev-pill.md, step 2): the dev panel under the pill. It replaces the old
// badge menu and is still a `role="menu"`, so the keyboard and the tools' menu items work as before.

type Props = {
  url: string
  browserTabId: string
  browserPageId: string
  worktreeId: string
  server: DevServer
  port: WorkspacePort
  terminal: ServerTerminal | null
  restartPtyId: string | null
  buildStatus: FleetBuildStatus | null
  /** What the search starts with: a tool opened from the hover row or ⌘K fills it in. */
  initialQuery: string
}

/** Mounted only while the panel is open, so the search starts empty each time. */
function DevPanelBody(
  props: Props & { searchRef: React.RefObject<HTMLInputElement | null> }
): React.JSX.Element {
  const [query, setQuery] = useState(props.initialQuery)
  const searching = query.trim() !== ''
  return (
    <>
      <DevPanelHeader {...props} />
      <DevPanelSearch value={query} onChange={setQuery} inputRef={props.searchRef} />
      {searching ? null : <DevPanelSwitches browserPageId={props.browserPageId} />}
      <DevPanelTiles {...props} query={query} />
      <DevPanelFooter
        browserTabId={props.browserTabId}
        browserPageId={props.browserPageId}
        worktreeId={props.worktreeId}
        buildFailed={props.buildStatus?.state === 'error'}
      />
    </>
  )
}

export function DevPanel(props: Props): React.JSX.Element {
  const searchRef = useRef<HTMLInputElement>(null)
  return (
    <DropdownMenuContent
      align="end"
      side="bottom"
      sideOffset={6}
      className="w-[392px]"
      data-forca-dev-panel=""
      // Arrows move through the tile grids by row and column; Esc gives focus back to the pill.
      onKeyDownCapture={onPanelArrowKey}
      // Typing goes straight into the search.
      onOpenAutoFocus={(event) => {
        event.preventDefault()
        searchRef.current?.focus()
      }}
    >
      <div className="p-1.5">
        <DevPanelBody {...props} searchRef={searchRef} />
      </div>
    </DropdownMenuContent>
  )
}
