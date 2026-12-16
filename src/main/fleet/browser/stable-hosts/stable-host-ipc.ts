// Forca fork (LOCAL-258): starts the `*.forca.localhost` proxy with the app and answers the
// renderer's questions about it. Called once from registerCoreHandlers, which holds the store.
// LOCAL-259: a second listener answers the same names over https.
import { app, ipcMain } from 'electron'
import type { Server } from 'node:net'
import { join } from 'node:path'
import {
  FLEET_STABLE_HOST_CHANNELS,
  STABLE_HOST_HTTPS_PREFERRED_PORT,
  STABLE_HOST_PORT_TRIES,
  STABLE_HOST_PREFERRED_PORT,
  type FleetStableHostTarget
} from '../../../../shared/fleet/stable-hosts'
import { loadOrCreateStableHostCertificate } from './stable-host-cert-store'
import { trustStableHostCertificate } from './stable-host-cert-trust'
import type { PortProbeStore } from '../../../ports/workspace-port-probe-cache'
import { listenOnFirstFreePort } from './stable-host-listen'
import { createStableHostServer, type StableHostProxyDeps } from './stable-host-proxy'
import { createStableHostResolver } from './stable-host-resolver'

let installed = false

function closeOnQuit(servers: readonly Server[]): void {
  app.once('will-quit', () => {
    for (const server of servers) {
      server.close()
    }
  })
}

/** The https listener on its own port, with the install's certificate; null when it cannot run. */
async function startHttps(deps: StableHostProxyDeps): Promise<number | null> {
  try {
    const tls = await loadOrCreateStableHostCertificate(
      join(app.getPath('userData'), 'forca-local-https')
    )
    trustStableHostCertificate(tls.fingerprint256)
    const result = await listenOnFirstFreePort(
      () => createStableHostServer(deps, tls),
      STABLE_HOST_HTTPS_PREFERRED_PORT,
      STABLE_HOST_PORT_TRIES
    )
    if (!result) {
      console.warn('[stable-hosts] no free port for the https *.forca.localhost proxy')
      return null
    }
    closeOnQuit(result.servers)
    return result.port
  } catch (error) {
    console.warn('[stable-hosts] https for *.forca.localhost is off', error)
    return null
  }
}

export function installStableHosts(store: PortProbeStore): void {
  if (installed) {
    return
  }
  installed = true
  const resolver = createStableHostResolver(store)
  const deps: StableHostProxyDeps = {
    resolve: (host) => resolver.resolve(host),
    onConnectFailed: () => resolver.forgetScan()
  }
  let listenPort: number | null = null
  const ready = listenOnFirstFreePort(
    () => createStableHostServer(deps),
    STABLE_HOST_PREFERRED_PORT,
    STABLE_HOST_PORT_TRIES
  ).then((result) => {
    if (!result) {
      console.warn('[stable-hosts] no free port for the *.forca.localhost proxy')
      return
    }
    listenPort = result.port
    closeOnQuit(result.servers)
  })
  // After http has its port, so the two never race for the same one.
  const httpsPort = ready.then(() => startHttps(deps))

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
    async (_event, worktreeId: unknown, scheme: unknown): Promise<string | null> => {
      const https = scheme === 'https'
      const port = https ? await httpsPort : await ready.then(() => listenPort)
      const host = typeof worktreeId === 'string' ? resolver.hostFor(worktreeId) : null
      return host && port !== null ? `${https ? 'https' : 'http'}://${host}:${port}` : null
    }
  )
}
