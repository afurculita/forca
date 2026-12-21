// Forca fork (FOR-423): forca:// URLs for Forca's own pages: Settings, the simple pages, Focus,
// Memory and the new tab page. Each calls the opener the rail or menus already use.
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { navigateFromRail } from '@/components/app-rail/app-rail-navigation'
import { SETTINGS_PAGES } from '@/components/settings/navigation/settings-pages'
import {
  isSettingsNavigationTarget,
  type SettingsNavigationTarget
} from '@/components/settings/navigation/settings-navigation-types'
import { openFocusPage } from '@/fleet/focus/focus-actions'
import { openMemoryPage } from '@/fleet/memory-page/memory-page-open'
import { openNewTabHere } from '@/fleet/browser/sidebar-tabs/open-tabs'
import type {
  ForcaFocusTab,
  ForcaMemoryTab,
  ForcaSimplePage
} from '../../../../shared/fleet/forca-url/forca-url-types'
import { formatForcaUrl } from '../../../../shared/fleet/forca-url/forca-url-format'
import { memoryProjectWorkspace } from './forca-url-memory-project'
import { isForcaTabSimplePage } from './page-tab/forca-page-tab'
import { canOpenPageTab, openForcaPageTab } from './page-tab/open-page-tab'
import { gone, OPENED, type NavigateOutcome } from './forca-url-outcome'

/**
 * The Settings target for a sidebar page id and an optional `#section`. A section that is one of the
 * page's own panes opens that pane (`chat-voice#voice`); any other section is scrolled to inside
 * the page's first pane, by the same `sectionId` Settings' deep links use. Null when the page is
 * unknown or none of its panes is a navigation target (the fork's Links, Video, … pages).
 */
export function settingsTargetOf(
  page: string,
  section: string | null
): SettingsNavigationTarget | null {
  const definition = SETTINGS_PAGES.find((candidate) => candidate.id === page)
  if (!definition) {
    return null
  }
  const sectionPane = section !== null && definition.members.includes(section) ? section : null
  const panes = sectionPane ? [sectionPane] : definition.members
  for (const pane of panes) {
    const candidate = {
      pane,
      repoId: null,
      ...(section !== null && sectionPane === null ? { sectionId: section } : {})
    }
    if (isSettingsNavigationTarget(candidate)) {
      return candidate
    }
  }
  return null
}

export function openSettingsUrl(page: string | null, section: string | null): NavigateOutcome {
  const state = useAppStore.getState()
  const target = page === null ? null : settingsTargetOf(page, section)
  if (target) {
    state.openSettingsTarget(target)
  }
  state.openSettingsPage()
  return OPENED
}

/** Leave Settings (after its unsaved-changes check) and open a page, as the rail does. */
function openPage(open: (state: AppState) => void): void {
  navigateFromRail(() => {
    if (useAppStore.getState().activeView === 'settings') {
      useAppStore.getState().closeSettingsPage()
    }
    open(useAppStore.getState())
  })
}

const SIMPLE_PAGE_OPEN: Record<ForcaSimplePage, (state: AppState) => void> = {
  links: (state) => state.openLinksPage(),
  skills: (state) => state.openSkillsPage(),
  automations: (state) => state.openAutomationsPage(),
  activity: (state) => state.openActivityPage(),
  plugins: (state) => state.openPluginsPage(),
  artifacts: (state) => state.openArtifactsPage(),
  mobile: (state) => state.openMobilePage(),
  calls: (state) => state.openCallsPage()
}

/**
 * Opens the page as a tab in the workspace on screen (FOR-430), leaving full-window Settings after
 * its unsaved-changes check. False when no workspace is on screen: the page opens full window.
 */
export function openPageTabAt(url: string): boolean {
  if (!canOpenPageTab()) {
    return false
  }
  openPage(() => {
    openForcaPageTab(url)
  })
  return true
}

export function openSimplePage(page: ForcaSimplePage): NavigateOutcome {
  if (isForcaTabSimplePage(page) && openPageTabAt(formatForcaUrl({ kind: 'page', page }))) {
    return OPENED
  }
  openPage((state) => {
    // Re-opening the page in view would reset its state; it is already there.
    if (state.activeView !== page) {
      SIMPLE_PAGE_OPEN[page](state)
    }
  })
  return OPENED
}

export function openFocusUrl(tab: ForcaFocusTab | null): NavigateOutcome {
  if (openPageTabAt(formatForcaUrl({ kind: 'focus', tab }))) {
    return OPENED
  }
  openFocusPage(tab ?? 'now')
  return OPENED
}

export function openMemoryUrl(project: string | null, tab: ForcaMemoryTab): NavigateOutcome {
  if (openPageTabAt(formatForcaUrl({ kind: 'memory', project, tab }))) {
    return OPENED
  }
  openPage((state) => {
    const workspaceId = project === null ? null : memoryProjectWorkspace(state, project)
    openMemoryPage({ workspaceId, tab })
  })
  return OPENED
}

export function openNewTabUrl(): NavigateOutcome {
  if (!useAppStore.getState().activeWorktreeId) {
    return gone('newtab')
  }
  openNewTabHere()
  return OPENED
}
