/**
 * Forca fork (fleet/plans/link-routing.md, step 4): Zoom, Figma and Slack links open in their Mac
 * apps, through each app's own link scheme. A Google Meet link has no Mac app; it goes to your
 * other browser, where your Google sign-in, camera and microphone already work. Pure.
 */

export type MacApp = 'zoom' | 'figma' | 'slack'

export type AppLink = { app: MacApp; appUrl: string } | { app: 'meet' }

/** Slack workspace ids by their address name (`acme` in `acme.slack.com`), from Slack's files. */
export type SlackTeams = Readonly<Record<string, string>>

function parse(href: string): URL | null {
  try {
    const url = new URL(href)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null
  } catch {
    return null
  }
}

function hostIs(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`)
}

function zoomLink(url: URL): AppLink | null {
  if (!hostIs(url.hostname, 'zoom.us') && !hostIs(url.hostname, 'zoomgov.com')) {
    return null
  }
  const id = /^\/(?:j|w|wc\/join|wc)\/(\d{9,12})(?:\/|$)/.exec(url.pathname)?.[1]
  if (!id) {
    return null
  }
  const query = new URLSearchParams({ action: 'join', confno: id })
  const pwd = url.searchParams.get('pwd')
  if (pwd) {
    query.set('pwd', pwd)
  }
  return { app: 'zoom', appUrl: `zoommtg://${url.hostname}/join?${query.toString()}` }
}

function meetLink(url: URL): AppLink | null {
  return url.hostname === 'meet.google.com' &&
    (/^\/[a-z]{3}-[a-z]{4}-[a-z]{3}\/?$/.test(url.pathname) || url.pathname.startsWith('/lookup/'))
    ? { app: 'meet' }
    : null
}

const FIGMA_KINDS = new Set(['file', 'design', 'board', 'proto', 'slides', 'deck'])

function figmaLink(url: URL): AppLink | null {
  if (url.hostname !== 'figma.com' && url.hostname !== 'www.figma.com') {
    return null
  }
  const [kind, key] = url.pathname.split('/').filter(Boolean)
  if (!kind || !key || !FIGMA_KINDS.has(kind)) {
    return null
  }
  // figma://file/KEY/Name?node-id=… is the same address under the app's scheme.
  return { app: 'figma', appUrl: `figma:/${url.pathname}${url.search}${url.hash}` }
}

/** `p1700000000123456` → `1700000000.123456`. */
function messageTs(part: string | undefined): string | null {
  const digits = part && /^p(\d{16})$/.exec(part)?.[1]
  return digits ? `${digits.slice(0, 10)}.${digits.slice(10)}` : null
}

function slackChannel(
  team: string,
  channel: string,
  message: string | null,
  thread: string | null
): AppLink {
  const query = new URLSearchParams({ team, id: channel })
  if (message) {
    query.set('message', message)
  }
  if (thread) {
    query.set('thread_ts', thread)
  }
  return { app: 'slack', appUrl: `slack://channel?${query.toString()}` }
}

function slackLink(url: URL, teams: SlackTeams): AppLink | null {
  const host = url.hostname
  if (!hostIs(host, 'slack.com')) {
    return null
  }
  const parts = url.pathname.split('/').filter(Boolean)
  if (host === 'app.slack.com') {
    const [client, team, channel] = parts
    return client === 'client' && team?.startsWith('T') && channel
      ? slackChannel(team, channel, null, null)
      : null
  }
  if (host === 'slack.com' && parts[0] === 'app_redirect') {
    const team = url.searchParams.get('team')
    const channel = url.searchParams.get('channel')
    return team && channel ? slackChannel(team, channel, null, null) : null
  }
  const team = teams[host.slice(0, -'.slack.com'.length).split('.')[0] ?? '']
  if (!team) {
    return null
  }
  if (parts[0] === 'archives' && parts[1]) {
    return slackChannel(team, parts[1], messageTs(parts[2]), url.searchParams.get('thread_ts'))
  }
  if (parts[0] === 'team' && parts[1]) {
    const query = new URLSearchParams({ team, id: parts[1] })
    return { app: 'slack', appUrl: `slack://user?${query.toString()}` }
  }
  return null
}

/** The Mac app a link belongs to, if Forca knows how to open it there. */
export function appLinkFor(href: string, slackTeams: SlackTeams = {}): AppLink | null {
  const url = parse(href)
  if (!url) {
    return null
  }
  return zoomLink(url) ?? meetLink(url) ?? figmaLink(url) ?? slackLink(url, slackTeams)
}
