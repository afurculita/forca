import { TvMinimalPlay } from 'lucide-react'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import { translateSearchKeyword } from '@/components/settings/search/settings-search-keywords'
import type { SettingsSearchEntry } from '@/components/settings/search/settings-search'
import type { SettingsNavSection } from '@/components/settings/navigation/settings-navigation-types'

/** Forca fork (fleet/plans/youtube.md, step 4): Settings › Video. */

export const VIDEO_SETTINGS_SECTION_ID = 'video'

export const getVideoSettingsTitle = (t: Translate = translate): string =>
  t('fleet.video.settings.title', 'Video')

export const getVideoSettingsDescription = (t: Translate = translate): string =>
  t(
    'fleet.video.settings.description',
    'Watching YouTube in Forca: summaries, skip sponsors, Focus, and the speed each channel plays at.'
  )

export const getVideoSettingsEntriesByKey = createLocalizedCatalog(
  () =>
    ({
      place: {
        targetSectionId: 'video-place',
        title: translate('fleet.video.settings.place', 'Where the tools show'),
        description: translate(
          'fleet.video.settings.placeDescription',
          "Beside the video, in place of YouTube's own sidebar (a switch shows YouTube's list again), as the Video tab of Forca's right sidebar (it follows the video on screen), below the video, or as a card floating over the page. \"Move to\" in the panel switches it too."
        ),
        keywords: [
          ...translateSearchKeyword('fleet.video.settings.searchSidebar', 'sidebar'),
          ...translateSearchKeyword('fleet.video.settings.searchPanel', 'panel'),
          ...translateSearchKeyword('fleet.video.settings.searchFloating', 'floating')
        ]
      },
      ai: {
        targetSectionId: 'video-ai',
        title: translate('fleet.video.settings.ai', 'Summaries and translation'),
        description: translate(
          'fleet.video.settings.aiDescription',
          'The summary, "Find a moment", translated lines and "What viewers say" send the transcript or comments to Claude Haiku, using your Claude sign-in.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.video.settings.searchSummary', 'summary'),
          ...translateSearchKeyword('fleet.video.settings.searchPrivacy', 'privacy')
        ]
      },
      segments: {
        targetSectionId: 'video-segments',
        title: translate('fleet.video.settings.segments', 'Skip sponsors'),
        description: translate(
          'fleet.video.settings.segmentsDescription',
          "Uses SponsorBlock's public list. Only 4 characters of a hash of the video id are sent, so it never learns which video you watch."
        ),
        keywords: [
          ...translateSearchKeyword('fleet.video.settings.searchSponsorblock', 'sponsorblock'),
          ...translateSearchKeyword('fleet.video.settings.searchYoutube', 'youtube'),
          ...translateSearchKeyword('fleet.video.settings.searchIntro', 'intro')
        ]
      },
      focus: {
        targetSectionId: 'video-focus',
        title: translate('fleet.video.settings.focus', 'Focus'),
        description: translate(
          'fleet.video.settings.focusDescription',
          'Less to pull you away on YouTube.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.video.settings.searchShorts', 'shorts'),
          ...translateSearchKeyword('fleet.video.settings.searchAutoplay', 'autoplay'),
          ...translateSearchKeyword('fleet.video.settings.searchComments', 'comments')
        ]
      },
      extras: {
        targetSectionId: 'video-extras',
        title: translate('fleet.video.settings.extras', 'Extra tools'),
        description: translate(
          'fleet.video.settings.extrasDescription',
          'Off by default: each loads YouTube pages out of sight, muted and without playing, in the same browser profile.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.video.settings.searchHover', 'hover'),
          ...translateSearchKeyword('fleet.video.settings.searchPlaylist', 'playlist')
        ]
      },
      speed: {
        targetSectionId: 'video-speed',
        title: translate('fleet.video.settings.speed', 'Speed per channel'),
        description: translate(
          'fleet.video.settings.speedDescription',
          'Change the speed on a channel once; its next videos play at that speed.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.video.settings.searchPlayback', 'playback'),
          ...translateSearchKeyword('fleet.video.settings.searchRate', 'rate')
        ]
      },
      nowPlaying: {
        targetSectionId: 'video-now-playing',
        title: translate('fleet.video.settings.nowPlaying', 'Now playing'),
        description: translate(
          'fleet.video.settings.nowPlayingDescription',
          'Any site, not only YouTube. Music and podcasts play on; only another video pauses.'
        ),
        keywords: [
          ...translateSearchKeyword('fleet.video.settings.searchPause', 'pause'),
          ...translateSearchKeyword('fleet.video.settings.searchMiniPlayer', 'mini player')
        ]
      }
    }) satisfies Record<string, SettingsSearchEntry>
)

export function getVideoSettingsSearchEntries(t?: Translate): SettingsSearchEntry[] {
  return [{ title: getVideoSettingsTitle(t) }, ...Object.values(getVideoSettingsEntriesByKey())]
}

/** The Settings nav row for the Video page. */
export function buildFleetVideoSettingsSection(t: Translate = translate): SettingsNavSection {
  return {
    id: VIDEO_SETTINGS_SECTION_ID,
    title: getVideoSettingsTitle(t),
    description: getVideoSettingsDescription(t),
    icon: TvMinimalPlay,
    searchEntries: getVideoSettingsSearchEntries(t),
    group: 'interface'
  }
}
