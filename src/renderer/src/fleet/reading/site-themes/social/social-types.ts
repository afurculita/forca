// Forca fork: the Facebook, Instagram and X tools (fleet/plans/essential-sites.md, step 4,
// LOCAL-398): shared names for the page script, the site files and the "Aa" rows.

export const SOCIAL_SITES = ['facebook', 'instagram', 'x'] as const
export type SocialSite = (typeof SOCIAL_SITES)[number]

export const SOCIAL_TOOLS = [
  'hideAds',
  'hideSuggested',
  'hideCounts',
  'followingFirst',
  // X reading tools (fleet/plans/essential-sites.md, "X reading tools").
  'layout',
  'wholePost',
  'conversation',
  'media',
  'caughtUp',
  'quietReplies',
  'mute',
  'linksBeside'
] as const
export type SocialTool = (typeof SOCIAL_TOOLS)[number]

/** Ads and suggestions fold by themselves; counts stay until asked (decided 2026-12-18). */
export const SOCIAL_TOOL_DEFAULTS: Record<SocialTool, boolean> = {
  hideAds: true,
  hideSuggested: true,
  hideCounts: false,
  followingFirst: true,
  layout: true,
  wholePost: true,
  conversation: true,
  media: true,
  caughtUp: true,
  quietReplies: true,
  mute: true,
  linksBeside: true
}

/** The tools each site has: Facebook has no Following feed to open on. */
export const SOCIAL_SITE_TOOLS: Record<SocialSite, readonly SocialTool[]> = {
  facebook: ['hideAds', 'hideSuggested', 'hideCounts'],
  instagram: ['hideAds', 'hideSuggested', 'hideCounts', 'followingFirst'],
  x: [
    'hideAds',
    'hideSuggested',
    'hideCounts',
    'followingFirst',
    'layout',
    'wholePost',
    'conversation',
    'media',
    'caughtUp',
    'quietReplies',
    'mute',
    'linksBeside'
  ]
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
  /** Quiet replies (FOR-456): a reply X boosts because the account pays. */
  paidReply: string
  /** Quiet replies (FOR-456): a reply of only emoji or one or two short words. */
  shortReply: string
  /** Mute words (FOR-456): "Muted: {{entry}}" */
  muted: string
  /** "You're caught up · seen at {{time}}" */
  caughtUp: string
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
  /** What the X tools need from Forca; empty on other sites. */
  x: XData
}

/** Forca's own X data, kept on this computer. */
export type XData = {
  /** Mute list: words, #topics, or @handle for a person's reposts. */
  muted: string[]
  /** The newest Following post seen on the last visit, for the caught-up line. */
  seen: { id: string; at: number } | null
  /** The home visit `seen` was set for: the caught-up line waits for it, so its marks stay put. */
  seenVisit?: string
  /** The app's UI language, for the time on the caught-up line (the page cannot read it). */
  locale?: string
}

export const EMPTY_X_DATA: XData = { muted: [], seen: null }

/** What the engine hands each site part (`SocialPart`) on every page change. */
export type SocialKit = {
  options: SocialOptions
  send: (message: Record<string, string | number>) => void
  /** Sets an attribute that undo takes off again. */
  mark: (el: Element, name: string, value?: string) => void
  /** A new line element (`data-forca-s-line=attr`) that undo removes. */
  line: (attr: string) => HTMLElement
  /** Folds a post to one faded line "<name> · <text>" with Open; counted in "Aa". */
  fold: (box: HTMLElement, kind: string, name: string, text: string) => void
  /** A listener (capture phase) that undo removes. */
  listen: (target: EventTarget, type: string, handler: (event: Event) => void) => void
  /** Runs `setup` only the first time a key is seen on this page. */
  once: (key: string, setup: () => void) => void
  onUndo: (undo: () => void) => void
}

/** One site tool in the page: self-contained (goes as source text), runs on every change. */
export type SocialPart = (doc: Document, kit: SocialKit) => void

export const SOCIAL_MESSAGE_PREFIX = 'forca-social:'

export type SocialMessage =
  | { type: 'folded'; count: number }
  | { type: 'thread'; count: number }
  | { type: 'read-thread' }
  /** Links beside: open this address in a split on the right. */
  | { type: 'beside'; url: string }
  /** Caught-up line: the newest Following post now on screen. */
  | { type: 'seen'; id: string; at: number }
  /** Caught-up line: a new visit to home began (a fresh load, or back from another page). */
  | { type: 'visit'; visit: string }

export function isSocialSite(id: string): id is SocialSite {
  return SOCIAL_SITES.some((site) => site === id)
}
