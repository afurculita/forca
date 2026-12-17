// Forca fork: the shield in the address bar (fleet/plans/adblock.md, step 3). It shows how many ads
// and trackers this page had blocked, and turns blocking off or on for the site.
import { useEffect, useState } from 'react'
import { MousePointerClick, Shield, ShieldOff } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  registeredWebContentsIds,
  webviewRegistry
} from '@/components/browser-pane/host-guest/webview-registry'
import { adblockHostOf } from '../../../../shared/fleet/adblock/adblock-types'
import {
  adblockOffSiteForPage,
  askAdblockCount,
  listenToAdblock,
  setAdblockSite,
  useAdblock
} from './adblock-store'
import { blockElementOnPage } from './block-element'

export function openAdblockSettings(): void {
  appStoreActions.openSettingsTarget({ pane: 'browser', repoId: null, sectionId: 'adblock' })
  appStoreActions.openSettingsPage()
}

const GUEST_LOOKUP_FIRST_MS = 250
const GUEST_LOOKUP_MAX_MS = 4000
const GUEST_LOOKUP_GIVE_UP_MS = 60_000

/** Shows a count up to 99, then "99+". */
function shortCount(count: number): string {
  return count > 99 ? '99+' : String(count)
}

/**
 * The page's guest id. The registry is a plain map the page fills after this button first draws, so
 * it is looked up again on each new address and, until found, after a quarter second, then less
 * often (doubling up to every few seconds), and not at all after a minute.
 */
function useGuestId(browserPageId: string, url: string): number | undefined {
  const [id, setId] = useState(() => registeredWebContentsIds.get(browserPageId))
  useEffect(() => {
    const read = (): boolean => {
      const found = registeredWebContentsIds.get(browserPageId)
      setId(found)
      return found !== undefined
    }
    if (read()) {
      return
    }
    let timer: ReturnType<typeof setTimeout> | undefined
    let delay = GUEST_LOOKUP_FIRST_MS
    let waited = 0
    const lookLater = (): void => {
      timer = setTimeout(() => {
        waited += delay
        delay = Math.min(delay * 2, GUEST_LOOKUP_MAX_MS)
        if (!read() && waited < GUEST_LOOKUP_GIVE_UP_MS) {
          lookLater()
        }
      }, delay)
    }
    lookLater()
    return () => clearTimeout(timer)
  }, [browserPageId, url])
  return id
}

export function AdblockShieldButton({
  browserPageId,
  url
}: {
  browserPageId: string
  url: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const state = useAdblock((s) => s.state)
  const webContentsId = useGuestId(browserPageId, url)
  const count = useAdblock((s) =>
    webContentsId === undefined ? 0 : (s.counts[webContentsId] ?? 0)
  )
  useEffect(() => listenToAdblock(), [])
  useEffect(() => {
    if (webContentsId !== undefined) {
      void askAdblockCount(webContentsId)
    }
  }, [webContentsId, url])
  const host = adblockHostOf(url)
  if (!host || !state?.available) {
    return null
  }
  const levelOff = state.settings.level === 'off'
  const siteOff = adblockOffSiteForPage(state, url) !== null
  const blocking = !levelOff && !siteOff
  const site = host.replace(/^www\./, '')
  const label = blocking
    ? t('fleet.adblock.shieldLabel', 'Ads and trackers: {{count}} blocked', { count })
    : t('fleet.adblock.shieldOffLabel', 'Ad blocking is off for this site')

  const toggleSite = (on: boolean): void => {
    void setAdblockSite(url, on).then(() => webviewRegistry.get(browserPageId)?.reload())
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          size="xs"
          variant="muted-field-icon"
          data-adblock-shield={blocking ? 'on' : 'off'}
          aria-label={label}
          title={label}
          className="relative"
        >
          {blocking ? <Shield className="size-3.5" /> : <ShieldOff className="size-3.5" />}
          {blocking && count > 0 ? (
            <span
              data-adblock-count={count}
              className="pointer-events-none absolute -right-1 -top-0.5 min-w-3.5 rounded-full bg-primary px-0.5 text-center text-[9px] font-medium leading-3.5 text-primary-foreground"
            >
              {shortCount(count)}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-3 p-3" data-adblock-panel="">
        <div className="space-y-0.5">
          <div className="text-sm font-medium">{t('fleet.adblock.title', 'Ads and trackers')}</div>
          <div className="text-xs text-muted-foreground" data-adblock-summary="">
            {levelOff
              ? t('fleet.adblock.levelOff', 'Blocking is off everywhere. Turn it on in Settings.')
              : siteOff
                ? t('fleet.adblock.siteOff', 'Not blocked on {{site}}.', { site })
                : t('fleet.adblock.blockedCount', '{{count}} blocked on this page.', { count })}
          </div>
        </div>
        {levelOff ? null : (
          <label className="flex cursor-pointer items-center justify-between gap-4">
            <span className="min-w-0 truncate text-xs" title={site}>
              {t('fleet.adblock.blockOnSite', 'Block on {{site}}', { site })}
            </span>
            <Switch
              size="compact"
              data-adblock-site-switch=""
              checked={!siteOff}
              onCheckedChange={toggleSite}
            />
          </label>
        )}
        {blocking ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="w-full"
            data-adblock-pick=""
            onClick={() => {
              setOpen(false)
              void blockElementOnPage(browserPageId)
            }}
          >
            <MousePointerClick className="size-3.5" />
            {t('fleet.adblock.blockElement', 'Block an element')}
          </Button>
        ) : null}
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-muted-foreground">
            {t('fleet.adblock.reloads', 'Changing it reloads the page.')}
          </span>
          <Button
            type="button"
            size="xs"
            variant="ghost-muted"
            onClick={() => {
              setOpen(false)
              openAdblockSettings()
            }}
          >
            {t('fleet.adblock.openSettings', 'Settings')}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
