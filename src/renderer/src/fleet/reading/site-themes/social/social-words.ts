// Forca fork: the words the Facebook, Instagram and X page script shows (fleet/plans/
// essential-sites.md, step 4), translated here and handed to the page, which cannot reach the
// app's translations.
import type { useTranslate } from '@/i18n/use-translate'
import type { SocialWords } from './social-types'

type Translate = ReturnType<typeof useTranslate>

export function socialWords(t: Translate): SocialWords {
  return {
    ad: t('fleet.siteTheme.social.ad', 'Sponsored'),
    suggested: t('fleet.siteTheme.social.suggested', 'Suggested'),
    reels: t('fleet.siteTheme.social.reels', 'Reels'),
    open: t('fleet.siteTheme.social.open', 'Open'),
    threadLine: t('fleet.siteTheme.social.threadLine', '{{count}}-post thread'),
    readThread: t('fleet.siteTheme.social.readThread', 'Read as one article'),
    paidReply: t('fleet.siteTheme.social.paidReply', 'Paid-boost reply'),
    shortReply: t('fleet.siteTheme.social.shortReply', 'Short reply'),
    muted: t('fleet.siteTheme.social.muted', 'Muted: {{entry}}'),
    caughtUp: t('fleet.siteTheme.social.caughtUp', 'You’re caught up · seen at {{time}}'),
    oneReply: t('fleet.siteTheme.social.oneReply', '1 reply'),
    replies: t('fleet.siteTheme.social.replies', '{{count}} replies'),
    newReplies: t('fleet.siteTheme.social.newReplies', '{{count}} new'),
    trackerBlocked: t('fleet.siteTheme.social.trackerBlocked', 'Read receipt blocked'),
    inboxWaits: t('fleet.siteTheme.social.inboxWaits', 'Your inbox waits until your Focus break'),
    showInbox: t('fleet.siteTheme.social.showInbox', 'Show inbox'),
    ghOpen: t('fleet.siteTheme.social.ghOpen', 'Open in Forca'),
    ghReview: t('fleet.siteTheme.social.ghReview', 'Review in Forca'),
    ghWork: t('fleet.siteTheme.social.ghWork', 'Work on it in Forca'),
    ghClone: t('fleet.siteTheme.social.ghClone', 'Clone to Forca'),
    ghOpenFile: t('fleet.siteTheme.social.ghOpenFile', 'Open file in Forca'),
    ghEvents: t('fleet.siteTheme.social.ghEvents', '{{count}} events'),
    ghOneEvent: t('fleet.siteTheme.social.ghOneEvent', '1 event'),
    ghBots: t('fleet.siteTheme.social.ghBots', '{{count}} bot comments'),
    ghOneBot: t('fleet.siteTheme.social.ghOneBot', '1 bot comment'),
    newSince: t(
      'fleet.siteTheme.social.newSince',
      '{{count}} new since {{time}} · n jumps to the next'
    )
  }
}
