// Forca fork (FOR-428, FOR-429): the Forca page shown inside a browser tab at its forca:// address.
import React, { Suspense, useEffect } from 'react'
import { lazyWithRetry as lazy } from '@/app-shell/startup/lazy-with-retry'
import { useAppStore } from '@/store'
import { settingsTargetOf } from '../forca-url-pages'
import { forcaTabPageOf } from './forca-page-tab'
import { wroteSettingsAddress } from './settings-tab'
import { SettingsTabContext } from './settings-tab-context'

const Settings = lazy(() => import('@/components/settings/Settings'))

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

/** Covers the tab's blank webview with the page; nothing for an address that names no page. */
export function ForcaPageInTab({
  url,
  pageId
}: {
  url: string
  pageId: string
}): React.JSX.Element | null {
  const page = forcaTabPageOf(url)
  if (!page) {
    return null
  }
  return (
    <div
      className="absolute inset-0 z-10 flex overflow-hidden bg-background"
      data-forca-page-tab={page.kind}
    >
      <SettingsAddressApplier pageId={pageId} url={url} />
      <SettingsTabContext.Provider value={pageId}>
        <Suspense fallback={null}>
          <Settings />
        </Suspense>
      </SettingsTabContext.Provider>
    </div>
  )
}
