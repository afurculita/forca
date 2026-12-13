import {
  app,
  BrowserWindow,
  clipboard,
  dialog,
  nativeTheme,
  shell,
  WebContentsView,
  type WebContents
} from 'electron'
import { desktopPreloadPath, desktopRendererHtmlPath } from '../../window/desktop-bundle-paths'
import { sharedPreloadWindowArguments } from '../../window/shared-preload-window-arguments'
import { installPrivilegedWindowNavigationPolicy } from '../../window/security/privileged-window-navigation'
import { isBackgroundLaunch } from '../../window/activation/foreground-activation-policy'
import { browserSessionRegistry } from '../../browser/sessions/profiles/browser-session-registry'
import {
  FLEET_LINK_CHANNELS,
  type FleetLinkSendResult,
  type FleetLinkWindowState
} from '../../../shared/fleet/link-window-types'
import { listLinkWorkspaces, sendToWorkspace } from './link-workspaces'
import { readLinkStore, updateLinkStore } from './link-store'
import { openInSystemBrowser, systemBrowserName } from './system-browser'
import { cascadePosition, installLinkShortcuts, type LinkShortcut } from './link-window-keys'

/** Matches the renderer's top bar; the page sits below it, inset like a card. */
const TOP_BAR_HEIGHT = 46
const PAGE_INSET = 6
const PAGE_RADIUS = 10
const WINDOW_SIZE = { width: 1040, height: 780 }
/** The link window shares no state with the main window; its own session keeps its zoom local. */
const CHROME_PARTITION = 'fleet-link-chrome'

const linkWindows = new Map<number, LinkWindow>()

export function isWebUrl(url: string): boolean {
  return url.startsWith('https://') || url.startsWith('http://')
}

export function linkWindowForSender(sender: WebContents): LinkWindow | undefined {
  return linkWindows.get(sender.id)
}

export function openLinkWindow(url: string): void {
  // Why: each link is its own decision (send or close), so each gets its own window.
  new LinkWindow(url)
}

export class LinkWindow {
  readonly window: BrowserWindow
  private readonly page: WebContentsView
  private pickerOpen = false
  private pageSnapshot: string | null = null

  constructor(url: string) {
    const last = [...linkWindows.values()].map((link) => link.window).at(-1)
    const position = cascadePosition(last, WINDOW_SIZE)
    this.window = new BrowserWindow({
      ...WINDOW_SIZE,
      ...position,
      minWidth: 520,
      minHeight: 380,
      show: false,
      title: 'Forca',
      ...(process.platform === 'darwin'
        ? { titleBarStyle: 'hiddenInset' as const, trafficLightPosition: { x: 16, y: 16 } }
        : { autoHideMenuBar: true }),
      backgroundColor: nativeTheme.shouldUseDarkColors ? '#0a0a0a' : '#ffffff',
      webPreferences: {
        preload: desktopPreloadPath(),
        sandbox: true,
        partition: CHROME_PARTITION,
        webviewTag: false,
        additionalArguments: sharedPreloadWindowArguments()
      }
    })
    const chrome = this.window.webContents
    installPrivilegedWindowNavigationPolicy(chrome)
    chrome.session.setPermissionRequestHandler((_contents, _permission, callback) =>
      callback(false)
    )
    chrome.session.setPermissionCheckHandler(() => false)

    // Why the Default profile: links open signed in, like a normal browser (founder, 2026-12-13).
    this.page = new WebContentsView({
      webPreferences: {
        partition: browserSessionRegistry.resolvePartition(null),
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false
      }
    })
    this.page.setBorderRadius(PAGE_RADIUS)
    this.window.contentView.addChildView(this.page)

    linkWindows.set(chrome.id, this)
    this.installPageHandlers()
    const runShortcut = (shortcut: LinkShortcut): void => this.runShortcut(shortcut)
    installLinkShortcuts(chrome, runShortcut)
    installLinkShortcuts(this.page.webContents, runShortcut)
    this.window.on('resize', () => this.layout())
    this.window.on('closed', () => {
      linkWindows.delete(chrome.id)
      if (!this.page.webContents.isDestroyed()) {
        this.page.webContents.close()
      }
    })
    this.window.once('ready-to-show', () => {
      if (!isBackgroundLaunch()) {
        this.window.show()
        this.page.webContents.focus()
      }
    })

    this.layout()
    this.loadChrome()
    void this.page.webContents.loadURL(url)
  }

  async state(): Promise<FleetLinkWindowState> {
    const contents = this.page.webContents
    const url = contents.getURL()
    const lastWorkspaceId = (await readLinkStore()).lastWorkspaceId
    const target = lastWorkspaceId
      ? ((await listLinkWorkspaces().catch(() => [])).find((w) => w.id === lastWorkspaceId) ?? null)
      : null
    return {
      page: {
        url,
        title: contents.getTitle(),
        host: hostOf(url),
        isLoading: contents.isLoading(),
        canGoBack: contents.navigationHistory.canGoBack(),
        canGoForward: contents.navigationHistory.canGoForward()
      },
      target,
      systemBrowserName: await systemBrowserName(),
      pickerOpen: this.pickerOpen,
      pageSnapshot: this.pickerOpen ? this.pageSnapshot : null
    }
  }

