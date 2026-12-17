/**
 * Forca fork (fleet/plans/link-routing.md, steps 2–7): what the renderer's link router asks main to
 * do, and the Arc rules main reads from disk for the import.
 */

export const FLEET_LINK_ROUTING_CHANNELS = {
  openLinkWindow: 'fleet:linkRouting:openLinkWindow',
  openInSystemBrowser: 'fleet:linkRouting:openInSystemBrowser',
  readArcRules: 'fleet:linkRouting:readArcRules',
  senderTitle: 'fleet:linkRouting:senderTitle',
  installedApps: 'fleet:linkRouting:installedApps',
  slackTeams: 'fleet:linkRouting:slackTeams',
  openAppLink: 'fleet:linkRouting:openAppLink',
  expandShortLink: 'fleet:linkRouting:expandShortLink',
  ciRun: 'fleet:linkRouting:ciRun',
  signedInProfiles: 'fleet:linkRouting:signedInProfiles',
  meetingEvent: 'fleet:linkRouting:meetingEvent',
  pageTitle: 'fleet:linkRouting:pageTitle'
} as const

/** A browser profile or container whose cookies main can look at (step 7). */
export type LinkProfileCandidate = { id: string; partition: string }

/** The calendar event of a meeting link (step 7), from the default Google account. */
export type MeetingEvent = {
  title: string
  /** The event's notes, cut short; a project's name may be here instead of in the title. */
  description: string
  /** An attached doc (meeting notes), opened in the project's space. */
  notesUrl: string | null
}

/** A GitHub Actions run, as link routing needs it (step 5). `failed` is null while it runs. */
export type CiRunFacts = { branch: string | null; prNumbers: number[]; failed: boolean | null }

/** Which Mac apps can open their own links here (step 4). */
export type LinkAppsInstalled = { zoom: boolean; figma: boolean; slack: boolean }

/**
 * The app that sent an outside link (step 3, "who sent it"): the app in front when the link came,
 * Forca left out. Reading it needs no permission. `arrivalId` asks main for its window title.
 */
export type LinkSender = {
  name: string
  /** The Mac bundle id, like `com.tinyspeck.slackmacgap`; rules match on it. */
  bundleId: string
  arrivalId: string
}

/** One Arc "Air Traffic Control" route, as Arc stored it. */
export type ArcRule = {
  /** Arc matches "contains" (any part of the address) or "is equal to" (the whole address). */
  match: { kind: 'contains' | 'exact'; value: string }
  destination:
    | { kind: 'space'; arcSpaceId: string; arcSpaceName: string | null }
    | { kind: 'most-recent' }
    | { kind: 'little-arc' }
}

export type ArcRulesRead = { found: false } | { found: true; rules: ArcRule[]; skipped: number }

export type FleetLinkRoutingApi = {
  /** Opens the link window for a web address. */
  openLinkWindow: (url: string) => Promise<void>
  /** Opens a web address in the browser that was the default before Forca. */
  openInSystemBrowser: (url: string) => Promise<void>
  /** Arc's routes from `~/Library/Application Support/Arc`, with its space names. */
  readArcRules: () => Promise<ArcRulesRead>
  /**
   * The front window title of the app that sent a link (the Slack channel, the email subject).
   * Null without Accessibility for Forca's computer-use helper, or when the app shows none.
   */
  senderTitle: (arrivalId: string) => Promise<string | null>
  installedApps: () => Promise<LinkAppsInstalled>
  /** Slack workspace ids by address name (`acme` → `T…`), from the Slack app's own list. */
  slackTeams: () => Promise<Record<string, string>>
  /** Opens a `zoommtg:`, `figma:` or `slack:` link in its app. False when refused or it failed. */
  openAppLink: (url: string) => Promise<boolean>
  /** Follows a short link (bit.ly, t.co…) to its real address, without opening it. */
  expandShortLink: (url: string) => Promise<string>
  /** A GitHub Actions run's branch, pull requests and result, through `gh`. */
  ciRun: (host: string, ownerRepo: string, runId: string) => Promise<CiRunFacts | null>
  /** Which of these profiles hold sign-in cookies for the address (step 7). */
  signedInProfiles: (url: string, candidates: LinkProfileCandidate[]) => Promise<string[]>
  /** The calendar event for a Zoom or Meet link, now or soon. Null without Google or no match. */
  meetingEvent: (url: string) => Promise<MeetingEvent | null>
  /** The page's title, for asking Haiku. Null when it does not answer in time. */
  pageTitle: (url: string) => Promise<string | null>
}
