import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { SettingsSection } from '@/components/settings/section-layout/SettingsSection'
import { SettingsGroup } from '@/components/settings/section-layout/SettingsGroup'
import {
  SettingsRow,
  SettingsSwitchRow
} from '@/components/settings/form-controls/SettingsFormControls'
import { SettingsSegmentedControl } from '@/components/settings/form-controls/SettingsSegmentedControl'
import { matchesSettingsSearch } from '@/components/settings/search/settings-search'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { VIDEO_SEGMENT_CATEGORIES } from '../../../../../shared/fleet/video/video-segments'
import { useVideoSettings, type VideoPlace } from '../video-settings'
import { segmentLabel } from '../video-watch'
import { useNowPlayingSettings } from '../../now-playing/now-playing-settings'
import {
  getVideoSettingsDescription,
  getVideoSettingsEntriesByKey,
  getVideoSettingsSearchEntries,
  getVideoSettingsTitle,
  VIDEO_SETTINGS_SECTION_ID
} from './video-settings-search'

/**
 * Forca fork (fleet/plans/youtube.md, step 4 and rule 6): Settings › Video. The AI parts of the
 * panel, sponsor skip and which kinds of segments skip by themselves, Focus, speed per channel,
 * and whether a new video pauses the other one (fleet/plans/media-player.md).
 */
