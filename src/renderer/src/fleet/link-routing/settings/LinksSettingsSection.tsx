import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { SettingsSection } from '@/components/settings/section-layout/SettingsSection'
import { SettingsGroup } from '@/components/settings/section-layout/SettingsGroup'
import { SearchableSetting } from '@/components/settings/section-layout/SearchableSetting'
import {
  SettingsRow,
  SettingsSwitchRow
} from '@/components/settings/form-controls/SettingsFormControls'
import { SettingsSegmentedControl } from '@/components/settings/form-controls/SettingsSegmentedControl'
import { matchesSettingsSearch } from '@/components/settings/search/settings-search'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useLinkRouting, type SmartRoutes } from '../link-routing-store'
import { LinkAppsGroup } from './LinkAppsGroup'
import { openLinksPage } from '../links-page/links-page-open'
import {
  getLinksSettingsDescription,
  getLinksSettingsEntriesByKey,
  getLinksSettingsSearchEntries,
  getLinksSettingsTitle,
  LINKS_SETTINGS_SECTION_ID
} from './links-settings-search'

/**
 * Forca fork (fleet/plans/link-routing-next.md, step 4): Settings › Links keeps only real choices.
 * Rules, recent links and Try a link live on the Links page. Which links open in their apps, and
 * the clues Forca uses, fold away; a search opens them.
 */

function useSmartRows(): { key: keyof SmartRoutes; label: string; description: string }[] {
  const t = useTranslate()
  return [
    {
      key: 'openTab',
      label: t('fleet.linkRouting.smart.openTab', 'Tabs already open'),
      description: t(
        'fleet.linkRouting.smart.openTabDescription',
        'A link to a page you have open goes to that tab, not a copy.'
      )
    },
    {
      key: 'devServer',
      label: t('fleet.linkRouting.smart.devServer', 'Local dev servers'),
      description: t(
        'fleet.linkRouting.smart.devServerDescription',
        'A localhost link goes to the workspace whose terminal runs that server.'
      )
    },
    {
      key: 'agentLinks',
      label: t('fleet.linkRouting.smart.agentLinks', 'Links an agent printed'),
      description: t(
        'fleet.linkRouting.smart.agentLinksDescription',
        'A link an agent printed goes to the workspace where it printed it.'
      )
    },
    {
      key: 'forge',
      label: t('fleet.linkRouting.smart.forge', 'GitHub and GitLab'),
      description: t(
        'fleet.linkRouting.smart.forgeDescription',
        "A pull request, issue or branch link goes to the workspace it belongs to; any other link to your repo goes to the repo's space."
      )
    },
    {
      key: 'clean',
      label: t('fleet.linkRouting.smart.clean', 'Clean links'),
      description: t(
        'fleet.linkRouting.smart.cleanDescription',
        'Take links out of Outlook, Slack and Google "safe link" wrappers and drop tracking like utm_source, so the page and your rules see the real address.'
      )
    },
    {
      key: 'expand',
      label: t('fleet.linkRouting.smart.expand', 'Follow short links'),
      description: t(
        'fleet.linkRouting.smart.expandDescription',
        'Ask bit.ly, t.co and other shorteners where a link goes, without opening it, so it lands in the right space.'
      )
    },
    {
      key: 'sender',
      label: t('fleet.linkRouting.smart.sender', 'Which app sent it'),
      description: t(
        'fleet.linkRouting.smart.senderDescription',
        "Rules can match the app a link came from, like Slack or Mail. With Accessibility allowed for Forca's computer use, they can also match its window, like a Slack channel. Forca never asks for it here."
      )
    },
    {
      key: 'learn',
      label: t('fleet.linkRouting.smart.learn', 'Learn from my moves'),
      description: t(
        'fleet.linkRouting.smart.learnDescription',
        'After you move links of one team site or Slack channel to the same space twice, Forca learns a rule and tells you, with Undo. For a whole site or app, it asks first.'
      )
    },
    {
      key: 'profile',
      label: t('fleet.linkRouting.smart.profile', 'Open in the signed-in profile'),
      description: t(
        'fleet.linkRouting.smart.profileDescription',
        'When only one browser profile or container is signed in to a site, its links open there. Forca looks at cookies on this computer only.'
      )
    },
    {
      key: 'meetings',
      label: t('fleet.linkRouting.smart.meetings', 'Meetings open their project'),
      description: t(
        'fleet.linkRouting.smart.meetingsDescription',
        "When a Zoom or Meet call's calendar event names a project, that project opens too, with the event's notes doc. Uses the Google account connected in Settings."
      )
    },
    {
      key: 'signIn',
      label: t('fleet.linkRouting.smart.signIn', 'Sign-in links'),
      description: t(
        'fleet.linkRouting.smart.signInDescription',
        'A magic sign-in link or sign-in callback goes back to the workspace where you have that site open.'
      )
    },
    {
      key: 'tasks',
      label: t('fleet.linkRouting.smart.tasks', 'Task links'),
      description: t(
        'fleet.linkRouting.smart.tasksDescription',
        'A Linear, Asana, Jira or Forca task goes to the workspace linked to it.'
      )
    },
    {
      key: 'previews',
      label: t('fleet.linkRouting.smart.previews', 'Preview deploys'),
      description: t(
        'fleet.linkRouting.smart.previewsDescription',
        'A Vercel, Netlify or Cloudflare Pages preview goes to the workspace on its branch, or with its pull request linked.'
      )
    },
    {
      key: 'names',
      label: t('fleet.linkRouting.smart.names', 'Space names'),
      description: t(
        'fleet.linkRouting.smart.namesDescription',
        'When an unsure link’s Slack channel, page title or address names one of your spaces, Forca offers to move it there. It never moves it by itself.'
      )
    }
  ]
}

