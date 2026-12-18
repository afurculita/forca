// Forca fork (FOR-428): the Forca page shown inside a browser tab at its forca:// address.
import React, { Suspense, useEffect } from 'react'
import { lazyWithRetry as lazy } from '@/app-shell/startup/lazy-with-retry'
import { useAppStore } from '@/store'
import { settingsTargetOf } from '../forca-url-pages'
import { forcaTabPageOf } from './forca-page-tab'

const Settings = lazy(() => import('@/components/settings/Settings'))

/** Covers the tab's blank webview with the page; nothing for an address that names no page. */
export function ForcaPageInTab({ url }: { url: string }): React.JSX.Element | null {
  const page = forcaTabPageOf(url)
  const settingsPage = page?.kind === 'settings' ? page.page : null
  const settingsSection = page?.kind === 'settings' ? page.section : null
  useEffect(() => {
    const target = settingsPage === null ? null : settingsTargetOf(settingsPage, settingsSection)
    if (target) {
      useAppStore.getState().openSettingsTarget(target)
    }
  }, [settingsPage, settingsSection])
  if (!page) {
    return null
  }
  return (
    <div
      className="absolute inset-0 z-10 flex overflow-hidden bg-background"
      data-forca-page-tab={page.kind}
    >
      <Suspense fallback={null}>
        <Settings />
      </Suspense>
    </div>
  )
}
