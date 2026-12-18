import { useEffect, useMemo } from 'react'
import { canStopFromBadge } from '../dev-badge/dev-badge-actions'
import { publishDevToolPage } from './dev-commands'
import type { DevToolContext } from './dev-tool-actions'
import type { DevServer } from './use-dev-server'
import type { ServerTerminal } from './use-server-terminal'

// Forca fork (fleet/plans/dev-pill.md, steps 3 and 4): what one page's dev tools need, for the
// pill's hover row; told to ⌥D and ⌘K while the pill is on screen.

export function useDevToolPage(page: {
  url: string
  browserTabId: string
  browserPageId: string
  worktreeId: string
  server: DevServer
  restartPtyId: string | null
  terminal: ServerTerminal | null
}): DevToolContext {
  const { url, browserTabId, browserPageId, worktreeId, restartPtyId, terminal } = page
  const { port, ports, kind } = page.server
  const ctx = useMemo(
    (): DevToolContext => ({
      url,
      browserTabId,
      browserPageId,
      worktreeId,
      port,
      ports,
      kind,
      restartPtyId,
      canStop: port !== null && canStopFromBadge(port),
      terminal
    }),
    [url, browserTabId, browserPageId, worktreeId, port, ports, kind, restartPtyId, terminal]
  )
  useEffect(() => publishDevToolPage(ctx), [ctx])
  return ctx
}
