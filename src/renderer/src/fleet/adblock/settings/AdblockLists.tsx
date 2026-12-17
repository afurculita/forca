// Forca fork: the filter lists, your lists and My filters in Settings › Browser › Ad blocking.
import { useState } from 'react'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  ADBLOCK_CUSTOM_LISTS_MAX,
  type AdblockListGroup,
  type AdblockListView,
  type AdblockState
} from '../../../../../shared/fleet/adblock/adblock-types'
import { updateAdblock, updateAdblockListsNow } from '../adblock-store'

function groupTitle(t: Translate, group: AdblockListGroup): string {
  const titles: Record<AdblockListGroup, string> = {
    core: t('fleet.adblock.settings.groupCore', 'Ads and trackers'),
    cookies: t('fleet.adblock.settings.groupCookies', 'Cookie notices'),
    annoyances: t('fleet.adblock.settings.groupAnnoyances', 'Annoyances'),
    regional: t('fleet.adblock.settings.groupRegional', 'Regional'),
    other: t('fleet.adblock.settings.groupOther', 'Other')
  }
  return titles[group]
}

/** Turning a list on or off, kept as a change from what Brave turns on by itself. */
function toggleList(state: AdblockState, list: AdblockListView, on: boolean): void {
  const { extraLists, offLists } = state.settings
  const without = (ids: string[]): string[] => ids.filter((id) => id !== list.uuid)
  void updateAdblock(
    list.byDefault
      ? { offLists: on ? without(offLists) : [...without(offLists), list.uuid] }
      : { extraLists: on ? [...without(extraLists), list.uuid] : without(extraLists) }
  )
}

function ListRows({ state, lists }: { state: AdblockState; lists: AdblockListView[] }) {
  return (
    <div className="divide-y divide-border rounded-md border border-border">
      {lists.map((list) => (
        <label
          key={list.uuid}
          data-adblock-list={list.uuid}
          className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2"
        >
          <span className="min-w-0">
            <span className="block truncate text-sm">{list.title}</span>
            {list.desc ? (
              <span className="block truncate text-xs text-muted-foreground" title={list.desc}>
                {list.desc}
              </span>
            ) : null}
          </span>
          <Switch
            size="compact"
            checked={list.on}
            onCheckedChange={(on) => toggleList(state, list, on)}
          />
        </label>
      ))}
    </div>
  )
}

function updatedText(t: Translate, state: AdblockState): string {
  if (state.updating) {
    return t('fleet.adblock.settings.updating', 'Updating the lists…')
  }
  if (!state.updatedAt) {
    return t('fleet.adblock.settings.neverUpdated', 'The lists have not been downloaded yet.')
  }
  return t('fleet.adblock.settings.updated', 'Updated {{when}} · {{rules}} rules', {
    when: new Date(state.updatedAt).toLocaleString(),
    rules: state.ruleCount.toLocaleString()
  })
}

export function AdblockListSection({ state }: { state: AdblockState }): React.JSX.Element {
  const t = useTranslate()
  const groups: AdblockListGroup[] = ['core', 'annoyances', 'regional', 'other']
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground" data-adblock-updated="">
          {updatedText(t, state)}
          {state.error ? <span className="block text-destructive">{state.error}</span> : null}
        </span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={state.updating}
          data-adblock-update-now=""
          onClick={() => void updateAdblockListsNow()}
        >
          {t('fleet.adblock.settings.updateNow', 'Update now')}
        </Button>
      </div>
      {groups.map((group) => {
        const lists = state.lists.filter((list) => list.group === group)
        if (lists.length === 0) {
          return null
        }
        // Long groups start folded, with the lists that are on said in the summary.
        const folded = group === 'regional' || group === 'other'
        const title = groupTitle(t, group)
        return folded ? (
          <details key={group} className="space-y-2">
            <summary className="cursor-pointer text-xs font-medium text-muted-foreground">
              {title} ({lists.filter((list) => list.on).length}/{lists.length})
            </summary>
            <ListRows state={state} lists={lists} />
          </details>
        ) : (
          <div key={group} className="space-y-2">
            <div className="text-xs font-medium text-muted-foreground">{title}</div>
            <ListRows state={state} lists={lists} />
          </div>
        )
      })}
    </div>
  )
}

/** Keyed by the saved text, so a rule Block an element adds shows here at once. */
function MyFiltersEditor({ saved }: { saved: string }): React.JSX.Element {
  const t = useTranslate()
  const [filters, setFilters] = useState(saved)
  return (
    <div className="space-y-2">
      <div className="text-xs font-medium text-muted-foreground">
        {t('fleet.adblock.settings.myFilters', 'My filters')}
      </div>
      <Textarea
        value={filters}
        rows={5}
        spellCheck={false}
        data-adblock-my-filters=""
        className="font-mono text-xs"
        placeholder={'||ads.example.com^\nexample.com##.sponsored'}
        onChange={(event) => setFilters(event.target.value)}
      />
      <div className="flex justify-end">
        <Button
          type="button"
          size="sm"
          variant="outline"
          data-adblock-my-filters-save=""
          disabled={filters === saved}
          onClick={() => void updateAdblock({ myFilters: filters })}
        >
          {t('fleet.adblock.settings.saveFilters', 'Save filters')}
        </Button>
      </div>
    </div>
  )
}

export function AdblockCustomSection({ state }: { state: AdblockState }): React.JSX.Element {
  const t = useTranslate()
  const [address, setAddress] = useState('')
  const urls = state.settings.customListUrls
  const validAddress = /^https?:\/\/\S+$/i.test(address.trim())
  const addList = (): void => {
    if (validAddress && !urls.includes(address.trim())) {
      void updateAdblock({ customListUrls: [...urls, address.trim()] })
    }
    setAddress('')
  }
  return (
    <div className="space-y-3">
      {urls.length > 0 ? (
        <div className="divide-y divide-border rounded-md border border-border">
          {urls.map((url) => (
            <div key={url} className="flex items-center justify-between gap-3 px-3 py-2">
              <span className="min-w-0 truncate text-sm" title={url}>
                {url}
              </span>
              <Button
                type="button"
                size="xs"
                variant="ghost-muted"
                onClick={() =>
                  void updateAdblock({ customListUrls: urls.filter((item) => item !== url) })
                }
              >
                {t('fleet.adblock.settings.remove', 'Remove')}
              </Button>
            </div>
          ))}
        </div>
      ) : null}
      {urls.length < ADBLOCK_CUSTOM_LISTS_MAX ? (
        <div className="flex gap-2">
          <Input
            value={address}
            data-adblock-list-address=""
            placeholder={t('fleet.adblock.settings.listAddress', 'Filter list address (https://…)')}
            onChange={(event) => setAddress(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                addList()
              }
            }}
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!validAddress}
            onClick={addList}
          >
            {t('fleet.adblock.settings.addList', 'Add')}
          </Button>
        </div>
      ) : null}
      <MyFiltersEditor key={state.settings.myFilters} saved={state.settings.myFilters} />
    </div>
  )
}
