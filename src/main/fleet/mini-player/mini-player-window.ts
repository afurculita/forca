// Forca fork: the mini player's own window, over every app and on every Mac desktop
// (fleet/plans/media-player.md, step 4). For video it is a controls bar joined to Chromium's
// picture-in-picture window; for sound it is a pill near the top of the screen. Where it goes and
// how it drags lives in mini-player-place.ts. The main window owns the page that plays; this file
// only passes state and commands between the two.
import { app, BrowserWindow, ipcMain, screen } from 'electron'
import { desktopPreloadPath, desktopRendererHtmlPath } from '../../window/desktop-bundle-paths'
import { sharedPreloadWindowArguments } from '../../window/shared-preload-window-arguments'
import { installPrivilegedWindowNavigationPolicy } from '../../window/security/privileged-window-navigation'
import { mainWindow } from '../../window/app-window-registry'
import {
  FLEET_MINI_PLAYER_CHANNELS as CHANNELS,
  barBoundsAlone,
  parseMiniPlayerCommand,
  parseMiniPlayerDrag,
  parseMiniPlayerMode,
  parseMiniPlayerState,
  pillBounds,
  type Box,
  type MiniPlayerCommand,
  type MiniPlayerMode,
  type MiniPlayerState
} from '../../../shared/fleet/mini-player/mini-player'
import type { VideoSide } from '../../../shared/fleet/mini-player/mini-player-place'
import { createMiniPlacer, type MiniPlacer } from './mini-player-place'

const PARTITION = 'fleet-mini-player'

let window: BrowserWindow | null = null
let mode: MiniPlayerMode = 'audio'
let state: MiniPlayerState | null = null
let alwaysOnTop = true
let placer: MiniPlacer | null = null
let videoSide: VideoSide | null = null

function workAreaNear(point: { x: number; y: number }): Box {
  return screen.getDisplayNearestPoint(point).workArea
}

function windowId(win: BrowserWindow): number | null {
  // "window:<CGWindowID>:0" on the Mac.
  const id = Number(win.getMediaSourceId().split(':')[1])
  return Number.isFinite(id) ? id : null
}

function boundsForMode(next: MiniPlayerMode): Box {
  const area = workAreaNear(screen.getCursorScreenPoint())
  return next === 'video' ? barBoundsAlone(area) : pillBounds(area)
}

function setOnTop(win: BrowserWindow, on: boolean): void {
  // 'floating' keeps it over other apps' windows, like Chromium's own video window.
  win.setAlwaysOnTop(on, 'floating')
  // skipTransformProcessType: without it, Electron briefly turns Forca into a
  // background app on the Mac, so macOS hands focus to another app (like Mail).
  win.setVisibleOnAllWorkspaces(on, { visibleOnFullScreen: true, skipTransformProcessType: true })
}

function load(win: BrowserWindow): void {
  if (!app.isPackaged && process.env.ELECTRON_RENDERER_URL) {
    void win.loadURL(`${process.env.ELECTRON_RENDERER_URL}/fleet-mini-player.html`)
  } else {
    void win.loadFile(desktopRendererHtmlPath('fleet-mini-player.html'))
  }
}

function stateForMini(current: MiniPlayerState): MiniPlayerState {
  return { ...current, mode, alwaysOnTop, ...(videoSide ? { videoSide } : {}) }
}

function publish(): void {
  if (window && !window.isDestroyed()) {
    window.webContents.send(CHANNELS.state, state ? stateForMini(state) : null)
  }
}

function tellMain(channel: string, payload?: MiniPlayerCommand): void {
  const contents = mainWindow()?.webContents
  if (contents && !contents.isDestroyed()) {
    contents.send(channel, payload)
  }
}

function bringMainToFront(): void {
  const main = mainWindow()
  if (!main || main.isDestroyed()) {
    return
  }
  if (main.isMinimized()) {
    main.restore()
  }
  main.show()
  main.focus()
  app.focus({ steal: true })
}

export function closeMiniPlayer(): void {
  if (window && !window.isDestroyed()) {
    window.close()
  }
}

