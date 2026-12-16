// Forca fork (LOCAL-258): starts the `*.forca.localhost` proxy with the app and answers the
// renderer's questions about it. Called once from registerCoreHandlers, which holds the store.
import { app, ipcMain } from 'electron'
import {
  FLEET_STABLE_HOST_CHANNELS,
  STABLE_HOST_PORT_TRIES,
  STABLE_HOST_PREFERRED_PORT,
  type FleetStableHostTarget
} from '../../../../shared/fleet/stable-hosts'
import type { PortProbeStore } from '../../../ports/workspace-port-probe-cache'
import { listenOnFirstFreePort } from './stable-host-listen'
import { createStableHostServer } from './stable-host-proxy'
import { createStableHostResolver } from './stable-host-resolver'

let installed = false

export function installStableHosts(store: PortProbeStore): void {
  if (installed) {
    return
  }
  installed = true
  const resolver = createStableHostResolver(store)
  let listenPort: number | null = null
  const ready = listenOnFirstFreePort(
    () =>
      createStableHostServer({
        resolve: (host) => resolver.resolve(host),
        onConnectFailed: () => resolver.forgetScan()
      }),
    STABLE_HOST_PREFERRED_PORT,
    STABLE_HOST_PORT_TRIES
  ).then((result) => {
    if (!result) {
      console.warn('[stable-hosts] no free port for the *.forca.localhost proxy')
      return
    }
    listenPort = result.port
    app.once('will-quit', () => {
      for (const server of result.servers) {
        server.close()
      }
    })
  })

  ipcMain.handle(
    FLEET_STABLE_HOST_CHANNELS.resolve,
    async (_event, host: unknown): Promise<FleetStableHostTarget | null> => {
      if (typeof host !== 'string') {
        return null
      }
      const route = await resolver.resolve(host)
      return route
        ? { worktreeId: route.worktreeId, worktreeName: route.worktreeName, port: route.port }
        : null
    }
  )
  ipcMain.handle(
    FLEET_STABLE_HOST_CHANNELS.address,
    async (_event, worktreeId: unknown): Promise<string | null> => {
      await ready
      const host = typeof worktreeId === 'string' ? resolver.hostFor(worktreeId) : null
      return host && listenPort !== null ? `http://${host}:${listenPort}` : null
    }
  )
}
