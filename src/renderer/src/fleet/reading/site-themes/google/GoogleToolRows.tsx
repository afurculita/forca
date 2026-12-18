// Forca fork: the Google Search tools' switches in "Aa" (fleet/plans/essential-sites.md, step 3),
// and the sites you hid, each with a way back.
import { useTranslate } from '@/i18n/use-translate'
import { Switch } from '@/components/ui/switch'
import type { SiteLook } from '../site-look'
import { GOOGLE_TOOL_DEFAULTS, GOOGLE_TOOLS, type GoogleTool } from './google-guest-types'
import { hiddenSiteList, useGoogleHiddenSites } from './google-hidden-sites'

export function GoogleToolRows({
  look,
  set
}: {
  look: SiteLook
  set: (patch: Partial<SiteLook>) => void
}): React.JSX.Element {
  const t = useTranslate()
  const sites = hiddenSiteList(useGoogleHiddenSites((state) => state.sites))
  const unhide = useGoogleHiddenSites((state) => state.unhide)
  const labels: Record<GoogleTool, string> = {
    keys: t('fleet.siteTheme.google.toolKeys', 'Keys (j, k, Enter, ⌘Enter, x, space)'),
    hideSites: t('fleet.siteTheme.google.toolHideSites', 'Hide sites from results'),
    peek: t('fleet.siteTheme.google.toolPeek', 'Peek at a result beside the results')
  }
  return (
    <div className="flex flex-col gap-1.5 border-t border-border/60 pt-2" data-google-tools="">
      <div className="text-xs font-medium text-muted-foreground">
        {t('fleet.siteTheme.google.tools', 'Google Search tools')}
      </div>
      {GOOGLE_TOOLS.map((tool) => (
        <label key={tool} className="flex items-center justify-between gap-3 text-xs">
          <span>{labels[tool]}</span>
          <Switch
            size="compact"
            data-google-tool={tool}
            checked={look.extras[tool] ?? GOOGLE_TOOL_DEFAULTS[tool]}
            onCheckedChange={(on) => set({ extras: { ...look.extras, [tool]: on } })}
          />
        </label>
      ))}
      {sites.length > 0 ? (
        <div className="flex flex-col gap-1 pt-1" data-google-hidden-sites="">
          <div className="text-xs text-muted-foreground">
            {t('fleet.siteTheme.google.hiddenSites', 'Hidden sites')}
          </div>
          {sites.map((site) => (
            <div key={site} className="flex items-center justify-between gap-3 text-xs">
              <span className="truncate">{site}</span>
              <button
                type="button"
                data-google-unhide={site}
                onClick={() => unhide(site)}
                className="text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
              >
                {t('fleet.siteTheme.google.unhide', 'Show again')}
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}
