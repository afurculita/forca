import { MoreHorizontal, RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger
} from '@/components/ui/context-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import { cn } from '@/lib/class-names'
import type { TabRequestSummary } from '../../../../../shared/fleet/tab-requests'
import { closeTabRequests, useRecordedRequests, useTabRequestsOpen } from './tab-requests-store'
import { useRequestActions, type RequestAction } from './tab-request-actions'

// Forca fork (LOCAL-274, LOCAL-275): the tab's recent API calls, recorded while this dialog is
// open. Right-click (or ⋯) a request to fake its answer.

function shortAddress(url: string): { path: string; host: string } {
  try {
    const parsed = new URL(url)
    return { path: `${parsed.pathname}${parsed.search}`, host: parsed.host }
  } catch {
    return { path: url, host: '' }
  }
}

function RequestRow({
  request,
  actions
}: {
  request: TabRequestSummary
  actions: RequestAction[]
}): React.JSX.Element {
  const t = useTranslate()
  const { path, host } = shortAddress(request.url)
  const bad = request.failed || (request.status !== null && request.status >= 400)
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <li
          className="group flex items-center gap-2 rounded-md px-1.5 py-0.5 hover:bg-accent/50"
          data-forca-tab-request-row={request.url}
          title={request.url}
        >
          <span className="w-12 shrink-0 font-mono text-[11px] text-muted-foreground">
            {request.method}
          </span>
          <span
            className={cn(
              'w-9 shrink-0 font-mono text-[11px]',
              bad ? 'text-destructive' : 'text-muted-foreground'
            )}
          >
            {request.failed ? '✕' : (request.status ?? '…')}
          </span>
          <span className="min-w-0 flex-1 truncate font-mono text-xs">{path}</span>
          <span className="max-w-32 shrink-0 truncate text-[11px] text-muted-foreground">
            {host}
          </span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost-muted"
                size="icon-xs"
                className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100"
                aria-label={t('fleet.tabRequests.actions', 'Request actions')}
              >
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {actions.map((action) => (
                <DropdownMenuItem key={action.key} onSelect={() => action.run(request)}>
                  {action.icon}
                  {action.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </li>
      </ContextMenuTrigger>
      <ContextMenuContent>
        {actions.map((action) => (
          <ContextMenuItem
            key={action.key}
            data-forca-tab-request-action={action.key}
            onSelect={() => action.run(request)}
          >
            {action.icon}
            {action.label}
          </ContextMenuItem>
        ))}
      </ContextMenuContent>
    </ContextMenu>
  )
}

function RequestList({ browserPageId }: { browserPageId: string }): React.JSX.Element {
  const t = useTranslate()
  const { state, requests } = useRecordedRequests(browserPageId)
  const actions = useRequestActions(browserPageId)
  if (state === 'busy') {
    return (
      <p className="text-[12px] text-status-warning-text">
        {t(
          'fleet.tabRequests.busy',
          'Could not watch this tab’s requests. Close its DevTools and try again.'
        )}
      </p>
    )
  }
  return (
    <div className="flex flex-col gap-2">
      {requests.length === 0 ? (
        <p className="text-[12px] text-muted-foreground" data-forca-tab-requests-empty="">
          {t(
            'fleet.tabRequests.empty',
            'No requests yet. Use the page, or reload it, and its calls show here.'
          )}
        </p>
      ) : (
        <ul className="flex max-h-80 flex-col overflow-y-auto scrollbar-sleek">
          {requests.map((request) => (
            <RequestRow key={request.id} request={request} actions={actions.items} />
          ))}
        </ul>
      )}
      <div className="flex items-center justify-between gap-2">
        {actions.footer}
        <Button
          type="button"
          variant="ghost-muted"
          size="xs"
          className="ml-auto"
          onClick={() => webviewRegistry.get(browserPageId)?.reload()}
        >
          <RotateCw />
          {t('fleet.tabRequests.reload', 'Reload page')}
        </Button>
      </div>
    </div>
  )
}

/** Mounted with the tab's address-bar chips, as the page menu closes when its item is picked. */
export function TabRequestsDialog({ browserPageId }: { browserPageId: string }): React.JSX.Element {
  const t = useTranslate()
  const open = useTabRequestsOpen(browserPageId)
  return (
    <Dialog open={open} onOpenChange={(next) => !next && closeTabRequests()}>
      <DialogContent className="sm:max-w-2xl" data-forca-tab-requests-dialog="">
        <DialogHeader>
          <DialogTitle>{t('fleet.tabRequests.title', 'Requests in this tab')}</DialogTitle>
          <DialogDescription>
            {t(
              'fleet.tabRequests.body',
              'The page’s last calls, newest first, recorded while this window is open. Right-click one for more.'
            )}
          </DialogDescription>
        </DialogHeader>
        {open ? <RequestList browserPageId={browserPageId} /> : null}
      </DialogContent>
    </Dialog>
  )
}
