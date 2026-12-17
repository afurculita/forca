import '../../assets/renderer.css'

import { StrictMode, useEffect } from 'react'
import {
  applyStartupAppTheme,
  useAppThemePaint
} from '../../app-shell/appearance/use-app-theme-paint'
import { buildAppFontFamily } from '../../app-shell/appearance/app-font-family'
import { getOrCreateRendererRoot } from '../../app-shell/startup/react-renderer-root'
import { I18nProvider } from '../../i18n/I18nProvider'
import { useAppStore } from '../../store/index'
import { useAppStoreKey } from '../../store/use-app-store-keys'
import type { GlobalSettings } from '../../../../shared/settings/global-settings-types'
import { LinkWindowApp } from './LinkWindowApp'

// The link window is its own React root; it follows the app's theme and font like the dashboard pop-out.
function applyFonts(settings: GlobalSettings | null): void {
  document.documentElement.style.setProperty(
    '--app-font-family',
    buildAppFontFamily(settings?.appFontFamily)
  )
}

let startupSettings: GlobalSettings | null = null
try {
  startupSettings = window.api.settings.getSync()
} catch {
  // Async hydration below still applies the theme.
}
if (startupSettings) {
  useAppStore.setState({ settings: startupSettings })
}
applyStartupAppTheme(startupSettings)
applyFonts(startupSettings)

function SettingsSync(): null {
  const settings = useAppStoreKey('settings')
  useAppThemePaint()
  useEffect(() => {
    const offChanged = window.api.settings.onChanged((updates) => {
      const current = useAppStore.getState().settings
      if (current) {
        useAppStore.setState({ settings: { ...current, ...updates } })
      }
    })
    void window.api.settings
      .get()
      .then((next) => useAppStore.setState({ settings: next }))
      .catch(() => undefined)
    return offChanged
  }, [])
  useEffect(() => applyFonts(settings), [settings])
  return null
}

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('Link window root element not found.')
}

getOrCreateRendererRoot(rootElement, import.meta.hot?.data).render(
  <StrictMode>
    <I18nProvider>
      <SettingsSync />
      <LinkWindowApp />
    </I18nProvider>
  </StrictMode>
)
