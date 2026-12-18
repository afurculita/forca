// Forca fork (FOR-424): forca:// links from other apps and `orca go <url>` arrive here from main and
// go through the router. Until the workspaces have loaded, they wait, or a chat or file in a
// workspace would read as gone.
import { useAppStore } from '@/store/index'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import { navigateForcaUrl } from './navigate-forca-url'

function whenWorkspacesReady(run: () => void): () => void {
  if (useAppStore.getState().workspaceSessionReady) {
    run()
    return () => {}
  }
  const stop = subscribeAppStoreKeys(['workspaceSessionReady'], () => {
    if (useAppStore.getState().workspaceSessionReady) {
      stop()
      run()
    }
  })
  return stop
}

export function takeForcaUrls(): () => void {
  const api = window.api.fleet?.forcaUrl
  if (!api) {
    return () => {}
  }
  let ready = false
  const early: string[] = []
  const go = (url: string): void => {
    if (ready) {
      void navigateForcaUrl(url)
    } else {
      early.push(url)
    }
  }
  const stopListening = api.onOpen(go)
  const stopWaiting = whenWorkspacesReady(() => {
    ready = true
    for (const url of early.splice(0)) {
      void navigateForcaUrl(url)
    }
  })
  // Why: after onOpen, so no link falls between the queue hand-over and the listener.
  void api.takePending().then((urls) => urls.forEach(go))
  return () => {
    stopListening()
    stopWaiting()
  }
}
