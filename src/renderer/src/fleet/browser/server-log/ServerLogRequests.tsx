import { useEffect, useState } from 'react'
import { CircleAlert } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import type { FleetFailedRequest } from '../../../../../shared/fleet/page-errors'
import { usePageErrorTotals } from '../page-errors/page-errors-store'

// Forca fork (LOCAL-264): the page's failed requests in the server log's header. Picking one shows
// the log lines printed at that moment.

function shortAddress(url: string): string {
  try {
    const parsed = new URL(url)
    return `${parsed.pathname}${parsed.search}`
  } catch {
    return url
  }
}

function timeOf(at: number): string {
  return new Date(at).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

export function ServerLogRequests({
  browserPageId,
  onPick
}: {
  browserPageId: string
  onPick: (request: FleetFailedRequest) => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const { requests: count } = usePageErrorTotals([browserPageId])
  const [requests, setRequests] = useState<FleetFailedRequest[]>([])

  // The count changes with every failed request and on reload; read the list again then.
  useEffect(() => {
    const api = window.api.fleet?.pageErrors
    if (!api || count === 0) {
      setRequests([])
      return
    }
    let cancelled = false
    void api.failedRequests(browserPageId).then((next) => {
      if (!cancelled) {
        setRequests(next)
      }
    })
    return () => {
      cancelled = true
    }
  }, [browserPageId, count])

  if (requests.length === 0) {
    return null
  }
  const label = t('fleet.serverLog.failedCount', '{{count}} failed', { count: requests.length })
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-forca-server-log-requests={requests.length}
          aria-label={t(
            'fleet.serverLog.failedAria',
            '{{count}} failed requests. Show one in the log',
            {
              count: requests.length
            }
          )}
          className="flex h-5 shrink-0 items-center gap-1 rounded px-1.5 text-[11px] text-destructive hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <CircleAlert className="size-3" />
          {label}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="top" sideOffset={4} className="max-h-72 w-80">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          {t('fleet.serverLog.failedTitle', 'Show the log lines from when it failed')}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {requests.toReversed().map((request, index) => (
          <DropdownMenuItem
            key={`${index}-${request.at}`}
            onSelect={() => onPick(request)}
            className="font-mono text-[11px]"
          >
            <span className="w-8 shrink-0 text-destructive">
              {request.status ?? t('fleet.serverLog.networkError', 'net')}
            </span>
            <span className="min-w-0 flex-1 truncate" title={request.url}>
              {shortAddress(request.url)}
            </span>
            <span className="shrink-0 text-muted-foreground">{timeOf(request.at)}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
