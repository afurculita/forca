// Forca fork: the Facebook, Instagram and X tools' switches in "Aa" (fleet/plans/essential-sites.md,
// step 4, LOCAL-398): the tools, Calm (the same switch as the Focus popover's), and how many posts
// are folded on this page, with a way to see them.
import { useTranslate } from '@/i18n/use-translate'
import { Switch } from '@/components/ui/switch'
import { CALM_SITES } from '../../../../../../shared/fleet/focus/calm-rules'
import { setCalmSite, useCalmOn } from '../../../focus/calm-store'
import type { SiteLook } from '../site-look'
import { switchRedditSite, useSocialPages } from './social-page'
import { useReddit } from './reddit-store'
import { XMuteRows } from './XMuteRows'
import {
  SOCIAL_SITE_TOOLS,
  SOCIAL_TOOL_DEFAULTS,
  type SocialSite,
  type SocialTool
} from './social-types'

export function SocialToolRows({
  site,
  pageId,
  look,
  set
}: {
  site: SocialSite
  pageId: string
  look: SiteLook
  set: (patch: Partial<SiteLook>) => void
}): React.JSX.Element {
  const t = useTranslate()
  const calmSite = CALM_SITES.find((candidate) => candidate.id === site) ?? null
  const calm = useCalmOn(calmSite)
  const folded = useSocialPages((state) => state.folded[pageId] ?? 0)
  const shown = useSocialPages((state) => state.showFolded[pageId] === true)
  const showAll = useSocialPages((state) => state.showAll)
  const redditOld = useReddit((state) => state.old)
  const names: Record<SocialSite, string> = {
    facebook: t('fleet.siteTheme.social.toolsFacebook', 'Facebook tools'),
    instagram: t('fleet.siteTheme.social.toolsInstagram', 'Instagram tools'),
    x: t('fleet.siteTheme.social.toolsX', 'X tools'),
    reddit: t('fleet.siteTheme.social.toolsReddit', 'Reddit tools'),
    gmail: t('fleet.siteTheme.social.toolsGmail', 'Gmail tools'),
    github: t('fleet.siteTheme.social.toolsGithub', 'GitHub tools')
  }
  const labels: Record<SocialTool, string> = {
    hideAds:
      site === 'gmail'
        ? t('fleet.siteTheme.social.toolGmailAds', 'Fold Gmail’s ads')
        : site === 'x' || site === 'reddit'
          ? t('fleet.siteTheme.social.toolPromoted', 'Fold Promoted posts')
          : t('fleet.siteTheme.social.toolAds', 'Fold ads'),
    hideSuggested:
      site === 'x'
        ? t('fleet.siteTheme.social.toolWhoToFollow', 'Fold “Who to follow”')
        : site === 'reddit'
          ? t(
              'fleet.siteTheme.social.toolRedditSuggested',
              'Fold posts from communities you have not joined'
            )
          : t('fleet.siteTheme.social.toolSuggested', 'Fold Reels and Suggested'),
    hideCounts: t('fleet.siteTheme.social.toolCounts', 'Hide counts (hover shows them)'),
    followingFirst: t('fleet.siteTheme.social.toolFollowing', 'Open home on Following'),
    layout:
      site === 'gmail'
        ? t(
            'fleet.siteTheme.social.toolGmailLayout',
            'Calm layout: fold the menu, hide the side panel'
          )
        : t('fleet.siteTheme.social.toolLayout', 'Reading layout: one calm column'),
    wholePost: t(
      'fleet.siteTheme.social.toolWholePost',
      'Always the whole post, in its own language'
    ),
    conversation: t('fleet.siteTheme.social.toolConversation', 'Replies as a thread in 📖'),
    media: t('fleet.siteTheme.social.toolMedia', 'Full-size pictures, no autoplay'),
    caughtUp: t('fleet.siteTheme.social.toolCaughtUp', 'Mark new posts and where you stopped'),
    quietReplies: t(
      'fleet.siteTheme.social.toolQuietReplies',
      'Fold paid-boost and one-word replies'
    ),
    mute: t('fleet.siteTheme.social.toolMute', 'Fold posts with muted words'),
    linksBeside:
      site === 'gmail'
        ? t('fleet.siteTheme.social.toolGmailLinks', 'Open links in a mail beside it')
        : t('fleet.siteTheme.social.toolLinksBeside', 'Open links beside the timeline'),
    topFirst: t('fleet.siteTheme.social.toolTopFirst', 'Top answers first: fold the replies'),
    newMarks: t('fleet.siteTheme.social.toolNewMarks', 'Mark comments new since your last visit'),
    mediaInPlace: t(
      'fleet.siteTheme.social.toolMediaInPlace',
      'Open pictures in the feed (old Reddit)'
    ),
    hideNags: t('fleet.siteTheme.social.toolHideNags', 'Hide app and sign-in prompts'),
    originalLanguage: t(
      'fleet.siteTheme.social.toolOriginalLanguage',
      'Original language, not Reddit’s translation'
    ),
    keys: t('fleet.siteTheme.social.toolRedditKeys', 'Keys: j / k, Enter, n, o'),
    trackers: t('fleet.siteTheme.social.toolTrackers', 'Block read receipts (tracking pictures)'),
    unreadCount: t(
      'fleet.siteTheme.social.toolUnreadCount',
      'Unread count on the tab and a dot on the space'
    ),
    focusInbox: t('fleet.siteTheme.social.toolFocusInbox', 'Inbox waits during a Focus session'),
    openInForca: t(
      'fleet.siteTheme.social.toolOpenInForca',
      '“Open in Forca” on repos, pull requests, issues and files'
    ),
    fileTree: t('fleet.siteTheme.social.toolFileTree', 'File tree on a repo’s home page'),
    checks: t(
      'fleet.siteTheme.social.toolChecks',
      'Pull request checks on the tab, and a dot on the space when one fails'
    ),
    quietTimeline: t(
      'fleet.siteTheme.social.toolQuietTimeline',
      'Fold timeline events and bot comments'
    ),
    localLinks: t('fleet.siteTheme.social.toolLocalLinks', 'Code links open your local file')
  }
  return (
    <div className="flex flex-col gap-1.5 border-t border-border/60 pt-2" data-social-tools={site}>
      <div className="text-xs font-medium text-muted-foreground">{names[site]}</div>
      {SOCIAL_SITE_TOOLS[site].map((tool) => (
        <label key={tool} className="flex items-center justify-between gap-3 text-xs">
          <span>{labels[tool]}</span>
          <Switch
            size="compact"
            data-social-tool={tool}
            checked={look.extras[tool] ?? SOCIAL_TOOL_DEFAULTS[tool]}
            onCheckedChange={(on) => set({ extras: { ...look.extras, [tool]: on } })}
          />
        </label>
      ))}
      {site === 'x' ? <XMuteRows /> : null}
      {site === 'reddit' ? (
        <label className="flex items-center justify-between gap-3 text-xs">
          <span>{t('fleet.siteTheme.social.redditOld', 'Use old Reddit (needs sign-in)')}</span>
          <Switch
            size="compact"
            data-social-reddit-old=""
            checked={redditOld}
            onCheckedChange={(on) => switchRedditSite(pageId, on)}
          />
        </label>
      ) : null}
      {calmSite ? (
        <label className="flex items-center justify-between gap-3 text-xs">
          <span>{t('fleet.siteTheme.social.calm', 'Calm: cover the feed with a search box')}</span>
          <Switch
            size="compact"
            data-social-calm=""
            checked={calm}
            onCheckedChange={(on) => setCalmSite(calmSite.id, on)}
          />
        </label>
      ) : null}
      {folded > 0 || shown ? (
        <div className="flex items-center gap-1 pt-1 text-xs text-muted-foreground">
          <span>
            {shown
              ? t('fleet.siteTheme.social.foldedShown', 'Folded posts are shown')
              : t('fleet.siteTheme.social.foldedCount', 'Folded on this page: {{count}}', {
                  count: folded
                })}
          </span>
          <span>·</span>
          <button
            type="button"
            data-social-show-folded=""
            onClick={() => showAll(pageId, !shown)}
            className="underline-offset-2 hover:text-foreground hover:underline"
          >
            {shown
              ? t('fleet.siteTheme.social.foldAgain', 'Fold them again')
              : t('fleet.siteTheme.social.showFolded', 'Show them')}
          </button>
        </div>
      ) : null}
    </div>
  )
}
