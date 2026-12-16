import { createServer } from 'node:http'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only: a page's popup (window.open) shows as a card over the tab that opened it,
// inside the Forca window, not as a separate small window. It keeps its opener. "Open as tab"
// moves it to a normal tab; the close button drops it; it hides while its tab is hidden.

type ViewState = { popupViews: number; visible: boolean; windows: number }

test('popup overlay: shows over its tab, opens as a tab, closes', async ({
  electronApp,
  orcaPage
}) => {
  const T = { timeout: 30_000 }
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end(`<title>Page ${request.url}</title><h1>Page ${request.url}</h1>`)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  const base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`
  try {
    await waitForSessionReady(orcaPage)
    const worktreeId = await waitForActiveWorktree(orcaPage)
    const openTab = (url: string) =>
      orcaPage.evaluate(
        ({ worktreeId, url }) =>
          window.__store?.getState().createBrowserTab(worktreeId, url, {
            browserRuntimeEnvironmentId: null
          }),
        { worktreeId, url }
      )
    await openTab(`${base}/opener`)
    await expect
      .poll(
        () =>
          electronApp.evaluate(({ webContents }) =>
            webContents
              .getAllWebContents()
              .some((wc) => wc.getURL().endsWith('/opener') && !wc.isLoading())
          ),
        T
      )
      .toBe(true)
    const windowsBefore = await electronApp.evaluate(
      ({ BrowserWindow }) => BrowserWindow.getAllWindows().length
    )

    const openPopup = (pathname: string) =>
      electronApp.evaluate(async ({ webContents }, url) => {
        const guest = webContents.getAllWebContents().find((wc) => wc.getURL().endsWith('/opener'))
        await guest?.executeJavaScript(
          `void window.open(${JSON.stringify(url)}, '_blank', 'width=500,height=400')`,
          true
        )
      }, `${base}${pathname}`)
    const viewState = (pathname: string): Promise<ViewState> =>
      electronApp.evaluate(({ BrowserWindow, BaseWindow }, pathname) => {
        const views = BrowserWindow.getAllWindows().flatMap((win) =>
          win.contentView.children.filter(
            (view) =>
              'webContents' in view &&
              (view as Electron.WebContentsView).webContents.getURL().endsWith(pathname)
          )
        )
        return {
          popupViews: views.length,
          visible: views.some((view) => view.getVisible()),
          windows: BaseWindow.getAllWindows().length
        }
      }, pathname)

    // A sized window.open from the page: a card inside the Forca window, no new window.
    await openPopup('/popup-one')
    await expect
      .poll(() => viewState('/popup-one'), T)
      .toEqual({
        popupViews: 1,
        visible: true,
        windows: windowsBefore
      })
    // The popup can still reach the page that opened it.
    const hasOpener = await electronApp.evaluate(({ webContents }) => {
      const popup = webContents.getAllWebContents().find((wc) => wc.getURL().endsWith('/popup-one'))
      return popup?.executeJavaScript('window.opener !== null')
    })
    expect(hasOpener).toBe(true)

    // Another tab in front: the card hides with its tab, and comes back with it.
    // Brings the opener's tab back to the front.
    const showOpener = () =>
      orcaPage.evaluate((worktreeId) => {
        const store = window.__store!.getState()
        const page = (store.browserTabsByWorktree[worktreeId] ?? []).find((entry) =>
          entry.url.endsWith('/opener')
        )
        const unified = (store.unifiedTabsByWorktree[worktreeId] ?? []).find(
          (tab) => tab.entityId === page?.id
        )
        if (unified) {
          store.activateTab(unified.id)
          store.focusGroup(worktreeId, unified.groupId)
        }
      }, worktreeId)
    await openTab(`${base}/other`)
    await expect.poll(async () => (await viewState('/popup-one')).visible, T).toBe(false)
    await showOpener()
    await expect.poll(async () => (await viewState('/popup-one')).visible, T).toBe(true)

    // "Open as tab": the card goes and the address opens as a normal Forca tab.
    // The card's header is its own small page; it may still be loading when the card shows.
    const chromeReady = () =>
      electronApp.evaluate(
        ({ webContents }) =>
          webContents
            .getAllWebContents()
            .filter(
              (wc) =>
                decodeURIComponent(wc.getURL()).includes('forca-popup-overlay:') && !wc.isLoading()
            ).length
      )
    const clickChrome = async (id: string) => {
      // One card is open at a time here, so a closed card's header must be gone.
      await expect.poll(chromeReady, T).toBe(1)
      await electronApp.evaluate(({ webContents }, id) => {
        const chrome = webContents
          .getAllWebContents()
          .find((wc) => decodeURIComponent(wc.getURL()).includes('forca-popup-overlay:'))
        return chrome?.executeJavaScript(`document.getElementById(${JSON.stringify(id)}).click()`)
      }, id)
    }
    await clickChrome('tab')
    await expect.poll(async () => (await viewState('/popup-one')).popupViews, T).toBe(0)
    await expect
      .poll(
        () =>
          orcaPage.evaluate(
            (worktreeId) =>
              (window.__store?.getState().browserTabsByWorktree[worktreeId] ?? []).some((tab) =>
                tab.url.endsWith('/popup-one')
              ),
            worktreeId
          ),
        T
      )
      .toBe(true)

    // Back on the opener, a second popup: the close button drops it.
    await showOpener()
    await openPopup('/popup-two')
    await expect.poll(async () => (await viewState('/popup-two')).visible, T).toBe(true)
    await clickChrome('close')
    await expect.poll(async () => (await viewState('/popup-two')).popupViews, T).toBe(0)
  } finally {
    server.close()
  }
})
