// Forca fork (FOR-428, FOR-429, FOR-430): the Forca page shown inside a browser tab at its forca://
// address.
import React, { Suspense, useEffect, useState } from 'react'
import { lazyWithRetry as lazy } from '@/app-shell/startup/lazy-with-retry'
import { useAppStore } from '@/store'
import type { MemoryPageTarget } from '@/fleet/memory-page/memory-page-open'
import type { ForcaMemoryTab } from '../../../../../shared/fleet/forca-url/forca-url-types'
import { settingsTargetOf } from '../forca-url-pages'
import { memoryProjectWorkspace } from '../forca-url-memory-project'
import { forcaTabPageOf, type ForcaTabPage, type ForcaTabSimplePage } from './forca-page-tab'
import { usePageTabMount } from './open-page-tab'
import { ForcaPageTabContext } from './page-tab-context'
import { wroteSettingsAddress } from './settings-tab'
import { SettingsTabContext } from './settings-tab-context'

const Settings = lazy(() => import('@/components/settings/Settings'))
// FOR-543: Forca's own Tasks, the workspace's fixed Tasks tab.
const TasksTabInPage = lazy(() =>
  import('@/fleet/trackers/tasks-tab/TasksTab').then((module) => ({
    default: module.TasksTabInPage
  }))
)
const MemoryPage = lazy(() => import('@/fleet/memory-page/MemoryPage'))
const LinksPage = lazy(() => import('@/fleet/link-routing/links-page/LinksPage'))
const SkillsPage = lazy(() => import('@/components/skills/SkillsPage'))
const AutomationsPage = lazy(() => import('@/components/automations/AutomationsPage'))
const PluginsPage = lazy(() => import('@/components/plugins/PluginsPage'))
const FocusPageInTab = lazy(() =>
  import('./FocusPageInTab').then((module) => ({ default: module.FocusPageInTab }))
)

const SIMPLE_PAGES: Record<ForcaTabSimplePage, React.ComponentType> = {
  links: LinksPage,
  skills: SkillsPage,
  automations: AutomationsPage,
  plugins: PluginsPage
}

/** Asks Settings for the page and section an address names, unless the tab wrote it itself. */
function applySettingsAddress(pageId: string, url: string): void {
  const page = forcaTabPageOf(url)
  if (page?.kind !== 'settings' || page.page === null || wroteSettingsAddress(pageId, url)) {
    return
  }
  const target = settingsTargetOf(page.page, page.section)
  if (target) {
    useAppStore.getState().openSettingsTarget(target)
  }
}

/**
 * Asks for the address the tab opened with (a link, a restored session). Why a sibling before
 * Settings: its effect runs first, so Settings never writes its default section over it.
 */
function SettingsAddressApplier({ pageId, url }: { pageId: string; url: string }): null {
  useEffect(() => {
    applySettingsAddress(pageId, url)
  }, [pageId, url])
  return null
}

/** Memory on the project and tab the address named when the page started. */
function MemoryInTab({
  project,
  tab
}: {
  project: string | null
  tab: ForcaMemoryTab
}): React.JSX.Element {
  const [target] = useState<MemoryPageTarget>(() => {
    const state = useAppStore.getState()
    return {
      workspaceId:
        (project === null ? null : memoryProjectWorkspace(state, project)) ??
        state.activeWorktreeId,
      tab,
      seq: 0
    }
  })
  return <MemoryPage target={target} />
}

function PageBody({ page, pageId }: { page: ForcaTabPage; pageId: string }): React.JSX.Element {
  switch (page.kind) {
    case 'settings':
      return <Settings />
    case 'tasks':
      return <TasksTabInPage pageId={pageId} addressKey={page.key} />
    case 'memory':
      return <MemoryInTab project={page.project} tab={page.tab} />
    case 'focus':
      return <FocusPageInTab pageId={pageId} tab={page.tab} />
    case 'page': {
      const Page = SIMPLE_PAGES[page.page]
      // Why: these pages expect the full-window column parent; in the row cover Automations' <main> got 0 width.
      return (
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <Page />
        </div>
      )
    }
  }
}

/**
 * Covers the tab's blank webview with the page; nothing for an address that names no page. Pages
 * other than Settings are mounted only while the tab is on screen: their Escape handlers listen on
 * the whole window, and the address brings back where the person was.
 */
export function ForcaPageInTab({
  url,
  pageId,
  isActive
}: {
  url: string
  pageId: string
  isActive: boolean
}): React.JSX.Element | null {
  const page = forcaTabPageOf(url)
  const mount = usePageTabMount(pageId)
  if (!page) {
    return null
  }
  const settings = page.kind === 'settings'
  return (
    <div
      className="absolute inset-0 z-10 flex overflow-hidden bg-background"
      data-forca-page-tab={page.kind === 'page' ? page.page : page.kind}
      data-forca-page-tab-id={pageId}
    >
      {settings ? <SettingsAddressApplier pageId={pageId} url={url} /> : null}
      <ForcaPageTabContext.Provider value={pageId}>
        <SettingsTabContext.Provider value={settings ? pageId : null}>
          {settings || isActive ? (
            <Suspense fallback={null}>
              <PageBody key={mount} page={page} pageId={pageId} />
            </Suspense>
          ) : null}
        </SettingsTabContext.Provider>
      </ForcaPageTabContext.Provider>
    </div>
  )
}
