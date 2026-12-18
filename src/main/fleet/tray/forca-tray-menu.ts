// Forca fork: the menu bar menu says Forca and helps: the chats that need you (a click opens
// the chat), how many agents work, and quick ways in (new chat, go to, tasks).
// Hook: setTrayMenu in src/main/tray/system-tray.ts passes upstream's menu through here.
import { translateMain } from '../../i18n/main-i18n'
import { mainWindowWebContents } from '../../window/app-window-registry'
import { sendOpenWorktreePalette } from '../../startup/main-window/main-window-menu-overlays'
import {
  FLEET_TRAY_CHANNELS,
  FORCA_TRAY_CHAT_ACTIONS,
  type TrayCommand,
  type TrayDigest
} from '../../../shared/fleet/tray/tray-digest'
import type { TrayMenuItem } from '../../tray/mac-menu-bar-tray'
import { currentTrayDigest } from './tray-digest-store'

export type ForcaTrayOptions = {
  isDevInstance: boolean
  devInstanceLabel: string | null
  onOpen: () => void
}

function safe(action: () => void): () => void {
  return () => {
    try {
      action()
    } catch (error) {
      console.error('[forca-tray] menu action failed', error)
    }
  }
}

/** Shows the window, then tells it what was picked. */
function command(opts: ForcaTrayOptions, next: TrayCommand): () => void {
  return safe(() => {
    opts.onOpen()
    const contents = mainWindowWebContents()
    if (contents && !contents.isDestroyed()) {
      contents.send(FLEET_TRAY_CHANNELS.command, next)
    }
  })
}

/** A title row: a section header on macOS, a greyed row elsewhere. */
function title(label: string): TrayMenuItem {
  return process.platform === 'darwin' ? { type: 'header', label } : { label, enabled: false }
}

function chatState(state: 'waiting' | 'done'): string {
  return state === 'waiting'
    ? translateMain('fleet.tray.waiting', 'Waiting for you')
    : translateMain('fleet.tray.finished', 'Finished')
}

export function digestItems(digest: TrayDigest, opts: ForcaTrayOptions): TrayMenuItem[] {
  const items: TrayMenuItem[] = []
  if (digest.chats.length > 0) {
    items.push(title(translateMain('fleet.tray.needsYou', 'Needs you')))
    digest.chats.forEach((chat, index) => {
      items.push({
        id: FORCA_TRAY_CHAT_ACTIONS[index],
        label: chat.title,
        sublabel: chat.place ? `${chatState(chat.state)} · ${chat.place}` : chatState(chat.state),
        click: command(opts, { kind: 'chat', key: chat.key })
      })
    })
    if (digest.more > 0) {
      items.push({
        id: 'open',
        label: translateMain('fleet.tray.more', '{{count}} more…', { count: digest.more }),
        click: safe(opts.onOpen)
      })
    }
  }
  if (digest.working > 0) {
    items.push({
      label: translateMain('fleet.tray.working', 'Agents working: {{count}}', {
        count: digest.working
      }),
      enabled: false
    })
  } else if (digest.chats.length === 0) {
    items.push({ label: translateMain('fleet.tray.allQuiet', 'All quiet'), enabled: false })
  }
  return items
}

function quickItems(opts: ForcaTrayOptions): TrayMenuItem[] {
  return [
    {
      id: 'forca-new-chat',
      label: translateMain('fleet.tray.newChat', 'New Chat'),
      click: command(opts, { kind: 'new-chat' })
    },
    {
      id: 'forca-go-to',
      label: translateMain('fleet.tray.goTo', 'Go to…'),
      click: safe(() => {
        opts.onOpen()
        sendOpenWorktreePalette()
      })
    },
    {
      id: 'forca-tasks',
      label: translateMain('fleet.tray.tasks', 'Tasks'),
      click: command(opts, { kind: 'tasks' })
    }
  ]
}

/** Upstream's menu with Forca's header, the chats that need you and the quick actions. */
export function forcaTrayMenu(upstream: TrayMenuItem[], opts: ForcaTrayOptions): TrayMenuItem[] {
  const openIndex = upstream.findIndex((item) => item.id === 'open')
  if (openIndex === -1) {
    return upstream
  }
  const header: TrayMenuItem[] = opts.isDevInstance
    ? [
        title(
          opts.devInstanceLabel
            ? translateMain('fleet.tray.devTitle', 'Forca Dev · {{label}}', {
                label: opts.devInstanceLabel
              })
            : translateMain('fleet.tray.devTitleBare', 'Forca Dev')
        )
      ]
    : []
  return [
    ...header,
    ...digestItems(currentTrayDigest(), opts),
    { type: 'separator' },
    upstream[openIndex],
    ...quickItems(opts),
    // Upstream's rows after Open (Settings, updates, quit); its dev header is replaced above.
    ...upstream.slice(openIndex + 1)
  ]
}
