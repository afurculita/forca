import { execFileSync } from 'node:child_process'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { ensureTerminalVisible, waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only (LOCAL-260): a server that fails because its port is taken gets a card that
// says who holds the port. "Run on :next" runs the command again with PORT set; "Stop it and
// retry" stops the holder and runs the command again on the same port.

const PORT = 51_878
const NEXT = PORT + 1
// A tiny server that answers with the PORT it saw, on PORT or the test port.
const NODE_SERVER = `node -e "require('http').createServer((q,s)=>s.end('port '+process.env.PORT)).listen(Number(process.env.PORT||${PORT}),'127.0.0.1')"`

async function body(port: number): Promise<string> {
  try {
    return await (await fetch(`http://127.0.0.1:${port}/`)).text()
  } catch {
    return ''
  }
}

function killListeners(port: number): void {
  try {
    const pids = execFileSync('lsof', ['-t', `-iTCP:${port}`, '-sTCP:LISTEN'], {
      encoding: 'utf8'
    })
    execFileSync('kill', pids.trim().split('\n'))
  } catch {
    // Nothing listens there.
  }
}

/** Opens a second terminal in the active workspace and returns its pty id. */
async function openSecondTerminal(page: Page): Promise<string> {
  const tabId = await page.evaluate(() => {
    const state = window.__store?.getState()
    const worktreeId = state?.activeWorktreeId
    return worktreeId ? (state?.createTab(worktreeId).id ?? '') : ''
  })
  expect(tabId).not.toBe('')
  let ptyId = ''
  await expect
    .poll(
      async () => {
        ptyId = await page.evaluate(
          (id) => window.__store?.getState().ptyIdsByTabId[id]?.[0] ?? '',
          tabId
        )
        return ptyId
      },
      { timeout: 20_000 }
    )
    .not.toBe('')
  return ptyId
}

function write(page: Page, ptyId: string, data: string): Promise<unknown> {
  return page.evaluate(({ id, text }) => window.api.pty.write(id, text, 'driving'), {
    id: ptyId,
    text: data
  })
}

test('port clash: runs the failed server on the next free port, or stops the holder', async ({
  orcaPage
}) => {
  // Why: two real servers start and fail several times, and each card waits for a port scan.
  test.setTimeout(150_000)
  killListeners(PORT)
  killListeners(NEXT)
  await waitForSessionReady(orcaPage)

  // The first terminal holds the port.
  await ensureTerminalVisible(orcaPage)
  const terminal = orcaPage.locator('.xterm').first()
  await expect(terminal).toBeVisible()
  await terminal.click()
  await orcaPage.keyboard.type(`python3 -m http.server ${PORT} --bind 127.0.0.1`)
  await orcaPage.keyboard.press('Enter')
  await expect.poll(() => body(PORT), { timeout: 20_000 }).not.toBe('')

  // A second terminal fails on the same port, and the card offers the next one.
  const second = await openSecondTerminal(orcaPage)
  await write(orcaPage, second, `${NODE_SERVER}\r`)
  const card = orcaPage.locator('[data-forca-port-clash]')
  await expect(card).toBeVisible({ timeout: 30_000 })
  await expect(card).toContainText(`Port ${PORT} is taken`)
  await expect(card).toContainText('An older server in this workspace holds it.')
  await card.getByRole('button', { name: `Run on :${NEXT}` }).click()
  await expect.poll(() => body(NEXT), { timeout: 20_000 }).toBe(`port ${NEXT}`)
  await expect(card).toBeHidden()

  // Without PORT it fails again; this time the holder is stopped and the command runs on PORT.
  await write(orcaPage, second, '\x03')
  await expect.poll(() => body(NEXT), { timeout: 10_000 }).toBe('')
  await write(orcaPage, second, `unset PORT\r${NODE_SERVER}\r`)
  await expect(card).toBeVisible({ timeout: 30_000 })
  await card.getByRole('button', { name: 'Stop it and retry' }).click()
  await expect.poll(() => body(PORT), { timeout: 20_000 }).toBe('port undefined')

  killListeners(PORT)
  killListeners(NEXT)
})
