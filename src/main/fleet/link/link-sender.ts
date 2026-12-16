import { runProcess } from '@orca/process-host'
import { homedir } from 'node:os'
import { createNonSecureContextUuid } from '../../../shared/identifiers/non-secure-context-uuid'
import type { LinkSender } from '../../../shared/fleet/link-routing'
import { parseAppInfo, parseVisibleApps, senderWindowTitle } from './link-sender-parse'

/**
 * Forca fork (fleet/plans/link-routing.md, step 3, "who sent it"): the app in front when an
 * outside link came, Forca left out. `lsappinfo` lists apps front to back and needs no
 * permission. The window title (the Slack channel, the email subject) comes from Forca's
 * computer-use helper, only when it already has Accessibility; it never asks for it.
 */

// lsappinfo answers in a few milliseconds; a link never waits long for it.
const LSAPPINFO_TIMEOUT_MS = 800
// Forca may already be in front when the link comes, so look a little further down the list.
const APPS_TO_CHECK = 3
// A title is asked for right after the link comes; older arrivals are dropped.
const ARRIVAL_KEEP_MS = 2 * 60_000
const ACCESS_GRANTED_KEEP_MS = 10 * 60_000
const ACCESS_DENIED_KEEP_MS = 60_000

type Arrival = { bundleId: string; at: number; title: Promise<string | null> | null }

const arrivals = new Map<string, Arrival>()
let access: { granted: boolean; until: number } | null = null

async function lsappinfo(args: string[]): Promise<string> {
  const result = await runProcess({
    program: '/usr/bin/lsappinfo',
    args,
    cwd: homedir(),
    env: process.env,
    timeoutMs: LSAPPINFO_TIMEOUT_MS
  })
  return result.code === 0 ? result.stdout : ''
}

/** E2E tests set FORCA_LINK_SENDER to `{"name","bundleId","title"}` instead of the real front app. */
function fakeSender(): { name: string; bundleId: string; title: string | null } | null {
  const raw = process.env.FORCA_LINK_SENDER
  if (!raw) {
    return null
  }
  try {
    const value: unknown = JSON.parse(raw)
    if (
      value &&
      typeof value === 'object' &&
      'name' in value &&
      'bundleId' in value &&
      typeof value.name === 'string' &&
      typeof value.bundleId === 'string'
    ) {
      const title = 'title' in value && typeof value.title === 'string' ? value.title : null
      return { name: value.name, bundleId: value.bundleId, title }
    }
  } catch {
    // Not JSON: no fake sender.
  }
  return null
}

function remember(bundleId: string, title: Promise<string | null> | null): string {
  const now = Date.now()
  for (const [id, arrival] of arrivals) {
    if (now - arrival.at > ARRIVAL_KEEP_MS) {
      arrivals.delete(id)
    }
  }
  const arrivalId = createNonSecureContextUuid()
  arrivals.set(arrivalId, { bundleId, at: now, title })
  return arrivalId
}

/** The app that sent a link that just came. Null off the Mac or when only Forca is in front. */
export async function readLinkSender(): Promise<LinkSender | null> {
  const fake = fakeSender()
  if (fake) {
    return {
      name: fake.name,
      bundleId: fake.bundleId,
      arrivalId: remember(fake.bundleId, Promise.resolve(fake.title))
    }
  }
  if (process.platform !== 'darwin') {
    return null
  }
  try {
    const apps = parseVisibleApps(await lsappinfo(['visibleProcessList'])).slice(0, APPS_TO_CHECK)
    for (const app of apps) {
      const info = parseAppInfo(
        await lsappinfo(['info', '-only', 'bundleid', '-only', 'pid', app.asn])
      )
      if (!info || info.pid === process.pid) {
        continue
      }
      return { name: app.name, bundleId: info.bundleId, arrivalId: remember(info.bundleId, null) }
    }
  } catch {
    // No sender clue; the link still goes where the other clues say.
  }
  return null
}

async function hasAccessibility(): Promise<boolean> {
  if (access && Date.now() < access.until) {
    return access.granted
  }
  let granted = false
  try {
    const { computerUsePermissionStatusGate } =
      await import('../../computer/macos-permissions/macos-computer-use-permission-status-gate')
    const status = await computerUsePermissionStatusGate.peek()
    granted = status.permissions.some(
      (permission) => permission.id === 'accessibility' && permission.status === 'granted'
    )
  } catch {
    granted = false
  }
  access = {
    granted,
    until: Date.now() + (granted ? ACCESS_GRANTED_KEEP_MS : ACCESS_DENIED_KEEP_MS)
  }
  return granted
}

async function readTitle(bundleId: string): Promise<string | null> {
  if (process.platform !== 'darwin' || !(await hasAccessibility())) {
    return null
  }
  try {
    const { callComputerSidecarListWindows } =
      await import('../../computer/sidecar-transport/sidecar-client')
    return senderWindowTitle(await callComputerSidecarListWindows({ app: bundleId }))
  } catch {
    // Computer use is off for this team, or the helper is missing: no title clue.
    return null
  }
}

/** The sender's front window title for a link that came, read once and shared. */
export function linkSenderTitle(arrivalId: string): Promise<string | null> {
  const arrival = arrivals.get(arrivalId)
  if (!arrival) {
    return Promise.resolve(null)
  }
  arrival.title ??= readTitle(arrival.bundleId)
  return arrival.title
}
