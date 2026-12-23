// Forca fork: Spaces is its own app rail button. The sidebar shows our space view under Spaces
// and upstream's untouched project list under Workspaces, so upstream syncs never meet our sidebar.
import React from 'react'
import { create } from 'zustand'
import { Orbit } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store/index'
import {
  APP_RAIL_ICON_SIZE,
  APP_RAIL_ICON_STROKE_WIDTH,
  AppRailButton,
  RailItem,
  type AppRailItemId
} from '@/components/app-rail/AppRailButton'
import { decodeRailListState, type RailListState } from '@/components/app-rail/app-rail-list-state'
import {
  activateListRailItem,
  isListRailItemActive,
  navigateFromRail
} from '@/components/app-rail/app-rail-navigation'
import { useSpaces } from './spaces-store'

type ListView = 'spaces' | 'workspaces'

/** Window only: which list the Workspaces column shows. Every launch opens on Spaces. */
const useListView = create<{ view: ListView }>(() => ({ view: 'spaces' }))

/** The sidebar draws ForcaSidebarBody: spaces mode is on and the Spaces rail button is picked. */
export function useForcaSpacesListShown(): boolean {
  const on = useSpaces((state) => state.on)
  const view = useListView((state) => state.view)
  return on && view === 'spaces'
}

/**
 * Picking the list already in front toggles the column, like upstream's Workspaces button.
 * Switching between Spaces and Workspaces keeps the column open.
 */
export function pickListView(view: ListView): void {
  const sameView = useListView.getState().view === view
  useListView.setState({ view })
  const state = useAppStore.getState()
  if (!sameView && isListRailItemActive(state, 'workspaces')) {
    if (!state.sidebarOpen) {
      state.setSidebarOpen(true)
    }
    return
  }
  activateListRailItem(useAppStore, 'workspaces')
}

type SpacesRail = {
  /** Upstream's list state, with Workspaces active only while it shows upstream's list. */
  list: RailListState
  /** The Spaces button's item, first on the rail; empty with spaces mode off. */
  ids: AppRailItemId[]
  spacesActive: boolean
}

/** Splits upstream's "Workspaces active" between the Spaces and Workspaces rail buttons. */
export function useSpacesRail(railListState: number): SpacesRail {
  const on = useSpaces((state) => state.on)
  const spacesShown = useForcaSpacesListShown()
  const list = decodeRailListState(railListState)
  return {
    list: { ...list, workspacesActive: list.workspacesActive && !spacesShown },
    ids: on ? ['forcaSpaces'] : [],
    spacesActive: list.workspacesActive && spacesShown
  }
}

export function SpacesRailButton({
  rail,
  tabStopItem
}: {
  rail: SpacesRail
  tabStopItem: AppRailItemId
}): React.JSX.Element | null {
  const t = useTranslate()
  if (rail.ids.length === 0) {
    return null
  }
  const label = t('fleet.spacesRail.label', 'Spaces')
  return (
    <RailItem tooltip={label}>
      <AppRailButton
        itemId="forcaSpaces"
        data-testid="forca-rail-spaces"
        icon={
          <Orbit size={APP_RAIL_ICON_SIZE} strokeWidth={APP_RAIL_ICON_STROKE_WIDTH} aria-hidden />
        }
        label={label}
        active={rail.spacesActive}
        tabStop={tabStopItem === 'forcaSpaces'}
        onClick={() => navigateFromRail(() => pickListView('spaces'))}
      />
    </RailItem>
  )
}
