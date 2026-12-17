import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { selectAppRailWidth, selectWorkspaceListOpen } from '@/components/app-rail/app-rail-layout'

/** Narrowest the notification column gets, so a narrow sidebar does not squeeze toasts into slivers. */
const MIN_AREA_WIDTH = '20rem'
/** Column width with no sidebar to cover: toasts keep their old 26rem plus 1rem gutters. */
const NO_PANE_AREA_WIDTH = 'min(28rem, 100vw)'

export type NotificationArea = { left: string; width: string }

/** Where notifications sit: over the left sidebar, right of the app rail; toasts and cards inset 1rem inside it. */
export function resolveLeftPaneNotificationArea({
  sidebarOpen,
  sidebarWidth,
  railWidth
}: {
  sidebarOpen: boolean
  sidebarWidth: number
  railWidth: number
}): NotificationArea {
  if (!sidebarOpen) {
    return { left: `${railWidth}px`, width: NO_PANE_AREA_WIDTH }
  }
  // Why the live var: it tracks a sidebar drag frame by frame; the saved width is the fallback.
  const listWidth = `var(--workspace-sidebar-live-width, ${sidebarWidth}px)`
  return { left: `${railWidth}px`, width: `max(${listWidth}, ${MIN_AREA_WIDTH})` }
}

/** The notification column for this window; windows without the left sidebar pass false. */
export function useLeftPaneNotificationArea(followLeftPane = true): NotificationArea {
  const sidebarOpen = useAppStoreFields(
    ['sidebarOpen', 'settings', 'activeView', 'appRailIntroStage'],
    selectWorkspaceListOpen
  )
  const sidebarWidth = useAppStoreKey('sidebarWidth')
  const railWidth = useAppStoreFields(
    ['settings', 'appRailPreview', 'appRailIntroStage'],
    selectAppRailWidth
  )
  return resolveLeftPaneNotificationArea({
    sidebarOpen: followLeftPane && sidebarOpen,
    sidebarWidth,
    railWidth: followLeftPane ? railWidth : 0
  })
}
