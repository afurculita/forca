// Forca fork: the mini player window's own React root (fleet/plans/media-player.md, step 4).
import '../../assets/renderer.css'
import './mini-player.css'

import { StrictMode } from 'react'
import { getOrCreateRendererRoot } from '../../app-shell/startup/react-renderer-root'
import { I18nProvider } from '../../i18n/I18nProvider'
import { MiniPlayerApp } from './MiniPlayerApp'

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('Mini player root element not found.')
}

getOrCreateRendererRoot(rootElement, import.meta.hot?.data).render(
  <StrictMode>
    <I18nProvider>
      <MiniPlayerApp />
    </I18nProvider>
  </StrictMode>
)
