// Forca fork: the words the Hacker News page script shows (fleet/plans/hacker-news.md), translated
// here and handed to the page, which cannot reach the app's translations.
import type { useTranslate } from '@/i18n/use-translate'

type Translate = ReturnType<typeof useTranslate>

export function hnWords(t: Translate): Record<string, string> {
  return {
    folded: t('fleet.siteTheme.hn.folded', '{{count}} replies folded'),
    foldedNew: t('fleet.siteTheme.hn.foldedNew', '{{count}} replies, {{fresh}} new'),
    foldedSelf: t('fleet.siteTheme.hn.foldedSelf', 'folded'),
    count: t('fleet.siteTheme.hn.count', '{{count}} comments'),
    countNew: t('fleet.siteTheme.hn.countNew', '{{count}} comments · {{fresh}} new'),
    nextNew: t('fleet.siteTheme.hn.nextNew', 'Next new'),
    foldAll: t('fleet.siteTheme.hn.foldAll', 'Fold all'),
    topOnly: t('fleet.siteTheme.hn.topOnly', 'Top level only'),
    unfoldAll: t('fleet.siteTheme.hn.unfoldAll', 'Unfold all'),
    newBadge: t('fleet.siteTheme.hn.newBadge', 'new'),
    keysTitle: t('fleet.siteTheme.hn.keysTitle', 'Keys'),
    keyNext: t('fleet.siteTheme.hn.keyNext', 'next or previous comment'),
    keyThread: t('fleet.siteTheme.hn.keyThread', 'next or previous thread'),
    keyParent: t('fleet.siteTheme.hn.keyParent', 'go to the parent'),
    keyFold: t('fleet.siteTheme.hn.keyFold', 'fold or unfold'),
    keyNew: t('fleet.siteTheme.hn.keyNew', 'next new comment'),
    keyVote: t('fleet.siteTheme.hn.keyVote', 'upvote'),
    keyReply: t('fleet.siteTheme.hn.keyReply', 'reply'),
    keyOpen: t('fleet.siteTheme.hn.keyOpen', 'open the story'),
    keyBeside: t('fleet.siteTheme.hn.keyBeside', 'the article beside the comments'),
    keySearch: t('fleet.siteTheme.hn.keySearch', 'search this thread'),
    keyHelp: t('fleet.siteTheme.hn.keyHelp', 'show these keys'),
    userFacts: t('fleet.siteTheme.hn.userFacts', '{{karma}} karma · joined {{created}}'),
    loading: t('fleet.siteTheme.hn.loading', 'Loading…'),
    tagPlaceholder: t('fleet.siteTheme.hn.tagPlaceholder', 'Your tag for this user, Enter saves'),
    mapBlock: t('fleet.siteTheme.hn.mapBlock', '{{user}} · {{count}} replies'),
    mapBlockNew: t('fleet.siteTheme.hn.mapBlockNew', '{{user}} · {{count}} replies, {{fresh}} new'),
    search: t('fleet.siteTheme.hn.search', 'Search'),
    searchPlaceholder: t('fleet.siteTheme.hn.searchPlaceholder', 'Search this thread'),
    searchNone: t('fleet.siteTheme.hn.searchNone', 'No matches'),
    searchCount: t('fleet.siteTheme.hn.searchCount', '{{at}} of {{count}}'),
    loadingMore: t('fleet.siteTheme.hn.loadingMore', 'Loading more comments…'),
    beside: t('fleet.siteTheme.hn.beside', 'Article beside'),
    newCount: t('fleet.siteTheme.hn.newCount', '{{count}} new'),
    cancel: t('fleet.siteTheme.hn.cancel', 'Cancel')
  }
}
