import { useState } from 'react'
import { createPortal } from 'react-dom'
import { toast } from 'sonner'
import { ChevronDown, ChevronUp, SquareTerminal, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { revealTerminalPane } from '@/lib/workspace/activation/reveal-terminal-pane'
import { getBrowserPageViewportContainer } from '@/components/browser-pane/host-guest/viewport/browser-page-viewport'
import { isLocalPageUrl } from '../../../../../shared/fleet/local-pages'
import type { FleetFailedRequest } from '../../../../../shared/fleet/page-errors'
import { linesAroundMoment } from './server-log-lines'
import { setServerLogView, useServerLogHeight, useServerLogView } from './server-log-state'
import { ServerLogBody } from './ServerLogBody'
import { ServerLogRequests } from './ServerLogRequests'
import { useServerLogLines } from './use-server-log-lines'
import { useServerLogResize } from './use-server-log-resize'
import { useServerLogSource, type ServerLogSource } from './use-server-log-source'

// Forca fork (LOCAL-264): the output of the terminal that runs a local page's server, docked under
// the page. Shown from the dev badge's menu; open, folded to its header, or hidden per browser tab.

function HeaderButton({
  label,
  onClick,
  children
}: {
  label: string
  onClick: () => void
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon-xs" aria-label={label} onClick={onClick}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={4}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}

/** The last server seen on this page, so its log stays readable after it stops or crashes. */
function useStickySource(url: string): ServerLogSource | null {
  const source = useServerLogSource(url)
  const [last, setLast] = useState<{ url: string; source: ServerLogSource } | null>(null)
  if (source?.ptyId && (last?.url !== url || last.source !== source)) {
    setLast({ url, source })
  }
  if (source?.ptyId) {
    return source
  }
  return last?.url === url ? last.source : source
}

function ServerLogPanel({
  browserPageId,
  browserTabId,
  url,
  isActive,
  folded
}: {
  browserPageId: string
  browserTabId: string
  url: string
  isActive: boolean
  folded: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const source = useStickySource(url)
  const log = useServerLogLines(source?.ptyId ?? null, isActive)
  const height = useServerLogHeight()
  const [panel, setPanel] = useState<HTMLElement | null>(null)
  const startResize = useServerLogResize(panel)
  const [jumpTo, setJumpTo] = useState<{ at: number; seq: number } | null>(null)
  const title = t('fleet.serverLog.title', 'Server log')

  const pick = (request: FleetFailedRequest): void => {
    if (folded) {
      setServerLogView(browserTabId, 'open')
    }
    const found = log.since === null ? null : linesAroundMoment(log.lines, request.at, log.since)
    if (found?.kind === 'before-log') {
      toast.info(
        t(
          'fleet.serverLog.beforeLog',
          'That request failed before the log was open, so its lines are not marked.'
        )
      )
    } else if (found?.kind === 'no-output') {
      toast.info(t('fleet.serverLog.noOutput', 'The server printed nothing after that request.'))
    }
    setJumpTo({ at: request.at, seq: (jumpTo?.seq ?? 0) + 1 })
  }

  const emptyText = !source
    ? t('fleet.serverLog.noServer', 'No server answers on this page’s port.')
    : !source.ptyId
      ? t(
          'fleet.serverLog.noTerminal',
          'This server was not started in a Forca terminal, so its output is not here.'
        )
      : log.unreadable
        ? t('fleet.serverLog.closed', 'The server’s terminal has closed.')
        : t('fleet.serverLog.empty', 'No output yet.')
  const terminal = source?.terminal ?? null

  return (
    <section
      ref={setPanel}
      data-forca-server-log={folded ? 'folded' : 'open'}
      aria-label={title}
      className="pointer-events-auto relative flex shrink-0 flex-col border-t border-border bg-background"
      style={folded ? undefined : { height }}
    >
      {folded ? null : (
        <div
          aria-hidden
          className="absolute inset-x-0 -top-1 z-10 h-2 cursor-row-resize"
          onPointerDown={startResize}
        />
      )}
      <div className="flex h-7 shrink-0 items-center gap-1 border-b border-border px-1.5">
        <HeaderButton
          label={
            folded
              ? t('fleet.serverLog.unfold', 'Show the log')
              : t('fleet.serverLog.fold', 'Fold the log')
          }
          onClick={() => setServerLogView(browserTabId, folded ? 'open' : 'folded')}
        >
          {folded ? <ChevronUp /> : <ChevronDown />}
        </HeaderButton>
        <span className="text-xs text-foreground">{title}</span>
        {source ? (
          <span className="truncate font-mono text-[11px] text-muted-foreground">
            :{source.port} · {source.kind}
          </span>
        ) : null}
        <span className="mr-auto" />
        <ServerLogRequests browserPageId={browserPageId} onPick={pick} />
        {terminal ? (
          <HeaderButton
            label={t('fleet.serverLog.openTerminal', 'Open its terminal')}
            onClick={() =>
              revealTerminalPane({
                worktreeId: terminal.worktreeId,
                tabId: terminal.tabId,
                leafId: null,
                executionHostId: null
              })
            }
          >
            <SquareTerminal />
          </HeaderButton>
        ) : null}
        <HeaderButton
          label={t('fleet.serverLog.close', 'Close the server log')}
          onClick={() => setServerLogView(browserTabId, null)}
        >
          <X />
        </HeaderButton>
      </div>
      {folded ? null : (
        <ServerLogBody lines={log.lines} since={log.since} jumpTo={jumpTo} emptyText={emptyText} />
      )}
    </section>
  )
}

/** The page's DOM-built viewport shell: address-bar inset, then the page and docked DevTools. */
function viewportShell(browserPageId: string): HTMLElement | null {
  return (
    getBrowserPageViewportContainer(browserPageId)?.closest<HTMLElement>(
      '[data-browser-page-viewport-id]'
    ) ?? null
  )
}

/**
 * Docks the log at the bottom of a page's viewport, below the page and any docked DevTools.
 * Shown only on pages served from this Mac, once the user turned it on for the tab. The page
 * pane makes the viewport before its address bar draws, so it is there to find.
 */
export function ServerLogDock({
  browserPageId,
  browserTabId,
  url,
  isActive
}: {
  browserPageId: string
  browserTabId: string
  url: string
  isActive: boolean
}): React.JSX.Element | null {
  const view = useServerLogView(browserTabId)
  const shell = view && isLocalPageUrl(url) ? viewportShell(browserPageId) : null
  if (!view || !shell) {
    return null
  }
  return createPortal(
    <ServerLogPanel
      browserPageId={browserPageId}
      browserTabId={browserTabId}
      url={url}
      isActive={isActive}
      folded={view === 'folded'}
    />,
    shell
  )
}
