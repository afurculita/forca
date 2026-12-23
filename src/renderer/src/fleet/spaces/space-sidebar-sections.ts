import { isAppRailOn } from '@/components/app-rail/app-rail-layout'
import type { GlobalSettings } from '../../../../shared/settings/global-settings-types'
import { useSpaces } from './spaces-store'

type SectionVisibility = { projects: boolean; bots: boolean; threads: boolean }

/**
 * Forca fork: which of upstream's sidebar sections show. With the app rail on, Bots open from the
 * rail. In spaces mode the sidebar is one space (the Projects slot holds SpaceSidebar), so
 * upstream's own Threads section stays out (fleet/plans/space-threads.md).
 */
export function forcaSectionVisibility<T extends SectionVisibility>(
  visible: T,
  settings: Pick<GlobalSettings, 'experimentalAppRail' | 'appRailAutoHide'> | null
): T {
  const bots = visible.bots && !isAppRailOn({ settings })
  if (!useSpaces.getState().on) {
    return { ...visible, bots }
  }
  return { ...visible, projects: true, bots, threads: false }
}

/** Re-renders a sidebar reader when spaces mode turns on or off. */
export function useForcaSpacesOn(): boolean {
  return useSpaces((state) => state.on)
}
