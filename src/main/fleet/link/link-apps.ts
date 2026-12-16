import { app, shell } from 'electron'
import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { LinkAppsInstalled } from '../../../shared/fleet/link-routing'
import { isShortLink } from '../../../shared/fleet/link-cleaning'

/**
 * Forca fork (fleet/plans/link-routing.md, step 4): what the router needs from main to clean a
 * link and hand it to a Mac app. Which apps can open their links, Slack's workspace ids, opening
 * an app link, and following a short link to its real address without opening it.
 */

/** App link schemes Forca may open; anything else is refused. */
const APP_SCHEMES = { zoom: 'zoommtg:', figma: 'figma:', slack: 'slack:' } as const

/**
 * E2E tests set FORCA_LINK_APPS_FAKE: every app counts as installed, and app links are written to
 * FORCA_LINK_APPS_OPENED (one per line) instead of launching Zoom or Slack.
 */
function fakeApps(): boolean {
  return Boolean(process.env.FORCA_LINK_APPS_FAKE)
}

export async function installedLinkApps(): Promise<LinkAppsInstalled> {
  if (fakeApps()) {
    return { zoom: true, figma: true, slack: true }
  }
  const has = (scheme: string): boolean =>
    process.platform === 'darwin' && app.getApplicationNameForProtocol(`${scheme}//`) !== ''
  return {
    zoom: has(APP_SCHEMES.zoom),
    figma: has(APP_SCHEMES.figma),
    slack: has(APP_SCHEMES.slack)
  }
}

export function isAppLink(url: string): boolean {
  try {
    const scheme = new URL(url).protocol
    return Object.values(APP_SCHEMES).some((allowed) => allowed === scheme)
  } catch {
    return false
  }
}

export async function openAppLink(url: string): Promise<boolean> {
  if (!isAppLink(url)) {
    return false
  }
  if (fakeApps()) {
    process.env.FORCA_LINK_APPS_OPENED = `${process.env.FORCA_LINK_APPS_OPENED ?? ''}${url}\n`
    return true
  }
  try {
    await shell.openExternal(url)
    return true
  } catch {
    return false
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Slack's workspace ids by address name, from the Slack app's own list. Only the direct-download
 * Slack keeps it outside its sandbox; the App Store one is skipped, so macOS never asks to let
 * Forca read another app's data.
 */
export async function readSlackTeams(): Promise<Record<string, string>> {
  // E2E tests set FORCA_SLACK_TEAMS to `{"acme":"T…"}` instead of Slack's own list.
  const fake = process.env.FORCA_SLACK_TEAMS
  if (fake) {
    const teams: Record<string, string> = {}
    for (const [domain, id] of Object.entries(safeJson(fake))) {
      if (typeof id === 'string') {
        teams[domain] = id
      }
    }
    return teams
  }
  if (process.platform !== 'darwin') {
    return {}
  }
  const file = join(homedir(), 'Library/Application Support/Slack/storage/root-state.json')
  let parsed: unknown
  try {
    parsed = JSON.parse(await readFile(file, 'utf8'))
  } catch {
    return {}
  }
  return slackTeamsFrom(parsed)
}

function safeJson(text: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(text)
    return isRecord(value) ? value : {}
  } catch {
    return {}
  }
}

/** Slack's `root-state.json` → `{ acme: 'T…' }`. */
export function slackTeamsFrom(parsed: unknown): Record<string, string> {
  const workspaces = isRecord(parsed) ? parsed.workspaces : null
  const teams: Record<string, string> = {}
  if (!isRecord(workspaces)) {
    return teams
  }
  for (const workspace of Object.values(workspaces)) {
    if (
      isRecord(workspace) &&
      typeof workspace.domain === 'string' &&
      typeof workspace.id === 'string' &&
      /^[TE][A-Z0-9]+$/.test(workspace.id)
    ) {
      teams[workspace.domain.toLowerCase()] = workspace.id
    }
  }
  return teams
}

// A short link is followed at most this many hops, within this time; past it the link stays.
const MAX_HOPS = 5
const EXPAND_TIMEOUT_MS = 2500

/**
 * Follows a short link's redirects (bit.ly, t.co…) by asking only for headers, and gives the
 * address it ends at. Not a short link, or no answer in time: the link itself.
 */
export async function expandShortLink(url: string): Promise<string> {
  if (!isShortLink(url)) {
    return url
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), EXPAND_TIMEOUT_MS)
  let current = url
  try {
    for (let hop = 0; hop < MAX_HOPS; hop++) {
      // Node's fetch (not net.fetch) hands back the 3xx itself with redirect: 'manual'.
      const response = await fetch(current, {
        method: 'HEAD',
        redirect: 'manual',
        signal: controller.signal
      })
      const location = response.headers.get('location')
      if (response.status < 300 || response.status >= 400 || !location) {
        break
      }
      const next = new URL(location, current)
      if (next.protocol !== 'https:' && next.protocol !== 'http:') {
        break
      }
      current = next.href
      if (!isShortLink(current)) {
        break
      }
    }
  } catch {
    // No answer in time, or offline: keep what was found so far.
  } finally {
    clearTimeout(timer)
  }
  return current
}
