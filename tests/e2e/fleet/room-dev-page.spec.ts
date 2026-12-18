import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import path from 'node:path'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { pageTabId, run, startChat, stubPathEnv } from './room-tree-e2e-setup'

// Forca fork only (fleet/plans/room-tree.md, LOCAL-316): a local page the chat's agent opens sits
// under the room's terminal that serves its port. A page from a server in no room terminal stays
// under the chat. A fake `claude` (claude-prompts-stub.cjs) answers; no model is called.

test.use({ orcaAppExtraEnv: stubPathEnv })

function freePort(): Promise<number> {
  const probe = createServer()
  return new Promise((resolve) =>
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address() as AddressInfo
      probe.close(() => resolve(port))
    })
  )
}

test('a dev-server page the agent opens joins its room as a flat tab, next to the terminal serving its port', async ({
  electronApp,
  orcaPage
}) => {
  test.setTimeout(120_000)
  const T = { timeout: 30_000 }
  // A server the test runs itself: it is in no terminal.
  const outside = createServer((_request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end('<title>Outside</title><h1>outside</h1>')
  })
  await new Promise<void>((resolve) => outside.listen(0, '127.0.0.1', resolve))
  const outsideUrl = `http://127.0.0.1:${(outside.address() as AddressInfo).port}/`
  const port = await freePort()
  const devUrl = `http://127.0.0.1:${port}/`
  try {
    await waitForSessionReady(orcaPage)
    await waitForActiveWorktree(orcaPage)
    const chat = await startChat(orcaPage, 'chat')
    const userDataPath = await electronApp.evaluate(({ app }) => app.getPath('userData'))
    const env = {
      ...Object.fromEntries(
        Object.entries(process.env).filter(([key]) => !key.startsWith('ORCA_'))
      ),
      ORCA_USER_DATA_PATH: userDataPath
    }
    const cli = (args: string[]) =>
      run(process.execPath, [path.join(process.cwd(), 'out', 'cli', 'index.js'), ...args], {
        env: { ...env, ORCA_AGENT_SESSION_ID: chat.sessionId }
      })
    const where = ['--worktree', `id:${chat.worktreeId}`, '--json']
    const openPage = async (url: string): Promise<string> => {
      await cli(['tab', 'create', '--url', url, ...where])
      let id: string | null = null
      await expect
        .poll(async () => (id = await pageTabId(orcaPage, chat.worktreeId, url)), T)
        .not.toBeNull()
      return id ?? ''
    }

    // The agent starts its dev server in a terminal of its own.
    const serve = `require('http').createServer((q,s)=>{s.setHeader('content-type','text/html');s.end('<title>Dev</title><h1>dev</h1>')}).listen(${port},'127.0.0.1')`
    const made = await cli([
      'terminal',
      'create',
      ...where,
      '--command',
      `'${process.execPath}' -e "${serve}"`
    ])
    const terminal = /"tabId"\s*:\s*"([^"]+)"/.exec(made.stdout)?.[1] ?? ''
    expect(terminal).toBeTruthy()
    await expect
      .poll(
        () =>
          fetch(devUrl).then(
            (response) => response.ok,
            () => false
          ),
        T
      )
      .toBe(true)

    const tree = orcaPage.locator(
      `[data-forca-space-chats] [data-chat-room-tree="session:${chat.sessionId}"]`
    )
    const row = (id: string) => tree.locator(`[data-chat-room-tree-row="${id}"]`)
    const activate = (tabId: string) =>
      orcaPage.evaluate(
        ({ worktreeId, tabId }) => window.__store!.getState().activateTab(tabId, { worktreeId }),
        { worktreeId: chat.worktreeId, tabId }
      )

    // The agent opens its dev page from the chat itself: it joins the room as an equal, flat row
    // beside the serving terminal (fleet/plans/simple-screens.md, "Tabs are flat").
    const dev = await openPage(devUrl)
    await activate(dev)
    await expect(row(terminal)).toHaveAttribute('data-chat-room-tree-depth', '0', T)
    await expect(row(dev)).toHaveAttribute('data-chat-room-tree-depth', '0', T)

    // A local page no room terminal serves stays right under the chat.
    const loose = await openPage(outsideUrl)
    await activate(loose)
    await expect(row(loose)).toBeVisible(T)
    await expect(row(loose)).toHaveAttribute('data-chat-room-tree-depth', '0')
    await orcaPage.screenshot({ path: '/tmp/forca-room-dev-page.png' })
  } finally {
    outside.close()
  }
})
