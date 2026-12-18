import { useAppStoreFields } from '@/store/use-app-store-keys'
import { selectAppRailVisible } from '@/components/app-rail/app-rail-layout'
import { useSpaces } from './spaces-store'

/**
 * Forca fork: in spaces mode with the rail on, the project's name, status line and Start box top
 * the sidebar, so upstream's Workspaces header leaves (its New workspace and Add project move to
 * the project menu). Scoped windows and the Activity list keep it.
 */
export function useForcaHidesProjectsHeader(keepHeader: boolean): boolean {
  const spacesOn = useSpaces((state) => state.on)
  const railVisible = useAppStoreFields(['settings', 'appRailIntroStage'], selectAppRailVisible)
  return spacesOn && railVisible && !keepHeader
}