  async send(workspaceId: string | undefined): Promise<FleetLinkSendResult> {
    const id = workspaceId ?? (await readLinkStore()).lastWorkspaceId
    if (!id) {
      await this.setPickerOpen(true)
      return { ok: false, message: 'Choose a workspace first.' }
    }
    try {
      await sendToWorkspace(this.page.webContents.getURL(), id)
    } catch (error) {
      return { ok: false, message: error instanceof Error ? error.message : String(error) }
    }
    await updateLinkStore({ lastWorkspaceId: id })
    this.window.close()
    return { ok: true }
  }

  async openInSystemBrowser(): Promise<void> {
    await openInSystemBrowser(this.page.webContents.getURL())
    this.window.close()
  }

  copyUrl(): void {
    clipboard.writeText(this.page.webContents.getURL())
  }

  async setPickerOpen(open: boolean): Promise<void> {
    if (open === this.pickerOpen) {
      return
    }
    if (open) {
      // A still of the page stays behind the picker; the live page view would cover it.
      this.pageSnapshot = (await this.page.webContents.capturePage()).toDataURL()
    }
    this.pickerOpen = open
    this.page.setVisible(!open)
    if (open) {
      this.window.webContents.focus()
    } else {
      this.page.webContents.focus()
    }
    await this.publishState()
  }

  goBack(): void {
    this.page.webContents.navigationHistory.goBack()
  }

  goForward(): void {
    this.page.webContents.navigationHistory.goForward()
  }

  reload(): void {
    this.page.webContents.reload()
  }

  close(): void {
    this.window.close()
  }

  private async publishState(): Promise<void> {
    if (this.window.isDestroyed()) {
      return
    }
    this.window.webContents.send(FLEET_LINK_CHANNELS.state, await this.state())
  }

  private layout(): void {
    const [width, height] = this.window.getContentSize()
    this.page.setBounds({
      x: PAGE_INSET,
      y: TOP_BAR_HEIGHT,
      width: Math.max(0, width - PAGE_INSET * 2),
      height: Math.max(0, height - TOP_BAR_HEIGHT - PAGE_INSET)
    })
  }

  private loadChrome(): void {
    if (!app.isPackaged && process.env.ELECTRON_RENDERER_URL) {
      void this.window.loadURL(`${process.env.ELECTRON_RENDERER_URL}/fleet-link.html`)
    } else {
      void this.window.loadFile(desktopRendererHtmlPath('fleet-link.html'))
    }
  }

  private installPageHandlers(): void {
    const contents = this.page.webContents
    const publish = (): void => void this.publishState()
    // A link that is a file: Orca's session saves it to Downloads; an empty window would stay behind.
    let hasPage = false
    contents.once('did-navigate', () => {
      hasPage = true
    })
    const closeOnFirstDownload = (
      _event: Electron.Event,
      _item: Electron.DownloadItem,
      source: WebContents
    ): void => {
      if (source.id === contents.id && !hasPage) {
        setImmediate(() => this.close())
      }
    }
    contents.session.on('will-download', closeOnFirstDownload)
    this.window.on('closed', () =>
      contents.session.removeListener('will-download', closeOnFirstDownload)
    )
    contents.on('did-navigate', publish)
    contents.on('did-navigate-in-page', publish)
    contents.on('page-title-updated', publish)
    contents.on('did-start-loading', publish)
    contents.on('did-stop-loading', publish)
    contents.setWindowOpenHandler(({ url }) => {
      if (isWebUrl(url)) {
        openLinkWindow(url)
      } else {
        void this.openOutside(url)
      }
      return { action: 'deny' }
    })
    contents.on('will-navigate', (event, url) => {
      if (!isWebUrl(url) && !url.startsWith('about:')) {
        event.preventDefault()
        void this.openOutside(url)
      }
    })
  }

  /** Non-web links (mailto:, zoommtg:) belong to their own apps; ask first, as browsers do. */
  private async openOutside(url: string): Promise<void> {
    const appName = app.getApplicationNameForProtocol(url)
    if (!appName) {
      return
    }
    const { response } = await dialog.showMessageBox(this.window, {
      type: 'question',
      message: `Open this link in ${appName}?`,
      detail: url.length > 200 ? `${url.slice(0, 200)}…` : url,
      buttons: ['Open', 'Cancel'],
      defaultId: 0,
      cancelId: 1
    })
    if (response === 0) {
      await shell.openExternal(url)
    }
  }

  private runShortcut(shortcut: LinkShortcut): void {
    const actions: Record<LinkShortcut, () => void> = {
      send: () => void this.send(undefined),
      systemBrowser: () => void this.openInSystemBrowser(),
      togglePicker: () => void this.setPickerOpen(!this.pickerOpen),
      close: () => this.close(),
      copyUrl: () => this.copyUrl(),
      reload: () => this.reload(),
      back: () => this.goBack(),
      forward: () => this.goForward()
    }
    actions[shortcut]()
  }
}

function hostOf(url: string): string {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}
