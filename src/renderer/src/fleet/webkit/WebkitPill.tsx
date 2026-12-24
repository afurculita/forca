// Forca fork: the "Safari" pill in the address bar of a WebKit tab (fleet/plans/essential-sites.md,
// step 9, pick 2 A). Its menu says why reading view, themes, Ask and agents are missing here.
import React, { useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { webkitRuleSite } from '../../../../shared/fleet/webkit/webkit-tabs'
import { sendSiteToChromium, useWebkitTabs } from './webkit-tab-store'
import { openInChromium } from './webkit-tab-actions'

export function WebkitPill({ browserPageId }: { browserPageId: string }): React.JSX.Element | null {
  const t = useTranslate()
  const tab = useWebkitTabs((state) => state.tabs[browserPageId])
  const [open, setOpen] = useState(false)
  if (!tab) {
    return null
  }
  const site = webkitRuleSite(tab.state?.url || tab.reportedUrl)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          size="xs"
          variant="muted-field-icon"
          data-webkit-pill=""
          className="w-auto px-1.5 text-[11px] font-medium"
          title={t('fleet.webkit.pillLabel', "This tab uses Safari's engine")}
        >
          {t('fleet.webkit.pill', 'Safari')}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-3 p-3" data-webkit-panel="">
        <div className="space-y-1">
          <div className="text-sm font-medium">
            {t('fleet.webkit.panelTitle', 'Plays protected video (FairPlay)')}
          </div>
          <div className="text-xs text-muted-foreground">
            {t(
              'fleet.webkit.panelBody',
              "This tab uses Safari's engine, with its own sign-ins. Reading view, site themes, Ask and agents don't work here."
            )}
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            data-webkit-open-chromium=""
            onClick={() => {
              setOpen(false)
              openInChromium(browserPageId)
            }}
          >
            {t('fleet.webkit.openInChromium', 'Open in Chromium')}
          </Button>
          {site ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              data-webkit-always-chromium={site}
              onClick={() => {
                setOpen(false)
                sendSiteToChromium(site)
                openInChromium(browserPageId)
              }}
            >
              {t('fleet.webkit.alwaysChromium', 'Always open {{site}} in Chromium', { site })}
            </Button>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  )
}
