import { focusExistingWindow } from '../../startup/main-window/main-window-actions'
import { isBackgroundLaunch } from '../../window/activation/foreground-activation-policy'
import { FLEET_SPACE_FOLDER_CHANNELS } from '../../../shared/fleet/spaces/space-folders-ipc'
import { spaceLinkHandler } from '../spaces/space-folders-ipc'
import type { LinkSender } from '../../../shared/fleet/link-routing'
import { openLinkWindow } from './link-window'
import { readLinkSender } from './link-sender'

// How long a link waits at start for the window to say where links go, before the link window.
const START_WAIT_MS = 15_000

type Incoming = { url: string; sender: LinkSender | null }

const waiting: Incoming[] = []
let modeKnown = false
let timer: ReturnType<typeof setTimeout> | null = null

function deliver({ url, sender }: Incoming): void {
  const handler = spaceLinkHandler()
  if (!handler) {
    openLinkWindow(url)
    return
  }
  handler.send(FLEET_SPACE_FOLDER_CHANNELS.openLink, url, sender)
  focusExistingWindow({ background: isBackgroundLaunch() })
}

function flush(): void {
  if (timer) {
    clearTimeout(timer)
    timer = null
  }
  for (const incoming of waiting.splice(0)) {
    deliver(incoming)
  }
}

/** The window said where outside links go (space tabs or the link window). */
export function outsideLinkModeKnown(): void {
  modeKnown = true
  flush()
}

/**
 * A link from another app: a tab in the current space when the window takes links that way,
 * else the link window. At start it waits for the window to say which.
 */
export async function routeOutsideLink(url: string): Promise<void> {
  // Read at once: the app in front now is the one the link came from.
  const incoming = { url, sender: await readLinkSender() }
  if (modeKnown) {
    deliver(incoming)
    return
  }
  waiting.push(incoming)
  timer ??= setTimeout(() => {
    timer = null
    for (const queued of waiting.splice(0)) {
      openLinkWindow(queued.url)
    }
  }, START_WAIT_MS)
}
