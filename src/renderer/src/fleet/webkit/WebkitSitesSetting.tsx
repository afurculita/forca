// Forca fork: Settings › Browser › Streaming sites (fleet/plans/essential-sites.md, step 9e): the
// sites that open in Safari's engine, and the ones sent back to Chromium.
import React, { useEffect, useState } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { SettingsGroup } from '@/components/settings/section-layout/SettingsGroup'
import { matchesSettingsSearch } from '@/components/settings/search/settings-search'
import { FIXED_WEBKIT_SITES } from '../../../../shared/fleet/webkit/webkit-tabs'
import { forgetWebkitSite } from './webkit-tab-store'
import { webkitAvailable } from './webkit-tab-actions'

type Row = { site: string; kind: 'fixed' | 'moved' | 'chromium' }

export function WebkitSitesSetting(): React.JSX.Element | null {
  const t = useTranslate()
  const query = useAppStoreKey('settingsSearchQuery')
  const rules = useAppStoreKey('settings', (settings) => settings?.webkitSites)
  const [available, setAvailable] = useState(false)
  useEffect(() => {
    void webkitAvailable().then(setAvailable)
  }, [])
  const title = t('fleet.webkit.settingsTitle', 'Streaming sites')
  const description = t(
    'fleet.webkit.settingsDescription',
    "These sites play protected video, so they open in Safari's engine, with their own sign-ins."
  )
  if (
    !available ||
    !matchesSettingsSearch(query, [
      { title, description, keywords: ['webkit', 'safari', 'drm', 'netflix', 'spotify'] }
    ])
  ) {
    return null
  }
  const chromium = rules?.chromium ?? []
  const rows: Row[] = [
    ...FIXED_WEBKIT_SITES.filter((site) => !chromium.includes(site)).map((site): Row => ({
      site,
      kind: 'fixed'
    })),
    ...(rules?.moved ?? []).map((site): Row => ({ site, kind: 'moved' })),
    ...chromium.map((site): Row => ({ site, kind: 'chromium' }))
  ]
  const note = (kind: Row['kind']): string =>
    kind === 'fixed'
      ? t('fleet.webkit.siteFixed', 'Built in')
      : kind === 'moved'
        ? t('fleet.webkit.siteMoved', 'Asked for protected video')
        : t('fleet.webkit.siteChromium', 'Opens in Chromium')
  return (
    <div className="mt-10">
      <SettingsGroup id="webkit-sites-group" title={title} description={description}>
        <div className="scrollbar-sleek max-h-72 divide-y divide-border overflow-y-auto rounded-md border border-border">
          {rows.map((row) => (
            <div
              key={`${row.kind}:${row.site}`}
              data-webkit-site-row={row.site}
              className="flex items-center justify-between gap-3 px-3 py-2"
            >
              <span className="truncate text-sm">{row.site}</span>
              <span className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">{note(row.kind)}</span>
                {row.kind === 'fixed' ? null : (
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost-muted"
                    data-webkit-site-remove={row.site}
                    onClick={() => forgetWebkitSite(row.site)}
                  >
                    {t('fleet.webkit.siteRemove', 'Remove')}
                  </Button>
                )}
              </span>
            </div>
          ))}
        </div>
      </SettingsGroup>
    </div>
  )
}
