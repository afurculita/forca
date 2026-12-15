import { createServer, type Server } from 'node:http'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only (fleet/plans/browser-containers.md): a container tab has its own cookie jar.
// The server sets a cookie on /set and shows the cookie it got as the page title on /get.

function cookieServer(): Promise<{ server: Server; base: string }> {
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? '/', 'http://x')
    response.setHeader('content-type', 'text/html')
    if (url.pathname === '/set') {
      response.setHeader('set-cookie', `who=${url.searchParams.get('v')}; Path=/`)
      response.end('<title>set</title>')
      return
    }
    const who = /who=([^;]+)/.exec(request.headers.cookie ?? '')?.[1] ?? 'none'
    response.end(`<title>who:${who}</title>`)
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, base: `http://127.0.0.1:${port}` })
    })
  })
}

type Session = { sessionProfileId: string | null; sessionPartition: string | null }

async function openTab(page: Page, url: string, session: Session): Promise<string> {
  const id = await page.evaluate(
    ({ url, session }) => {
      const state = window.__store?.getState()
      const worktreeId = state?.activeWorktreeId ?? ''
      return state?.createBrowserTab(worktreeId, url, { ...session, activate: true })?.id ?? ''
    },
    { url, session }
  )
  expect(id).toBeTruthy()
  return id
}

function tabTitle(page: Page, tabId: string): Promise<string> {
  return page.evaluate(
    (tabId) => window.__store?.getState().browserPagesByWorkspace[tabId]?.[0]?.title ?? '',
    tabId
  )
}

async function titleAfterOpening(page: Page, url: string, session: Session): Promise<string> {
  const tabId = await openTab(page, url, session)
  await expect.poll(() => tabTitle(page, tabId), { timeout: 20_000 }).toMatch(/^(set|who:)/)
  return tabTitle(page, tabId)
}

test('a container tab keeps its own cookies, clears them, and leaves on delete', async ({
  orcaPage
}) => {
  const { server, base } = await cookieServer()
  try {
    await waitForSessionReady(orcaPage)
    const container = await orcaPage.evaluate(() =>
      window.api.fleet?.browserContainers.create('default', {
        name: 'Work',
        color: '#ea580c',
        icon: '💼'
      })
    )
    expect(container?.partition).toMatch(/^persist:/)
    const inContainer = { sessionProfileId: container!.id, sessionPartition: container!.partition }
    const plain = { sessionProfileId: null, sessionPartition: null }

    await titleAfterOpening(orcaPage, `${base}/set?v=plain`, plain)
    await titleAfterOpening(orcaPage, `${base}/set?v=work`, inContainer)
    expect(await titleAfterOpening(orcaPage, `${base}/get`, plain)).toBe('who:plain')
    const workTab = await openTab(orcaPage, `${base}/get`, inContainer)
    await expect.poll(() => tabTitle(orcaPage, workTab), { timeout: 20_000 }).toBe('who:work')

    // The container tab shows its color in the strip, and Settings' profile list hides it.
    await expect(
      orcaPage.locator(`[data-tab-id] [data-forca-container-indicator]`).first()
    ).toBeAttached()

    expect(
      await orcaPage.evaluate(
        (id) => window.api.fleet?.browserContainers.clearData(id),
        container!.id
      )
    ).toBe(true)
    expect(await titleAfterOpening(orcaPage, `${base}/get`, inContainer)).toBe('who:none')
    expect(await titleAfterOpening(orcaPage, `${base}/get`, plain)).toBe('who:plain')

    expect(
      await orcaPage.evaluate((id) => window.api.fleet?.browserContainers.remove(id), container!.id)
    ).toBe(true)
    const left = await orcaPage.evaluate(() => window.api.fleet?.browserContainers.list())
    expect(left?.some((entry) => entry.id === container!.id)).toBe(false)
  } finally {
    server.close()
  }
})
