import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { create } from 'zustand'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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
import type { FleetTabNetwork } from '../../../../../shared/fleet/tab-network'
import {
  MAX_TAB_HEADERS,
  headerProblem,
  headersOriginOf,
  type TabHeader
} from '../../../../../shared/fleet/tab-network-headers'
import { setTabNetwork, useTabNetwork } from './tab-network-store'

// Forca fork (LOCAL-276): extra request headers for one tab, plus its cache and service worker
// switches. Headers go only to the page's own site unless the person says otherwise.

const useHeadersPrompt = create<{ browserPageId: string | null }>(() => ({ browserPageId: null }))

export function openTabHeaders(browserPageId: string): void {
  useHeadersPrompt.setState({ browserPageId })
}

function closeTabHeaders(): void {
  useHeadersPrompt.setState({ browserPageId: null })
}

type Row = TabHeader & { key: number }

let nextRowKey = 1

function toRows(headers: readonly TabHeader[]): Row[] {
  const rows = headers.map((header) => ({ ...header, key: nextRowKey++ }))
  return rows.length > 0 ? rows : [{ name: '', value: '', key: nextRowKey++ }]
}

function HeadersForm({
  browserPageId,
  url,
  settings
}: {
  browserPageId: string
  url: string
  settings: FleetTabNetwork
}): React.JSX.Element {
  const t = useTranslate()
  const pageOrigin = headersOriginOf(url)
  const [rows, setRows] = useState(() => toRows(settings.headers))
  const [everywhere, setEverywhere] = useState(
    settings.headers.length > 0 && settings.headersOrigin === null
  )
  const [disableCache, setDisableCache] = useState(settings.disableCache)
  const [bypassServiceWorker, setBypassServiceWorker] = useState(settings.bypassServiceWorker)
  const [saving, setSaving] = useState(false)
  const filled = rows.filter((row) => row.name.trim() !== '' || row.value.trim() !== '')
  const problems = filled.map((row) => headerProblem(row))
  // The site open now; an old site the headers were set on is the fallback.
  const origin = everywhere ? null : (pageOrigin ?? settings.headersOrigin)
  const valid = problems.every((problem) => problem === null) && (everywhere || origin !== null)
  const update = (key: number, change: Partial<TabHeader>): void =>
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
          headers: filled.map((row) => ({ name: row.name.trim(), value: row.value.trim() })),
          headersOrigin: filled.length > 0 ? origin : null,
          disableCache,
          bypassServiceWorker
        }).then((saved) => {
          setSaving(false)
          if (saved) {
            closeTabHeaders()
          }
        })
      }}
    >
      <div className="flex flex-col gap-1.5">
        {rows.map((row, index) => (
          <div key={row.key} className="flex items-center gap-1.5" data-forca-tab-header-row="">
            <Input
              variant="code"
              className="h-7 w-40"
              value={row.name}
              autoFocus={index === 0}
              spellCheck={false}
              autoComplete="off"
              placeholder={t('fleet.tabHeaders.namePlaceholder', 'X-Debug')}
              aria-label={t('fleet.tabHeaders.nameLabel', 'Header name')}
              aria-invalid={headerProblem(row) !== null && row.name.trim() !== ''}
              onChange={(event) => update(row.key, { name: event.target.value })}
            />
            <Input
              variant="code"
              className="h-7 min-w-0 flex-1"
              value={row.value}
              spellCheck={false}
              autoComplete="off"
              placeholder={t('fleet.tabHeaders.valuePlaceholder', 'Value')}
              aria-label={t('fleet.tabHeaders.valueLabel', 'Header value')}
              onChange={(event) => update(row.key, { value: event.target.value })}
            />
            <Button
              type="button"
              variant="ghost-muted"
              size="icon-xs"
              aria-label={t('fleet.tabHeaders.remove', 'Remove header')}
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
        {problems.some((problem) => problem !== null) ? (
          <p className="text-[12px] text-status-warning-text">
            {t(
              'fleet.tabHeaders.problem',
              'A name may hold only letters, digits and - _ . characters, and Host or Content-Length cannot be set.'
            )}
          </p>
        ) : null}
        <Button
          type="button"
          variant="ghost-muted"
          size="xs"
          className="self-start"
          disabled={rows.length >= MAX_TAB_HEADERS}
          onClick={() => setRows((current) => [...current, ...toRows([])])}
        >
          <Plus />
          {t('fleet.tabHeaders.add', 'Add header')}
        </Button>
      </div>
      <label className="flex items-start gap-2 text-[13px]">
        <Checkbox
          className="mt-0.5"
          checked={everywhere}
          data-forca-tab-headers-everywhere=""
          onCheckedChange={(value) => setEverywhere(value === true)}
        />
        <span>
          {t('fleet.tabHeaders.everywhere', 'Also send them to other sites')}
          <span className="block text-[12px] text-muted-foreground">
            {origin
              ? t('fleet.tabHeaders.onlyTo', 'Now sent only to {{origin}}.', { origin })
              : t(
                  'fleet.tabHeaders.everywhereHint',
                  'Every server this tab calls gets them, ads and analytics too.'
                )}
          </span>
        </span>
      </label>
      <label className="flex items-center gap-2 text-[13px]">
        <Checkbox
          checked={disableCache}
          data-forca-tab-disable-cache=""
          onCheckedChange={(value) => setDisableCache(value === true)}
        />
        {t('fleet.tabHeaders.disableCache', 'Disable cache')}
      </label>
      <label className="flex items-center gap-2 text-[13px]">
        <Checkbox
          checked={bypassServiceWorker}
          data-forca-tab-bypass-sw=""
          onCheckedChange={(value) => setBypassServiceWorker(value === true)}
        />
        {t('fleet.tabHeaders.bypassServiceWorker', 'Bypass the service worker')}
      </label>
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={closeTabHeaders}>
          {t('fleet.tabHeaders.cancel', 'Cancel')}
        </Button>
        <Button type="submit" disabled={!valid || saving}>
          {t('fleet.tabHeaders.save', 'Save')}
        </Button>
      </DialogFooter>
    </form>
  )
}

/** Mounted with the tab's address-bar chips, as the page menu closes when its item is picked. */
export function TabHeadersDialog({
  browserPageId,
  url
}: {
  browserPageId: string
  url: string
}): React.JSX.Element {
  const t = useTranslate()
  const open = useHeadersPrompt((state) => state.browserPageId === browserPageId)
  const settings = useTabNetwork(browserPageId)
  return (
    <Dialog open={open} onOpenChange={(next) => !next && closeTabHeaders()}>
      <DialogContent className="sm:max-w-lg" data-forca-tab-headers-dialog="">
        <DialogHeader>
          <DialogTitle>{t('fleet.tabHeaders.title', 'Headers and flags for this tab')}</DialogTitle>
          <DialogDescription>
            {t(
              'fleet.tabHeaders.body',
              'Added to this tab’s requests only, for example a feature flag or Authorization. Values stay in memory and are gone when Forca quits.'
            )}
          </DialogDescription>
        </DialogHeader>
        {open ? <HeadersForm browserPageId={browserPageId} url={url} settings={settings} /> : null}
      </DialogContent>
    </Dialog>
  )
}
