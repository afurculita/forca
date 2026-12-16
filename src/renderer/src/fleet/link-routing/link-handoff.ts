import { cleanLink, isShortLink } from '../../../../shared/fleet/link-cleaning'
import type { LinkAppsInstalled } from '../../../../shared/fleet/link-routing'
import { appLinkFor, type MacApp, type SlackTeams } from './app-links'
import type { SmartRoutes } from './link-routing-store'

/**
 * Forca fork (fleet/plans/link-routing.md, step 4): a link is cleaned before it is routed, and
 * Zoom, Figma and Slack links go to their Mac apps (Meet to your other browser), each with its
 * own switch in Settings › Links.
 */

/** A link handed to an app instead of a tab. */
export type Handoff = { app: MacApp; appUrl: string } | { app: 'meet' }

// Installed apps and Slack workspaces change rarely; ask main again after this.
const FACTS_KEEP_MS = 60_000

type Facts = { installed: LinkAppsInstalled; slackTeams: SlackTeams; at: number }

let facts: Facts | null = null

async function readFacts(): Promise<Facts> {
  if (facts && Date.now() - facts.at < FACTS_KEEP_MS) {
    return facts
  }
  const api = window.api.fleet?.linkRouting
  const [installed, slackTeams] = await Promise.all([
    api?.installedApps().catch(() => null),
    api?.slackTeams().catch(() => null)
  ])
  facts = {
    installed: installed ?? { zoom: false, figma: false, slack: false },
    slackTeams: slackTeams ?? {},
    at: Date.now()
  }
  return facts
}

/** The link as routing should see it: out of safe-link wrappers, short links followed, no tracking. */
export async function prepareLink(
  url: string,
  smart: Pick<SmartRoutes, 'clean' | 'expand'>
): Promise<string> {
  let next = smart.clean ? cleanLink(url) : url
  if (smart.expand && isShortLink(next)) {
    const expanded = await window.api.fleet?.linkRouting.expandShortLink(next).catch(() => next)
    next = expanded ?? next
    if (smart.clean) {
      next = cleanLink(next)
    }
  }
  return next
}

const SWITCH: Record<Handoff['app'], keyof SmartRoutes> = {
  zoom: 'zoomApp',
  meet: 'meetBrowser',
  figma: 'figmaApp',
  slack: 'slackApp'
}

/** The app this link should open in, when its switch is on and the app is here. */
export async function handoffFor(url: string, smart: SmartRoutes): Promise<Handoff | null> {
  const quick = appLinkFor(url)
  const maybeSlack = !quick && /\.slack\.com$|^slack\.com$/.test(safeHost(url))
  if (!quick && !maybeSlack) {
    return null
  }
  const { installed, slackTeams } = await readFacts()
  const link = quick ?? appLinkFor(url, slackTeams)
  if (!link || !smart[SWITCH[link.app]]) {
    return null
  }
  if (link.app === 'meet') {
    return link
  }
  return installed[link.app] ? link : null
}

function safeHost(url: string): string {
  try {
    return new URL(url).hostname
  } catch {
    return ''
  }
}

/** For tests: forget the cached app facts. */
export function forgetHandoffFacts(): void {
  facts = null
}

/** How each app is named in the chip and Try a link. Product names, not translated. */
export const HANDOFF_APP_NAMES: Record<MacApp, string> = {
  zoom: 'Zoom',
  figma: 'Figma',
  slack: 'Slack'
}
