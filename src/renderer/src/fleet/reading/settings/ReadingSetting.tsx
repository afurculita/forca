import React from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { SettingsGroup } from '@/components/settings/section-layout/SettingsGroup'
import { SearchableSetting } from '@/components/settings/section-layout/SearchableSetting'
import {
  SettingsRow,
  SettingsSwitchRow
} from '@/components/settings/form-controls/SettingsFormControls'
import { matchesSettingsSearch } from '@/components/settings/search/settings-search'
import type { ReadingShape } from '../../../../../shared/fleet/reading/reading-plan'
import { useReadingPrefs } from '../reading-prefs'
import { dropAllReadingSites, dropReadingSite, useReadingSites } from '../reading-site-memory'
import type { ReadingSite, SiteMode } from '../reading-sites'
import { Segments } from '../ReadingLookControls'
import { pickSiteMode, siteModeOf } from '../site-themes/site-theme-state'
import { getReadingSettingsEntriesByKey, getReadingSettingsTitle } from './reading-settings-search'

function shapeLabel(t: Translate, shape: ReadingShape): string {
  const labels: Record<ReadingShape, string> = {
    article: t('fleet.reading.shapeArticle', 'Article'),
    docs: t('fleet.reading.shapeDocs', 'Docs'),
    thread: t('fleet.reading.shapeThread', 'Thread'),
    howto: t('fleet.reading.shapeHowto', 'How-to'),
    product: t('fleet.reading.shapeProduct', 'Product'),
    paper: t('fleet.reading.shapePaper', 'Paper'),
    news: t('fleet.reading.shapeNews', 'News'),
    wiki: t('fleet.reading.shapeWiki', 'Wiki'),
    plain: t('fleet.reading.shapePlain', 'Plain')
  }
  return labels[shape]
}

/** What else the memory keeps for a site, in words; how it shows is the picker beside it. */
function siteDetail(t: Translate, site: ReadingSite): string {
  const parts = [
    site.shape
      ? t('fleet.reading.settings.siteShape', 'Shown as {{shape}}', {
          shape: shapeLabel(t, site.shape)
        })
      : '',
    site.look ? t('fleet.reading.settings.siteLook', 'Own look') : ''
  ]
  return parts.filter(Boolean).join(' · ')
}

function SitesList(): React.JSX.Element {
  const t = useTranslate()
  const sites = useReadingSites((s) => s.sites)
  // The same three ways to show a site as "Aa" in the address bar (LOCAL-342).
  const modes: { value: SiteMode; label: string }[] = [
    { value: 'original', label: t('fleet.siteTheme.original', 'Original') },
    { value: 'theme', label: t('fleet.siteTheme.theme', 'Theme') },
    { value: 'reader', label: t('fleet.siteTheme.reader', 'Reading view') }
  ]
  const rows = Object.entries(sites).sort(([, a], [, b]) => b.at - a.at)
  if (rows.length === 0) {
    return (
      <p data-reading-sites-empty="" className="text-xs text-muted-foreground">
        {t(
          'fleet.reading.settings.sitesEmpty',
          'None yet. A site is kept when you follow its links in the reading view or pick “Show as”.'
        )}
      </p>
    )
  }
  return (
    <div className="scrollbar-sleek max-h-72 divide-y divide-border overflow-y-auto rounded-md border border-border">
      {rows.map(([host, site]) => (
        <div
          key={host}
          data-reading-site-row={host}
          className="flex items-center justify-between gap-3 px-3 py-2"
        >
          <div className="min-w-0">
            <div className="truncate text-sm">{host}</div>
            <div className="truncate text-xs text-muted-foreground">{siteDetail(t, site)}</div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <div data-reading-site-mode={host} className="w-64 whitespace-nowrap">
              <Segments
                name={`site-mode-${host}`}
                value={siteModeOf(host, site)}
                options={modes}
                onChange={(mode) => pickSiteMode(host, mode)}
                fill
              />
            </div>
            <Button
              type="button"
              size="xs"
              variant="ghost-muted"
              data-reading-site-forget={host}
              aria-label={t('fleet.reading.settings.forgetSite', 'Forget {{site}}', { site: host })}
              onClick={() => dropReadingSite(host)}
            >
              {t('fleet.reading.settings.forget', 'Forget')}
            </Button>
          </div>
        </div>
      ))}
    </div>
  )
}

/** Forca fork: the Reading view group in Settings › Browser (fleet/plans/reading-mode.md, step 4). */
export function ReadingSetting(): React.JSX.Element | null {
  const t = useTranslate()
  const query = useAppStoreKey('settingsSearchQuery')
  const enabled = useReadingPrefs((s) => s.enabled)
  const shaping = useReadingPrefs((s) => s.shaping)
  const wikiPeeks = useReadingPrefs((s) => s.wikiPeeks)
  const readNext = useReadingPrefs((s) => s.readNext)
  const themes = useReadingPrefs((s) => s.themes)
  const setPrefs = useReadingPrefs((s) => s.setPrefs)
  const siteCount = useReadingSites((s) => Object.keys(s.sites).length)
  const entries = getReadingSettingsEntriesByKey()
  const title = getReadingSettingsTitle(t)
  const showAll = matchesSettingsSearch(query, [{ title }])
  if (!showAll && !matchesSettingsSearch(query, Object.values(entries))) {
    return null
  }
  const row = (key: keyof typeof entries, child: React.ReactNode): React.JSX.Element => (
    <SearchableSetting
      {...entries[key]}
      id={entries[key].targetSectionId}
      forceVisible={showAll}
      className="max-w-none"
    >
      {child}
    </SearchableSetting>
  )
  // Mounted after the Browser page's own groups, so it keeps their spacing.
  return (
    <div className="mt-10">
      <SettingsGroup id="reading-view" title={title}>
        {row(
          'enabled',
          <SettingsSwitchRow
            label={entries.enabled.title}
            description={entries.enabled.description}
            checked={enabled}
            onChange={() => setPrefs({ enabled: !enabled })}
          />
        )}
        {row(
          'shaping',
          <SettingsSwitchRow
            label={entries.shaping.title}
            description={entries.shaping.description}
            checked={shaping}
            disabled={!enabled}
            onChange={() => setPrefs({ shaping: !shaping })}
          />
        )}
        {row(
          'wikiPeeks',
          <SettingsSwitchRow
            label={entries.wikiPeeks.title}
            description={entries.wikiPeeks.description}
            checked={wikiPeeks}
            disabled={!enabled}
            onChange={() => setPrefs({ wikiPeeks: !wikiPeeks })}
          />
        )}
        {row(
          'readNext',
          <SettingsSwitchRow
            label={entries.readNext.title}
            description={entries.readNext.description}
            checked={readNext}
            disabled={!enabled}
            onChange={() => setPrefs({ readNext: !readNext })}
          />
        )}
        {row(
          'themes',
          <SettingsSwitchRow
            label={entries.themes.title}
            description={entries.themes.description}
            checked={themes}
            onChange={() => setPrefs({ themes: !themes })}
          />
        )}
        {row(
          'sites',
          <div className="space-y-2">
            <SettingsRow
              label={entries.sites.title}
              description={entries.sites.description}
              control={
                siteCount > 0 ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    data-reading-sites-clear=""
                    onClick={dropAllReadingSites}
                  >
                    {t('fleet.reading.settings.forgetAll', 'Forget all')}
                  </Button>
                ) : null
              }
            />
            <SitesList />
          </div>
        )}
      </SettingsGroup>
    </div>
  )
}
