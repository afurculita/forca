import React from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { appStoreActions } from '@/store/actions'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { SettingsSection } from '@/components/settings/section-layout/SettingsSection'
import { SettingsGroup } from '@/components/settings/section-layout/SettingsGroup'
import { SearchableSetting } from '@/components/settings/section-layout/SearchableSetting'
import {
  SettingsRow,
  SettingsSwitchRow
} from '@/components/settings/form-controls/SettingsFormControls'
import { SettingsSegmentedControl } from '@/components/settings/form-controls/SettingsSegmentedControl'
import { matchesSettingsSearch } from '@/components/settings/search/settings-search'
import { useSpaces } from '../spaces-store'
import {
  DAY_MS,
  dockedSpaces,
  FINISHED_AFTER_OPTIONS,
  SLEEP_AFTER_OPTIONS,
  type SleepAfter
} from '../spaces-model'
import { useSpaceList, type SpaceInfo } from '../space-data'
import { setSpacesOn } from '../space-actions'
import { SidebarStyleCards } from './SidebarStyleCards'
import { SpaceColorButton } from './SpaceColorButton'
import { FindIconsButton } from '../icons'
import { RepoMark } from '@/components/repo/RepoMark'
import {
  getWorkspacesSettingsDescription,
  getWorkspacesSettingsEntriesByKey,
  getWorkspacesSettingsSearchEntries,
  getWorkspacesSettingsTitle,
  WORKSPACES_SETTINGS_SECTION_ID
} from './workspaces-settings-search'

type Translate = ReturnType<typeof useTranslate>

function sleepLabel(value: SleepAfter, t: Translate): string {
  switch (value) {
    case '10m':
      return t('fleet.spaces.settings.minutes10', '10 min')
    case '30m':
      return t('fleet.spaces.settings.minutes30', '30 min')
    case '1h':
      return t('fleet.spaces.settings.hour1', '1 hour')
    case 'never':
      return t('fleet.spaces.settings.never', 'Never')
  }
}

function finishedLabel(ms: number, t: Translate): string {
  if (ms < DAY_MS) {
    return t('fleet.spaces.settings.hour1', '1 hour')
  }
  return ms === DAY_MS
    ? t('fleet.spaces.settings.day1', '1 day')
    : t('fleet.spaces.settings.week1', '1 week')
}

/** One project: its colour, its place in the dock, and whether it is in the dock. */
function ProjectRow({
  space,
  dockIndex,
  dockSize,
  spaceIds
}: {
  space: SpaceInfo
  /** Its place in the dock; -1 when it is not docked. */
  dockIndex: number
  dockSize: number
  spaceIds: readonly string[]
}): React.JSX.Element {
  const t = useTranslate()
  const docked = dockIndex >= 0
  const move = (direction: 1 | -1): void =>
    useSpaces.getState().moveDocked(spaceIds, space.id, direction)
  return (
    <div data-forca-space-settings-row={space.id} className="flex items-center gap-2.5 py-1.5">
      <SpaceColorButton space={space} />
      <ProjectIcon id={space.id} />
      <span className="min-w-0 flex-1 truncate text-sm">{space.name}</span>
      {docked ? (
        <div className="flex items-center">
          <Button
            variant="ghost"
            size="icon-xs"
            disabled={dockIndex === 0}
            aria-label={t('fleet.spaces.settings.moveLeft', 'Move {{name}} earlier in the dock', {
              name: space.name
            })}
            onClick={() => move(-1)}
          >
            <ChevronUp />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            disabled={dockIndex === dockSize - 1}
            aria-label={t('fleet.spaces.settings.moveRight', 'Move {{name}} later in the dock', {
              name: space.name
            })}
            onClick={() => move(1)}
          >
            <ChevronDown />
          </Button>
        </div>
      ) : null}
      <span className="text-xs text-muted-foreground">
        {t('fleet.spaces.settings.inDock', 'In dock')}
      </span>
      <Switch
        checked={docked}
        aria-label={t('fleet.spaces.settings.inDockFor', 'Keep {{name}} in the dock', {
          name: space.name
        })}
        onCheckedChange={() => useSpaces.getState().toggleDocked(spaceIds, space.id)}
      />
    </div>
  )
}

