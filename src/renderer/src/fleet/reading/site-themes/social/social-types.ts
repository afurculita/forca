// Forca fork: the Facebook, Instagram and X tools (fleet/plans/essential-sites.md, step 4,
// LOCAL-398): shared names for the page script, the site files and the "Aa" rows.

export const SOCIAL_SITES = ['facebook', 'instagram', 'x'] as const
export type SocialSite = (typeof SOCIAL_SITES)[number]

export const SOCIAL_TOOLS = ['hideAds', 'hideSuggested', 'hideCounts', 'followingFirst'] as const
export type SocialTool = (typeof SOCIAL_TOOLS)[number]

/** Ads and suggestions fold by themselves; counts stay until asked (decided 2026-12-18). */
export const SOCIAL_TOOL_DEFAULTS: Record<SocialTool, boolean> = {
  hideAds: true,
  hideSuggested: true,
  hideCounts: false,
  followingFirst: true
}

/** The tools each site has: Facebook has no Following feed to open on. */
export const SOCIAL_SITE_TOOLS: Record<SocialSite, readonly SocialTool[]> = {
  facebook: ['hideAds', 'hideSuggested', 'hideCounts'],
  instagram: ['hideAds', 'hideSuggested', 'hideCounts', 'followingFirst'],
  x: ['hideAds', 'hideSuggested', 'hideCounts', 'followingFirst']
}

/** What a folded post was: an ad, a suggestion (people, groups, posts you do not follow), Reels. */
export type SocialKind = 'ad' | 'suggested' | 'reels'

export type SocialWords = {
  ad: string
  suggested: string
  reels: string
  open: string
  /** "{{count}}-post thread" */
  threadLine: string
  readThread: string
}

/** The home feed's Following switch: already on, a tab to press, or an address to go to. */
export type SocialFollowing = 'on' | { click: HTMLElement } | { url: string } | null

/** What a site file finds on the page now. */
export type SocialPage = {
  /** Posts to fold, each with the name shown on its folded line ('' when none is found). */
  folds: { box: HTMLElement; kind: SocialKind; name: string }[]
  /** The author's own posts at the top of a status page, in order (X only). */
  thread: HTMLElement[]
  /** True on the home feed, where "Following first" acts. */
  home: boolean
  following: SocialFollowing
}

export type SocialOptions = {
  off: boolean
  site: SocialSite
  tools: Record<SocialTool, boolean>
  /** "Show them" in "Aa": this page shows its folded posts until it reloads. */
  showFolded: boolean
  words: SocialWords
}

export const SOCIAL_MESSAGE_PREFIX = 'forca-social:'

export type SocialMessage =
  | { type: 'folded'; count: number }
  | { type: 'thread'; count: number }
  | { type: 'read-thread' }

export function isSocialSite(id: string): id is SocialSite {
  return SOCIAL_SITES.some((site) => site === id)
}
