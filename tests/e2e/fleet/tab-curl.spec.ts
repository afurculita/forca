import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { getTerminalContentForPtyId } from '../terminal/lifecycle/terminal-pty-readiness'
import { listen, openNetworkMenu, openTab, runIn } from './tab-network-pages'

// Forca fork only (LOCAL-275): a recorded request copies as a curl command that sends the same
// body (quotes, $, backticks and line breaks intact), without sign-in headers unless asked, and
// replays in a new terminal of the tab's workspace: typed only, or run after a second click.

type Hit = { body: string; auth: string; cookie: string }

// Async on purpose: the test server answers from this same process.
const run = promisify(execFile)

/** Runs a copied command; curl's own --max-time keeps a broken one from hanging the test. */
function runCurl(command: string): Promise<unknown> {
  return run('bash', ['-c', `${command} --silent --max-time 20 --output /dev/null`], {
    timeout: 30_000
  })
}

/** Every terminal pty of the active workspace. */
function terminalPtys(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const state = window.__store?.getState()
    const tabs = state?.tabsByWorktree[state.activeWorktreeId ?? ''] ?? []
    return tabs.flatMap((tab) => state?.ptyIdsByTabId[tab.id] ?? [])
  })
}

test('copy as curl and replay in a terminal', async ({ orcaPage, electronApp }) => {
  // Why: a page, two copies, and two terminals that start a shell each.
  test.setTimeout(180_000)
  const hits: Hit[] = []
  const site = await listen((request, response) => {
    if (request.url === '/api/echo') {
      let body = ''
      request.on('data', (chunk: Buffer) => (body += chunk.toString('utf8')))
      request.on('end', () => {
        hits.push({
          body,
          auth: request.headers.authorization ?? '',
          cookie: request.headers.cookie ?? ''
        })
        response.writeHead(200, { 'content-type': 'application/json' }).end('{"ok":true}')
      })
      return
    }
    response
      .writeHead(200, { 'content-type': 'text/html' })
      .end('<!doctype html><title>Echo</title>')
  })
  const page = `http://127.0.0.1:${site.port}/`
  const note = 'it\'s $HOME `id` \\n\nnext "line"'
  const body = JSON.stringify({ note })
  const send = () =>
    runIn(
      electronApp,
      page,
      `document.cookie = 'sid=abc'; fetch('/api/echo', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer t0k' }, body: ${JSON.stringify(body)} }).then((r) => r.status)`
    ).catch(() => 0)
  const clipboard = () => electronApp.evaluate(({ clipboard }) => clipboard.readText())
  try {
    await waitForSessionReady(orcaPage)
    const browserTabId = await openTab(orcaPage, page)
    expect(browserTabId).not.toBe('')
    await expect.poll(send, { timeout: 30_000 }).toBe(200)

    await openNetworkMenu(orcaPage)
    await orcaPage.locator('[data-forca-tab-requests-item]:visible').click()
    const requests = orcaPage.locator('[data-forca-tab-requests-dialog]:visible')
    const row = requests.locator(`[data-forca-tab-request-row="${page}api/echo"]`)
    await expect
      .poll(
        async () => {
          await send()
          return row.count()
        },
        { timeout: 30_000 }
      )
      .toBeGreaterThan(0)

    // Without secrets: the same body, no Authorization or cookie.
    await row.first().click({ button: 'right' })
    await orcaPage.locator('[data-forca-tab-request-action="curl"]:visible').click()
    await expect.poll(clipboard).toContain('--data-raw')
    const plain = await clipboard()
    expect(plain).not.toContain('t0k')
    expect(plain).not.toContain('sid=abc')
    await runCurl(plain)
    expect(hits.at(-1)).toEqual({ body, auth: '', cookie: '' })

    // With secrets ticked: they go too.
    await requests.locator('[data-forca-tab-requests-secrets]').click()
    await row.first().click({ button: 'right' })
    await orcaPage.locator('[data-forca-tab-request-action="curl"]:visible').click()
    await expect.poll(clipboard).toContain('t0k')
    await runCurl(await clipboard())
    expect(hits.at(-1)).toEqual({ body, auth: 'Bearer t0k', cookie: 'sid=abc' })

    // Replay, typed only: the command waits at a new terminal's prompt.
    const before = await terminalPtys(orcaPage)
    await row.first().click({ button: 'right' })
    await orcaPage.locator('[data-forca-tab-request-action="replay"]:visible').click()
    const replay = orcaPage.locator('[data-forca-tab-replay-dialog]:visible')
    await expect(replay.getByLabel('Command')).toHaveValue(/^curl 'http/)
    await replay.getByRole('button', { name: 'Type in terminal' }).click()
    let typedPty = ''
    await expect
      .poll(
        async () => {
          for (const ptyId of await terminalPtys(orcaPage)) {
            if (!before.includes(ptyId)) {
              const text = await getTerminalContentForPtyId(orcaPage, ptyId, 8_000)
              if (text.includes('/api/echo')) {
                typedPty = ptyId
              }
            }
          }
          return typedPty
        },
        { timeout: 60_000 }
      )
      .not.toBe('')
    const hitsAfterTyping = hits.length

    // Replay, run: the request reaches the server again. The terminal took the pane; bring the
    // page back first.
    await orcaPage.evaluate((tabId) => {
      const state = window.__store?.getState()
      state?.setActiveBrowserTab(tabId, state.activeWorktreeId ?? '')
    }, browserTabId)
    await openNetworkMenu(orcaPage)
    await orcaPage.locator('[data-forca-tab-requests-item]:visible').click()
    await requests.locator(`[data-forca-tab-request-row="${page}api/echo"]`).first().click({
      button: 'right'
    })
    await orcaPage.locator('[data-forca-tab-request-action="replay"]:visible').click()
    await replay.getByRole('button', { name: 'Run' }).click()
    await expect.poll(() => hits.length, { timeout: 60_000 }).toBe(hitsAfterTyping + 1)
    expect(hits.at(-1)).toEqual({ body, auth: '', cookie: '' })
  } finally {
    site.server.close()
  }
})
