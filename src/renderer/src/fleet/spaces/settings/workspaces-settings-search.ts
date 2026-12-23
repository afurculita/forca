import { Layers } from 'lucide-react'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import { translateSearchKeyword } from '@/components/settings/search/settings-search-keywords'
import type { SettingsSearchEntry } from '@/components/settings/search/settings-search'
import type { SettingsNavSection } from '@/components/settings/navigation/settings-navigation-types'

export const WORKSPACES_SETTINGS_SECTION_ID = 'workspaces'

export const getWorkspacesSettingsTitle = (t: Translate = translate): string =>
  t('fleet.spaces.settings.title', 'Spaces')

export const getWorkspacesSettingsDescription = (t: Translate = translate): string =>
  t(
    'fleet.spaces.settings.description',
    'How your projects show in the sidebar: one space at a time, or all in one list.'
  )

/** Forca fork: one search entry per row of Settings → Spaces. */
export const getWorkspacesSettingsEntriesByKey = createLocalizedCatalog(
  () =>
    ({
      sidebarStyle: {
        targetSectionId: 'workspaces-sidebar-style',
        title: translate('fleet.spaces.settings.sidebarStyle', 'Sidebar style'),
        description: translate(
          'fleet.spaces.settings.sidebarStyleSearch',
          'One project at a time (spaces), or all projects in one list.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.spaces.settings.searchSpaces', 'spaces'),
          ...translateSearchKeyword('fleet.spaces.settings.searchOneAtATime', 'one at a time')
        ]
      },
      projects: {
        targetSectionId: 'workspaces-projects',
        title: translate('fleet.spaces.settings.projects', 'Projects'),
        description: translate(
          'fleet.spaces.settings.projectsDescription',
          'Each project is a space. Pick its colour and whether it sits in the dock.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.spaces.settings.searchColour', 'colour'),
          ...translateSearchKeyword('fleet.spaces.settings.searchColor', 'color'),
          ...translateSearchKeyword('fleet.spaces.settings.searchDock', 'dock'),
          ...translateSearchKeyword('fleet.spaces.settings.searchOrder', 'order')
        ]
      },
      swipe: {
        targetSectionId: 'workspaces-swipe',
        title: translate('fleet.spaces.settings.swipe', 'Swipe over the sidebar'),
        description: translate(
          'fleet.spaces.settings.swipeDescription',
          'Two fingers over the sidebar move to the next space. Over the page, the swipe still goes back.'
        ),
        keywords: [...translateSearchKeyword('fleet.spaces.settings.searchGesture', 'gesture')]
      },
      pagesFullScreen: {
        targetSectionId: 'workspaces-pages-full-screen',
        title: translate('fleet.spaces.settings.pagesFullScreen', 'Open Forca pages full screen'),
        description: translate(
          'fleet.spaces.settings.pagesFullScreenDescription',
          'Settings, Tasks, Memory and the other Forca pages fill the window instead of opening as a tab.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.spaces.settings.searchFullScreen', 'full screen'),
          ...translateSearchKeyword('fleet.spaces.settings.searchPageTabs', 'tabs')
        ]
      },
      sidebarOnlyTabs: {
        targetSectionId: 'workspaces-sidebar-only-tabs',
        title: translate(
          'fleet.spaces.settings.sidebarOnlyTabs',
          'Switch tabs from the sidebar only'
        ),
        description: translate(
          'fleet.spaces.settings.sidebarOnlyTabsDescription',
          'Panes show a slim head instead of a tab strip. Tabs are listed in the sidebar.'
        ),
        keywords: [...translateSearchKeyword('fleet.spaces.settings.searchTabStrip', 'tab strip')]
      },
      sections: {
        targetSectionId: 'workspaces-sections',
        title: translate('fleet.spaces.settings.sections', 'Space sections'),
        description: translate(
          'fleet.spaces.settings.sectionsDescription',
          'Show, hide and order what the space sidebar lists. Needs you lists chats waiting in other spaces.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.spaces.settings.searchWaiting', 'waiting'),
          ...translateSearchKeyword('fleet.spaces.settings.searchNeedsYou', 'needs you'),
          ...translateSearchKeyword('fleet.spaces.settings.searchSections', 'sections')
        ]
      },
      finishedAfter: {
        targetSectionId: 'workspaces-finished-after',
        title: translate('fleet.spaces.settings.finishedAfter', 'Finished chats leave Today after'),
        description: translate(
          'fleet.spaces.settings.finishedAfterDescription',
          'Search still finds them.'
        ),
        keywords: [...translateSearchKeyword('fleet.spaces.settings.searchToday', 'today')]
      },
      sleepAfter: {
        targetSectionId: 'workspaces-sleep-after',
        title: translate(
          'fleet.spaces.settings.sleepAfter',
          'Put tabs to sleep after leaving a space'
        ),
        description: translate(
          'fleet.spaces.settings.sleepAfterDescription',
          'Pages in a space you left let go of their memory. Terminals keep running.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.spaces.settings.searchSleep', 'sleep'),
          ...translateSearchKeyword('fleet.spaces.settings.searchMemory', 'memory')
        ]
      }
    }) satisfies Record<string, SettingsSearchEntry>
)

export function getWorkspacesSettingsSearchEntries(t?: Translate): SettingsSearchEntry[] {
  return [
    { title: getWorkspacesSettingsTitle(t) },
    ...Object.values(getWorkspacesSettingsEntriesByKey())
  ]
}

/** The Settings nav row for the Spaces page. */
export function buildFleetWorkspacesSettingsSection(t: Translate = translate): SettingsNavSection {
  return {
    id: WORKSPACES_SETTINGS_SECTION_ID,
    title: getWorkspacesSettingsTitle(t),
    description: getWorkspacesSettingsDescription(t),
    icon: Layers,
    searchEntries: getWorkspacesSettingsSearchEntries(t),
    group: 'interface'
  }
}