function FoldButton({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const t = useTranslate()
  return (
    <Button type="button" variant="ghost-muted" size="sm" aria-expanded={open} onClick={onToggle}>
      {open
        ? t('fleet.linkRouting.settings.hide', 'Hide')
        : t('fleet.linkRouting.settings.show', 'Show')}
      <ChevronDown className={open ? 'rotate-180' : undefined} />
    </Button>
  )
}

export function LinksSettingsSection(): React.JSX.Element {
  const t = useTranslate()
  const query = useAppStoreKey('settingsSearchQuery', (value) => value)
  const fallback = useLinkRouting((state) => state.fallback)
  const landing = useLinkRouting((state) => state.landing)
  const smart = useLinkRouting((state) => state.smart)
  const smartRows = useSmartRows()
  const [appsOpen, setAppsOpen] = useState(false)
  const [smartOpen, setSmartOpen] = useState(false)
  const entries = getLinksSettingsEntriesByKey()
  const title = getLinksSettingsTitle(t)
  const showAll = matchesSettingsSearch(query, [{ title }])
  const visible = (entry: { title: string; description?: string; keywords?: string[] }) =>
    showAll || matchesSettingsSearch(query, [entry])
  // A search shows folded groups open, so the match is in sight.
  const searching = query.trim() !== ''
  const store = useLinkRouting.getState
  return (
    <SettingsSection
      id={LINKS_SETTINGS_SECTION_ID}
      title={title}
      description={getLinksSettingsDescription(t)}
      searchEntries={getLinksSettingsSearchEntries(t)}
    >
      {visible(entries.page) ? (
        <SettingsGroup id={entries.page.targetSectionId}>
          <SearchableSetting {...entries.page} forceVisible={showAll} className="max-w-none">
            <SettingsRow
              label={entries.page.title}
              description={entries.page.description}
              control={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  data-testid="fleet-links-open-page"
                  onClick={openLinksPage}
                >
                  {t('fleet.linkRouting.settings.openPage', 'Open Links')}
                </Button>
              }
            />
          </SearchableSetting>
        </SettingsGroup>
      ) : null}
      {visible(entries.fallback) ? (
        <SettingsGroup id={entries.fallback.targetSectionId}>
          <SearchableSetting {...entries.fallback} forceVisible={showAll} className="max-w-none">
            <SettingsRow
              label={entries.fallback.title}
              description={entries.fallback.description}
              control={
                <SettingsSegmentedControl
                  size="sm"
                  ariaLabel={entries.fallback.title}
                  value={fallback}
                  onChange={(value) => store().setFallback(value)}
                  options={[
                    {
                      value: 'on-screen' as const,
                      label: t('fleet.linkRouting.fallback.onScreen', 'Workspace on screen')
                    },
                    {
                      value: 'unsorted' as const,
                      label: t('fleet.linkRouting.fallback.unsorted', 'Unsorted list')
                    },
                    {
                      value: 'link-window' as const,
                      label: t('fleet.linkRouting.fallback.linkWindow', 'Link window')
                    }
                  ]}
                />
              }
            />
          </SearchableSetting>
        </SettingsGroup>
      ) : null}
      {visible(entries.landing) || visible(entries.haiku) ? (
        <SettingsGroup id={entries.landing.targetSectionId}>
          {visible(entries.landing) ? (
            <SearchableSetting {...entries.landing} forceVisible={showAll} className="max-w-none">
              <SettingsSwitchRow
                label={entries.landing.title}
                description={entries.landing.description}
                checked={landing === 'quiet'}
                onChange={() => store().setLanding(landing === 'quiet' ? 'switch' : 'quiet')}
              />
            </SearchableSetting>
          ) : null}
          {visible(entries.haiku) ? (
            <SearchableSetting {...entries.haiku} forceVisible={showAll} className="max-w-none">
              <SettingsSwitchRow
                label={entries.haiku.title}
                description={entries.haiku.description}
                checked={smart.haiku}
                onChange={() => store().setSmart('haiku', !smart.haiku)}
              />
            </SearchableSetting>
          ) : null}
        </SettingsGroup>
      ) : null}
      {visible(entries.apps) ? (
        <LinkAppsGroup
          entry={entries.apps}
          open={appsOpen || searching}
          action={
            searching ? null : (
              <FoldButton open={appsOpen} onToggle={() => setAppsOpen(!appsOpen)} />
            )
          }
        />
      ) : null}
      {visible(entries.smart) ? (
        <SettingsGroup
          id={entries.smart.targetSectionId}
          title={entries.smart.title}
          description={entries.smart.description}
          action={
            searching ? null : (
              <FoldButton open={smartOpen} onToggle={() => setSmartOpen(!smartOpen)} />
            )
          }
        >
          {(smartOpen || searching ? smartRows : []).map((row) => (
            <SettingsSwitchRow
              key={row.key}
              label={row.label}
              description={row.description}
              checked={smart[row.key]}
              onChange={() => store().setSmart(row.key, !smart[row.key])}
            />
          ))}
        </SettingsGroup>
      ) : null}
    </SettingsSection>
  )
}
