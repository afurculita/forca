import { useId, useState } from 'react'
import { ArrowRight, Plus, X } from 'lucide-react'
import { create } from 'zustand'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import { workspacePortScanKeyForTarget } from '@/lib/workspace-ports/workspace-port-scan-requests'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import {
  MAX_API_ROUTES,
  routePrefix,
  type ApiRoute
} from '../../../../../shared/fleet/tab-network-routes'
import { setTabNetwork, useTabNetwork } from './tab-network-store'

// Forca fork (LOCAL-277): point this tab's API calls at another server, e.g. production's API
// at the one running on this Mac, without changing the app.

const LOCAL_SCAN_KEY = workspacePortScanKeyForTarget({ kind: 'local' })

const useRoutesPrompt = create<{ browserPageId: string | null }>(() => ({ browserPageId: null }))

export function openTabApiRoutes(browserPageId: string): void {
  useRoutesPrompt.setState({ browserPageId })
}

function closeTabApiRoutes(): void {
  useRoutesPrompt.setState({ browserPageId: null })
}

type Row = ApiRoute & { key: number }

let nextRowKey = 1

function toRows(routes: readonly ApiRoute[]): Row[] {
  const rows = routes.map((route) => ({ ...route, key: nextRowKey++ }))
  return rows.length > 0 ? rows : [{ from: '', to: '', key: nextRowKey++ }]
}

function rowProblem(row: ApiRoute): boolean {
  const from = routePrefix(row.from)
  const to = routePrefix(row.to)
  return !from || !to || from === to
}

function RoutesForm({ browserPageId }: { browserPageId: string }): React.JSX.Element {
  const t = useTranslate()
  const settings = useTabNetwork(browserPageId)
  const [rows, setRows] = useState(() => toRows(settings.apiRoutes))
  const [saving, setSaving] = useState(false)
  // Servers running on this Mac, offered as targets.
  const ports = useAppStoreKey('workspacePortScansByKey', (scans) => scans[LOCAL_SCAN_KEY]?.ports)
  const listId = useId()
  const filled = rows.filter((row) => row.from.trim() !== '' || row.to.trim() !== '')
  const valid = filled.every((row) => !rowProblem(row))
  const update = (key: number, change: Partial<ApiRoute>): void =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...change } : row)))

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        // Inside the address bar's form in React's tree: its submit must not reach that form.
        event.stopPropagation()
        if (!valid || saving) {
          return
        }
        setSaving(true)
        void setTabNetwork(browserPageId, {
          apiRoutes: filled.map((row) => ({ from: row.from, to: row.to }))
        }).then((saved) => {
          setSaving(false)
          if (saved) {
            closeTabApiRoutes()
          }
        })
      }}
    >
      <datalist id={listId}>
        {[...new Set((ports ?? []).map((port) => port.port))].map((port) => (
          <option key={port} value={`http://localhost:${port}`} />
        ))}
      </datalist>
      <div className="flex flex-col gap-1.5">
        {rows.map((row, index) => (
          <div key={row.key} className="flex items-center gap-1.5" data-forca-tab-route-row="">
            <Input
              variant="code"
              className="h-7 min-w-0 flex-1"
              value={row.from}
              autoFocus={index === 0}
              spellCheck={false}
              autoComplete="off"
              placeholder={t('fleet.tabRoutes.fromPlaceholder', 'https://api.example.com')}
              aria-label={t('fleet.tabRoutes.fromLabel', 'Requests to')}
              onChange={(event) => update(row.key, { from: event.target.value })}
            />
            <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
            <Input
              variant="code"
              className="h-7 min-w-0 flex-1"
              value={row.to}
              list={listId}
              spellCheck={false}
              autoComplete="off"
              placeholder={t('fleet.tabRoutes.toPlaceholder', 'http://localhost:8080')}
              aria-label={t('fleet.tabRoutes.toLabel', 'Go to')}
              onChange={(event) => update(row.key, { to: event.target.value })}
            />
            <Button
              type="button"
              variant="ghost-muted"
              size="icon-xs"
              aria-label={t('fleet.tabRoutes.remove', 'Remove switch')}
              onClick={() =>
                setRows((current) =>
                  current.length > 1 ? current.filter((other) => other.key !== row.key) : toRows([])
                )
              }
            >
              <X />
            </Button>
          </div>
        ))}
        {valid ? null : (
          <p className="text-[12px] text-status-warning-text">
            {t(
              'fleet.tabRoutes.problem',
              'Each side needs an http or https address without ? or #, and the two must differ.'
            )}
          </p>
        )}
        <Button
          type="button"
          variant="ghost-muted"
          size="xs"
          className="self-start"
          disabled={rows.length >= MAX_API_ROUTES}
          onClick={() => setRows((current) => [...current, ...toRows([])])}
        >
          <Plus />
          {t('fleet.tabRoutes.add', 'Add switch')}
        </Button>
      </div>
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={closeTabApiRoutes}>
          {t('fleet.tabRoutes.cancel', 'Cancel')}
        </Button>
        <Button type="submit" disabled={!valid || saving}>
          {t('fleet.tabRoutes.save', 'Save')}
        </Button>
      </DialogFooter>
    </form>
  )
}

/** Mounted with the tab's address-bar chips, as the page menu closes when its item is picked. */
export function TabApiRoutesDialog({
  browserPageId
}: {
  browserPageId: string
}): React.JSX.Element {
  const t = useTranslate()
  const open = useRoutesPrompt((state) => state.browserPageId === browserPageId)
  return (
    <Dialog open={open} onOpenChange={(next) => !next && closeTabApiRoutes()}>
      <DialogContent className="sm:max-w-xl" data-forca-tab-routes-dialog="">
        <DialogHeader>
          <DialogTitle>{t('fleet.tabRoutes.title', 'Switch API for this tab')}</DialogTitle>
          <DialogDescription>
            {t(
              'fleet.tabRoutes.body',
              'Requests from this tab to the first address go to the second, path and query kept. The page still sees its own addresses. The new server must allow the page’s origin (CORS).'
            )}
          </DialogDescription>
        </DialogHeader>
        {open ? <RoutesForm browserPageId={browserPageId} /> : null}
      </DialogContent>
    </Dialog>
  )
}