export function VideoSettingsSection(): React.JSX.Element {
  const t = useTranslate()
  const query = useAppStoreKey('settingsSearchQuery', (value) => value)
  const settings = useVideoSettings()
  const nowPlaying = useNowPlayingSettings()
  const channels = Object.keys(settings.speeds).length
  const entries = getVideoSettingsEntriesByKey()
  const title = getVideoSettingsTitle(t)
  const showAll = matchesSettingsSearch(query, [{ title }])
  const visible = (entry: { title: string; description?: string; keywords?: string[] }) =>
    showAll || matchesSettingsSearch(query, [entry])
  return (
    <SettingsSection
      id={VIDEO_SETTINGS_SECTION_ID}
      title={title}
      description={getVideoSettingsDescription(t)}
      searchEntries={getVideoSettingsSearchEntries(t)}
    >
      {visible(entries.place) ? (
        <SettingsGroup
          id={entries.place.targetSectionId}
          title={entries.place.title}
          description={entries.place.description}
        >
          <SettingsRow
            label={t('fleet.video.settings.placeLabel', 'Show the video tools')}
            control={
              <SettingsSegmentedControl<VideoPlace>
                value={settings.place}
                ariaLabel={entries.place.title}
                onChange={(place) => settings.set({ place })}
                options={[
                  { value: 'page', label: t('fleet.video.placePage', 'In the page') },
                  { value: 'youtube', label: t('fleet.video.placeYoutube', "YouTube's sidebar") },
                  { value: 'sidebar', label: t('fleet.video.placeSidebar', 'Forca sidebar') },
                  { value: 'below', label: t('fleet.video.placeBelow', 'Below the video') },
                  { value: 'floating', label: t('fleet.video.placeFloating', 'Floating') }
                ]}
                wrap
              />
            }
          />
        </SettingsGroup>
      ) : null}
      {visible(entries.ai) ? (
        <SettingsGroup
          id={entries.ai.targetSectionId}
          title={entries.ai.title}
          description={entries.ai.description}
        >
          <SettingsSwitchRow
            label={t('fleet.video.settings.aiSwitch', 'Summary and Find a moment')}
            description={t(
              'fleet.video.settings.aiSwitchDescription',
              `Also translated lines and "What viewers say". Off: the panel shows only the video's own chapters, the transcript and your notes, and nothing is sent. Ask about this video still works when you use it.`
            )}
            checked={settings.ai}
            onChange={() => settings.set({ ai: !settings.ai })}
          />
        </SettingsGroup>
      ) : null}
      {visible(entries.segments) ? (
        <SettingsGroup
          id={entries.segments.targetSectionId}
          title={entries.segments.title}
          description={entries.segments.description}
        >
          <SettingsSwitchRow
            label={t('fleet.video.settings.lookUp', 'Look up sponsors and other segments')}
            description={t(
              'fleet.video.settings.lookUpDescription',
              "They show on the video panel's timeline. The kinds turned on below are skipped, with Undo."
            )}
            checked={settings.segments}
            onChange={() => settings.set({ segments: !settings.segments })}
          />
          {settings.segments
            ? VIDEO_SEGMENT_CATEGORIES.map((category) => (
                <SettingsSwitchRow
                  key={category}
                  label={t('fleet.video.settings.skipKind', 'Skip: {{what}}', {
                    what: segmentLabel(t, category)
                  })}
                  checked={settings.skip.includes(category)}
                  onChange={() => settings.setSkip(category, !settings.skip.includes(category))}
                />
              ))
            : null}
        </SettingsGroup>
      ) : null}
      {visible(entries.focus) ? (
        <SettingsGroup
          id={entries.focus.targetSectionId}
          title={entries.focus.title}
          description={entries.focus.description}
        >
          <SettingsSwitchRow
            label={t('fleet.video.settings.focusSwitch', 'Focus')}
            description={t(
              'fleet.video.settings.focusSwitchDescription',
              'Hides Shorts, the home feed, the up-next list and end screens, and turns autoplay off. Also in the video panel.'
            )}
            checked={settings.focus}
            onChange={() => settings.set({ focus: !settings.focus })}
          />
          <SettingsSwitchRow
            label={t('fleet.video.settings.hideComments', 'Hide comments')}
            checked={settings.hideComments}
            onChange={() => settings.set({ hideComments: !settings.hideComments })}
          />
        </SettingsGroup>
      ) : null}
      {visible(entries.extras) && settings.ai ? (
        <SettingsGroup
          id={entries.extras.targetSectionId}
          title={entries.extras.title}
          description={entries.extras.description}
        >
          <SettingsSwitchRow
            label={t('fleet.video.settings.hoverCards', 'Summary card on ⌥-hover')}
            description={t(
              'fleet.video.settings.hoverCardsDescription',
              "Hold ⌥ over a video in YouTube's lists to see its summary. Each new video is read out of sight first, which takes a few seconds."
            )}
            checked={settings.hoverCards}
            onChange={() => settings.set({ hoverCards: !settings.hoverCards })}
          />
          <SettingsSwitchRow
            label={t('fleet.video.settings.playlist', 'Sum up a playlist')}
            description={t(
              'fleet.video.settings.playlistDescription',
              'On a video that plays from a playlist, the Summary tab offers to sum up the whole list, up to 25 videos.'
            )}
            checked={settings.playlist}
            onChange={() => settings.set({ playlist: !settings.playlist })}
          />
        </SettingsGroup>
      ) : null}
      {visible(entries.speed) ? (
        <SettingsGroup
          id={entries.speed.targetSectionId}
          title={entries.speed.title}
          description={entries.speed.description}
          action={
            channels > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => settings.forgetSpeeds()}
              >
                {t('fleet.video.settings.forgetSpeeds', 'Forget {{count}} channels', {
                  count: channels,
                  defaultValue_one: 'Forget {{count}} channel'
                })}
              </Button>
            ) : undefined
          }
        >
          <SettingsSwitchRow
            label={t('fleet.video.settings.speedSwitch', 'Remember the speed for each channel')}
            checked={settings.speedPerChannel}
            onChange={() => settings.set({ speedPerChannel: !settings.speedPerChannel })}
          />
        </SettingsGroup>
      ) : null}
      {visible(entries.nowPlaying) ? (
        <SettingsGroup
          id={entries.nowPlaying.targetSectionId}
          title={entries.nowPlaying.title}
          description={entries.nowPlaying.description}
        >
          <SettingsSwitchRow
            label={t(
              'fleet.video.settings.pauseOtherVideo',
              'Starting a video pauses the other one'
            )}
            checked={nowPlaying.pauseOtherVideo}
            onChange={() => nowPlaying.set({ pauseOtherVideo: !nowPlaying.pauseOtherVideo })}
          />
          <SettingsSwitchRow
            label={t(
              'fleet.video.settings.openMiniWhenLeaving',
              'Open the mini player when I leave something playing'
            )}
            checked={nowPlaying.openWhenLeaving}
            onChange={() => nowPlaying.set({ openWhenLeaving: !nowPlaying.openWhenLeaving })}
          />
        </SettingsGroup>
      ) : null}
    </SettingsSection>
  )
}