/** The project's icon, when it has one (a folder group or a lettered project shows none). */
function ProjectIcon({ id }: { id: string }): React.JSX.Element | null {
  const repo = useAppStoreKey('repos', (repos) => repos.find((candidate) => candidate.id === id))
  return repo?.repoIcon ? (
    <span data-forca-space-settings-icon={id} className="inline-flex">
      <RepoMark repo={repo} />
    </span>
  ) : null
}

/** How many projects still show only a letter, next to the button that finds them icons. */
function FindIconsRow(): React.JSX.Element {
  const t = useTranslate()
  const missing = useAppStoreKey('repos', (repos) => repos.filter((repo) => !repo.repoIcon).length)
  return (
    <div className="flex items-center justify-between gap-3 pb-2">
      <p className="text-xs text-muted-foreground">
        {missing > 0
          ? t('fleet.spaces.settings.lettersOnly', 'Projects that show only a letter: {{count}}', {
              count: missing
            })
          : t('fleet.spaces.settings.allHaveIcons', 'Every project has an icon.')}
      </p>
      <FindIconsButton />
    </div>
  )
}

function ProjectRows(): React.JSX.Element {
  const t = useTranslate()
  const spaces = useSpaceList()
  const saved = useSpaces((state) => state.docked)
  if (spaces.length === 0) {
    return (
      <p className="py-3 text-xs text-muted-foreground">
        {t('fleet.spaces.settings.noProjects', 'Add a project and it shows here.')}
      </p>
    )
  }
  const spaceIds = spaces.map((space) => space.id)
  const dock = dockedSpaces(saved, spaceIds).filter((id) => spaceIds.includes(id))
  // Docked projects first, in dock order; then the rest, as the projects are listed.
  const ordered = [
    ...dock.flatMap((id) => spaces.filter((space) => space.id === id)),
    ...spaces.filter((space) => !dock.includes(space.id))
  ]
  return (
    <div className="divide-y divide-border/60">
      {ordered.map((space) => (
        <ProjectRow
          key={space.id}
          space={space}
          dockIndex={dock.indexOf(space.id)}
          dockSize={dock.length}
          spaceIds={spaceIds}
        />
      ))}
    </div>
  )
}

