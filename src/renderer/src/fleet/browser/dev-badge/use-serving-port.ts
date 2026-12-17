import { useEffect, useMemo, useState } from 'react'
import { localPageAddress } from '../../../../../shared/fleet/local-pages'
import type { FleetProxyRoute } from '../../../../../shared/fleet/dev-server'
import type { WorkspacePort } from '../../../../../shared/workspace/ports/workspace-ports'
import { findDevServerPort, findServerOnPort } from './dev-badge-model'
import { useLocalNameIsThisMac } from './use-local-name-is-this-mac'

// Answers per `host:port`. A proxy config can change, so it is asked again after a while.
const ASK_AGAIN_MS = 30_000
const routes = new Map<string, { value: FleetProxyRoute | null; at: number }>()

/** The app server a local nginx or Caddy forwards `key` (`host:port`) to. Null until main answers. */
function useProxyRoute(key: string | null): FleetProxyRoute | null {
  const [answer, setAnswer] = useState<{ key: string; value: FleetProxyRoute | null } | null>(null)
  useEffect(() => {
    const api = window.api.fleet?.devServer
    const address = key ? localPageAddress(`http://${key}/`) : null
    if (!key || !address || !api) {
      return
    }
    const known = routes.get(key)
    if (known) {
      setAnswer({ key, value: known.value })
      if (Date.now() - known.at < ASK_AGAIN_MS) {
        return
      }
    }
    let cancelled = false
    void api.proxyRoute(address.host, address.port).then((value) => {
      routes.set(key, { value, at: Date.now() })
      if (!cancelled) {
        setAnswer({ key, value })
      }
    })
    return () => {
      cancelled = true
    }
  }, [key])
  return key !== null && answer?.key === key ? answer.value : null
}

export type ServingPort = {
  /** The user's server behind the page, or null. */
  port: WorkspacePort | null
  /** Set when a local reverse proxy (nginx, Caddy) sits between the page and `port`. */
  via: FleetProxyRoute | null
}

/**
 * The server on this Mac behind a local page. When nothing visible listens on the page's own port
 * (nginx on 443 runs as root, so the scan cannot see it), the proxy's config names the app server.
 */
export function useServingPort(
  url: string,
  ports: readonly WorkspacePort[] | null | undefined
): ServingPort {
  const localNameIsThisMac = useLocalNameIsThisMac(url)
  const direct = useMemo(
    () => findDevServerPort(url, ports, localNameIsThisMac),
    [url, ports, localNameIsThisMac]
  )
  const address = localPageAddress(url)
  const askProxy =
    !direct && address && (address.kind !== 'local-name' || localNameIsThisMac)
      ? `${address.host.includes(':') ? `[${address.host}]` : address.host}:${address.port}`
      : null
  const route = useProxyRoute(askProxy)
  return useMemo(() => {
    if (direct || !route) {
      return { port: direct, via: null }
    }
    const behind = findServerOnPort(ports, route.port)
    return { port: behind, via: behind ? route : null }
  }, [direct, route, ports])
}
