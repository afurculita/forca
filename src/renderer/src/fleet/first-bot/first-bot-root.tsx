// Forca fork: the first-bot screen's own React root, made the first time it opens.
import { lazy, Suspense, type JSX } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { useFirstBotScreenOpen } from './first-bot-screen-store'

const FirstBotScreen = lazy(() =>
  import('./FirstBotScreen').then((module) => ({ default: module.FirstBotScreen }))
)

let root: Root | null = null

function FirstBotRoot(): JSX.Element | null {
  return useFirstBotScreenOpen() ? (
    <Suspense fallback={null}>
      <FirstBotScreen />
    </Suspense>
  ) : null
}

export function mountFirstBotRoot(): void {
  if (root) {
    return
  }
  const host = document.createElement('div')
  host.dataset.forcaFirstBot = ''
  document.body.append(host)
  root = createRoot(host)
  root.render(<FirstBotRoot />)
}