/** Forca fork: Settings → Workspaces, spaces mode and its options. */
export function WorkspacesSettingsSection(): React.JSX.Element {
  const t = useTranslate()
  const query = useAppStoreKey('settingsSearchQuery', (query) => query)
  const on = useSpaces((state) => state.on)
  const swipeOn = useSpaces((state) => state.swipeOn)
  const sidebarOnlyTabs = useSpaces((state) => state.sidebarOnlyTabs)
  const needsYou = useSpaces((state) => state.needsYou)
  const finishedAfterMs = useSpaces((state) => state.finishedAfterMs)
  const sleepAfter = useSpaces((state) => state.sleepAfter)
  // FOR-431: Forca pages open as tabs unless this is on.
  const pagesFullScreen = useAppStoreKey(
    'settings',
    (settings) => settings?.openPagesFullScreen === true
  )
  const entries = getWorkspacesSettingsEntriesByKey()
  const title = getWorkspacesSettingsTitle(t)
  const showAll = matchesSettingsSearch(query, [{ title }])
  const visible = (entry: { title: string; description?: string; keywords?: string[] }) =>
    showAll || matchesSettingsSearch(query, [entry])
  const store = useSpaces.getState
  return (
    <SettingsSection
      id={WORKSPACES_SETTINGS_SECTION_ID}
      title={title}
      description={getWorkspacesSettingsDescription(t)}
      searchEntries={getWorkspacesSettingsSearchEntries(t)}
    >
      {visible(entries.sidebarStyle) ? (
        <SettingsGroup id={entries.sidebarStyle.targetSectionId} title={entries.sidebarStyle.title}>
          <div className="py-4">
            <SidebarStyleCards
              value={on ? 'spaces' : 'list'}
              onChange={(style) => setSpacesOn(style === 'spaces')}
            />
          </div>
        </SettingsGroup>
      ) : null}
      <div data-forca-spaces-options className={cn('flex flex-col gap-10', !on && 'opacity-60')}>
        {visible(entries.projects) ? (
          <SettingsGroup
            id={entries.projects.targetSectionId}
            title={entries.projects.title}
            description={entries.projects.description}
          >
            <div className="py-2">
              <FindIconsRow />
              <ProjectRows />
            </div>
          </SettingsGroup>
        ) : null}
        {visible(entries.swipe) ||
        visible(entries.sidebarOnlyTabs) ||
        visible(entries.needsYou) ||
        visible(entries.finishedAfter) ||
        visible(entries.sleepAfter) ? (
          <SettingsGroup title={t('fleet.spaces.settings.moreOptions', 'More options')}>
            <SearchableSetting
              {...entries.swipe}
              id={entries.swipe.targetSectionId}
              forceVisible={showAll}
              className="max-w-none"
            >
              <SettingsSwitchRow
                label={entries.swipe.title}
                description={entries.swipe.description}
                checked={swipeOn}
                onChange={() => store().setSwipeOn(!swipeOn)}
              />
            </SearchableSetting>
            <SearchableSetting
              {...entries.sidebarOnlyTabs}
              id={entries.sidebarOnlyTabs.targetSectionId}
              forceVisible={showAll}
              className="max-w-none"
            >
              <SettingsSwitchRow
                label={entries.sidebarOnlyTabs.title}
                description={entries.sidebarOnlyTabs.description}
                checked={sidebarOnlyTabs}
                onChange={() => store().setSidebarOnlyTabs(!sidebarOnlyTabs)}
              />
            </SearchableSetting>
            <SearchableSetting
              {...entries.needsYou}
              id={entries.needsYou.targetSectionId}
              forceVisible={showAll}
              className="max-w-none"
            >
              <SettingsSwitchRow
                label={entries.needsYou.title}
                description={entries.needsYou.description}
                checked={needsYou}
                onChange={() => store().setNeedsYou(!needsYou)}
              />
            </SearchableSetting>
            <SearchableSetting
              {...entries.finishedAfter}
              id={entries.finishedAfter.targetSectionId}
              forceVisible={showAll}
              className="max-w-none"
            >
              <SettingsRow
                label={entries.finishedAfter.title}
                description={entries.finishedAfter.description}
                control={
                  <SettingsSegmentedControl
                    size="sm"
                    ariaLabel={entries.finishedAfter.title}
                    value={finishedAfterMs}
                    onChange={(ms) => store().setFinishedAfterMs(ms)}
                    options={FINISHED_AFTER_OPTIONS.map((ms) => ({
                      value: ms,
                      label: finishedLabel(ms, t)
                    }))}
                  />
                }
              />
            </SearchableSetting>
            <SearchableSetting
              {...entries.sleepAfter}
              id={entries.sleepAfter.targetSectionId}
              forceVisible={showAll}
              className="max-w-none"
            >
              <SettingsRow
                label={entries.sleepAfter.title}
                description={entries.sleepAfter.description}
                control={
                  <SettingsSegmentedControl
                    size="sm"
                    ariaLabel={entries.sleepAfter.title}
                    value={sleepAfter}
                    onChange={(value) => store().setSleepAfter(value)}
                    options={SLEEP_AFTER_OPTIONS.map((value) => ({
                      value,
                      label: sleepLabel(value, t)
                    }))}
                  />
                }
              />
            </SearchableSetting>
          </SettingsGroup>
        ) : null}
      </div>
      {visible(entries.pagesFullScreen) ? (
        <SettingsGroup title={t('fleet.spaces.settings.pagesGroup', 'Forca pages')}>
          <SearchableSetting
            {...entries.pagesFullScreen}
            id={entries.pagesFullScreen.targetSectionId}
            forceVisible={showAll}
            className="max-w-none"
          >
            <SettingsSwitchRow
              label={entries.pagesFullScreen.title}
              description={entries.pagesFullScreen.description}
              checked={pagesFullScreen}
              onChange={() =>
                void appStoreActions.updateSettings({ openPagesFullScreen: !pagesFullScreen })
              }
            />
          </SearchableSetting>
        </SettingsGroup>
      ) : null}
    </SettingsSection>
  )
}
