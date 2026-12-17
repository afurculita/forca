// Forca fork: the Ad blocking group in Settings › Browser (fleet/plans/adblock.md, step 4).
import React, { useEffect } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { SettingsGroup } from '@/components/settings/section-layout/SettingsGroup'
import { SearchableSetting } from '@/components/settings/section-layout/SearchableSetting'
import {
  SettingsRow,
  SettingsSwitchRow
} from '@/components/settings/form-controls/SettingsFormControls'
import { matchesSettingsSearch } from '@/components/settings/search/settings-search'
import type { AdblockLevel, AdblockState } from '../../../../../shared/fleet/adblock/adblock-types'
import {
  adblockHideRules,
  withoutAdblockFilterLine
} from '../../../../../shared/fleet/adblock/adblock-filters'
import { listenToAdblock, updateAdblock, useAdblock } from '../adblock-store'
import { AdblockCustomSection, AdblockListSection } from './AdblockLists'
import { getAdblockSettingsEntriesByKey, getAdblockSettingsTitle } from './adblock-settings-search'

function SitesList({ state }: { state: AdblockState }): React.JSX.Element {
  const t = useTranslate()
  const sites = state.settings.offSites
  if (sites.length === 0) {
    return (
      <p data-adblock-sites-empty="" className="text-xs text-muted-foreground">
        {t('fleet.adblock.settings.sitesEmpty', 'None. Every site is blocked.')}
      </p>
    )
  }
  return (
    <div className="scrollbar-sleek max-h-60 divide-y divide-border overflow-y-auto rounded-md border border-border">
      {sites.map((site) => (
        <div
          key={site}
          data-adblock-site-row={site}
          className="flex items-center justify-between gap-3 px-3 py-2"
        >
          <span className="truncate text-sm">{site}</span>
          <Button
            type="button"
            size="xs"
            variant="ghost-muted"
            data-adblock-block-again={site}
            onClick={() => void updateAdblock({ offSites: sites.filter((item) => item !== site) })}
          >
            {t('fleet.adblock.settings.blockAgain', 'Block again')}
          </Button>
        </div>
      ))}
    </div>
  )
}

function HiddenList({ state }: { state: AdblockState }): React.JSX.Element {
  const t = useTranslate()
  const rules = adblockHideRules(state.settings.myFilters)
  if (rules.length === 0) {
    return (
      <p data-adblock-hidden-empty="" className="text-xs text-muted-foreground">
        {t(
          'fleet.adblock.settings.hiddenEmpty',
          'None yet. Open the shield in the address bar and pick Block an element.'
        )}
      </p>
    )
  }
  return (
    <div className="scrollbar-sleek max-h-60 divide-y divide-border overflow-y-auto rounded-md border border-border">
      {rules.map((rule) => (
        <div
          key={rule.line}
          data-adblock-hidden-row={rule.line}
          className="flex items-center justify-between gap-3 px-3 py-2"
        >
          <span className="min-w-0">
            <span className="block truncate text-sm">{rule.site}</span>
            <span
              className="block truncate font-mono text-xs text-muted-foreground"
              title={rule.selector}
            >
              {rule.selector}
            </span>
          </span>
          <Button
            type="button"
            size="xs"
            variant="ghost-muted"
            data-adblock-show-again={rule.line}
            onClick={() =>
              void updateAdblock({
                myFilters: withoutAdblockFilterLine(state.settings.myFilters, rule.line)
              })
            }
          >
            {t('fleet.adblock.settings.showAgain', 'Show again')}
          </Button>
        </div>
      ))}
    </div>
  )
}

export function AdblockSetting(): React.JSX.Element | null {
  const t = useTranslate()
  const query = useAppStoreKey('settingsSearchQuery')
  const state = useAdblock((s) => s.state)
  useEffect(() => listenToAdblock(), [])
  const entries = getAdblockSettingsEntriesByKey()
  const title = getAdblockSettingsTitle(t)
  const showAll = matchesSettingsSearch(query, [{ title }])
  if (!state?.available) {
    return null
  }
  if (!showAll && !matchesSettingsSearch(query, Object.values(entries))) {
    return null
  }
  const on = state.settings.level !== 'off'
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
  return (
    <div className="mt-10">
      <SettingsGroup id="adblock-group" title={title}>
        {row(
          'level',
          <SettingsRow
            label={entries.level.title}
            description={entries.level.description}
            control={
              <ToggleGroup
                type="single"
                variant="segmented-pill"
                value={state.settings.level}
                data-adblock-level={state.settings.level}
                onValueChange={(level: string) => {
                  if (level) {
                    void updateAdblock({ level: level as AdblockLevel })
                  }
                }}
              >
                <ToggleGroupItem value="off" data-adblock-level-option="off">
                  {t('fleet.adblock.settings.off', 'Off')}
                </ToggleGroupItem>
                <ToggleGroupItem value="standard" data-adblock-level-option="standard">
                  {t('fleet.adblock.settings.standard', 'Standard')}
                </ToggleGroupItem>
                <ToggleGroupItem value="aggressive" data-adblock-level-option="aggressive">
                  {t('fleet.adblock.settings.aggressive', 'Aggressive')}
                </ToggleGroupItem>
              </ToggleGroup>
            }
          />
        )}
        {row(
          'cookies',
          <SettingsSwitchRow
            label={entries.cookies.title}
            description={entries.cookies.description}
            checked={state.settings.cookieNotices}
            disabled={!on}
            onChange={() => void updateAdblock({ cookieNotices: !state.settings.cookieNotices })}
          />
        )}
        {row(
          'links',
          <SettingsSwitchRow
            label={entries.links.title}
            description={entries.links.description}
            checked={state.settings.cleanLinks}
            disabled={!on}
            onChange={() => void updateAdblock({ cleanLinks: !state.settings.cleanLinks })}
          />
        )}
        {row(
          'lists',
          <div className="space-y-2 py-3">
            <SettingsRow
              label={entries.lists.title}
              description={entries.lists.description}
              control={null}
            />
            <AdblockListSection state={state} />
          </div>
        )}
        {row(
          'custom',
          <div className="space-y-2 py-3">
            <SettingsRow
              label={entries.custom.title}
              description={entries.custom.description}
              control={null}
            />
            <AdblockCustomSection state={state} />
          </div>
        )}
        {row(
          'hidden',
          <div className="space-y-2 py-3">
            <SettingsRow
              label={entries.hidden.title}
              description={entries.hidden.description}
              control={null}
            />
            <HiddenList state={state} />
          </div>
        )}
        {row(
          'sites',
          <div className="space-y-2 py-3">
            <SettingsRow
              label={entries.sites.title}
              description={entries.sites.description}
              control={null}
            />
            <SitesList state={state} />
          </div>
        )}
      </SettingsGroup>
    </div>
  )
}