export function openMiniPlayer(next: MiniPlayerMode): void {
  const changed = next !== mode
  mode = next
  if (window && !window.isDestroyed()) {
    if (changed) {
      window.setBounds(boundsForMode(next))
      placer?.setMode(next)
    }
    window.showInactive()
    publish()
    return
  }
  const win = new BrowserWindow({
    ...boundsForMode(next),
    show: false,
    frame: false,
    transparent: true,
    resizable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    // The first click on the player drags it or presses a button, even with another app in front.
    acceptFirstMouse: true,
    hasShadow: true,
    title: 'Forca mini player',
    webPreferences: {
      preload: desktopPreloadPath(),
      sandbox: true,
      partition: PARTITION,
      webviewTag: false,
      additionalArguments: sharedPreloadWindowArguments()
    }
  })
  window = win
  installPrivilegedWindowNavigationPolicy(win.webContents)
  win.webContents.session.setPermissionRequestHandler((_contents, _permission, callback) =>
    callback(false)
  )
  setOnTop(win, alwaysOnTop)
  win.once('ready-to-show', () => {
    if (!win.isDestroyed()) {
      // Why inactive: the mini player must not take the keyboard from the app in front.
      win.showInactive()
    }
  })
  const ownPlacer = createMiniPlacer(win, windowId(win), (side) => {
    videoSide = side
    // Joined to the video, the bar's shadow would fall on the video as a dark strip.
    if (!win.isDestroyed()) {
      win.setHasShadow(side === null)
    }
    publish()
  })
  placer = ownPlacer
  win.on('closed', () => {
    ownPlacer.stop()
    if (placer === ownPlacer) {
      placer = null
      videoSide = null
    }
    if (window === win) {
      window = null
      state = null
    }
    tellMain(CHANNELS.closed)
  })
  ownPlacer.setMode(next)
  load(win)
}

function runCommand(command: MiniPlayerCommand): void {
  switch (command.type) {
    case 'alwaysOnTop':
      alwaysOnTop = command.on
      if (window && !window.isDestroyed()) {
        setOnTop(window, command.on)
      }
      publish()
      return
    case 'close':
      // Closing the mini player stops what plays; going to the page keeps it playing.
      tellMain(CHANNELS.run, { type: 'pause' })
      closeMiniPlayer()
      return
    case 'goToPage':
    case 'openPanel':
      bringMainToFront()
      tellMain(CHANNELS.run, command)
      if (command.type === 'goToPage') {
        closeMiniPlayer()
      }
      return
    case 'play':
    case 'pause':
    case 'toggle':
    case 'next':
    case 'previous':
    case 'seekTo':
    case 'seekBy':
    case 'rate':
    case 'volume':
    case 'mute':
    case 'captions':
    case 'loop':
    case 'quality':
    case 'skipSponsors':
      // The page lives in the main window; it runs these.
      tellMain(CHANNELS.run, command)
  }
}

export function registerMiniPlayerIpc(): void {
  ipcMain.on(CHANNELS.open, (event, raw: unknown) => {
    const next = parseMiniPlayerMode(raw)
    if (next && event.sender === mainWindow()?.webContents) {
      openMiniPlayer(next)
    }
  })
  ipcMain.on(CHANNELS.update, (event, raw: unknown) => {
    if (event.sender !== mainWindow()?.webContents) {
      return
    }
    if (raw === null) {
      closeMiniPlayer()
      return
    }
    const next = parseMiniPlayerState(raw)
    if (next) {
      state = next
      publish()
    }
  })
  ipcMain.handle(CHANNELS.getState, (event) =>
    window && event.sender === window.webContents && state ? stateForMini(state) : null
  )
  ipcMain.on(CHANNELS.layout, (event) => {
    if (event.sender === mainWindow()?.webContents) {
      placer?.layoutChanged()
    }
  })
  ipcMain.on(CHANNELS.drag, (event, raw: unknown) => {
    if (!window || event.sender !== window.webContents) {
      return
    }
    const drag = parseMiniPlayerDrag(raw)
    if (drag) {
      placer?.drag(drag)
    }
  })
  ipcMain.on(CHANNELS.command, (event, raw: unknown) => {
    if (!window || event.sender !== window.webContents) {
      return
    }
    const command = parseMiniPlayerCommand(raw)
    if (command) {
      runCommand(command)
    }
  })
}
