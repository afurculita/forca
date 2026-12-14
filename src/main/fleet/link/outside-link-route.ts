import { focusExistingWindow } from '../../startup/main-window/main-window-actions'
import { isBackgroundLaunch } from '../../window/activation/foreground-activation-policy'
import { FLEET_SPACE_FOLDER_CHANNELS } from '../../../shared/fleet/spaces/space-folders-ipc'
import { spaceLinkHandler } from '../spaces/space-folders-ipc'
import { openLinkWindow } from './link-window'

// How long a link waits at start for the window to say where links go, before the link window.
const START_WAIT_MS = 15_000

const waiting: string[] = []
let modeKnown = false
let timer: ReturnType<typeof setTimeout> | null = null

function deliver(url: string): void {
  const handler = spaceLinkHandler()
  if (!handler) {
    openLinkWindow(url)
    return
  }
  handler.send(FLEET_SPACE_FOLDER_CHANNELS.openLink, url)
  focusExistingWindow({ background: isBackgroundLaunch() })
}

function flush(): void {
  if (timer) {
    clearTimeout(timer)
    timer = null
  }
  for (const url of waiting.splice(0)) {
    deliver(url)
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
export function routeOutsideLink(url: string): void {
  if (modeKnown) {
    deliver(url)
    return
  }
  waiting.push(url)
  timer ??= setTimeout(() => {
    timer = null
    for (const queued of waiting.splice(0)) {
      openLinkWindow(queued)
    }
  }, START_WAIT_MS)
}
