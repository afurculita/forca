import { isAppRailOn } from '@/components/app-rail/app-rail-layout'
import type { GlobalSettings } from '../../../../shared/settings/global-settings-types'
import { useSpaces } from './spaces-store'

type SectionVisibility = { projects: boolean; bots: boolean; threads: boolean }

/**
 * Forca fork: with the app rail on, Bots open from the rail, so upstream's Bots section stays out.
 * Spaces mode does not come through here: it swaps upstream's whole sidebar body for
 * ForcaSidebarBody (fleet/plans/space-sidebar-sections.md).
 */
export function forcaSectionVisibility<T extends SectionVisibility>(
  visible: T,
  settings: Pick<GlobalSettings, 'experimentalAppRail' | 'appRailAutoHide'> | null
): T {
  return { ...visible, bots: visible.bots && !isAppRailOn({ settings, appRailIntroStage: null }) }
}

/** Spaces mode, read as a hook so the React compiler re-renders the reader when it flips. */
export function useForcaSpacesOn(): boolean {
  return useSpaces((state) => state.on)
}
