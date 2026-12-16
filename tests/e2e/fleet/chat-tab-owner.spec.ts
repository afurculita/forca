import { execFile } from 'node:child_process'
import { createServer, type Server } from 'node:http'
import path from 'node:path'
import { promisify } from 'node:util'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { getActiveWorktreeId, waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only (fleet/plans/spaces-rooms.md, step 1): a tab an agent opens with
// `orca tab create` belongs to that agent's chat, and closing it keeps a closed record.

const STORAGE_KEY = 'forca.chatRooms.tabOwners.v1'
const SESSION_ID = 'e2e-owner-chat'
const run = promisify(execFile)

function servePage(): Promise<{ server: Server; url: string }> {
  const server = createServer((_request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end('<title>Owner page</title><h1>Owner page</h1>')
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, url: `http://127.0.0.1:${port}/owned` })
    })
  })
}

type SavedOwners = Record<
  string,
  {
    links: Record<string, { chat: string; by: string; from?: string }>
    closed: { tabId: string; chat: string; url?: string }[]
  }
>

function readOwners(page: Page): Promise<SavedOwners> {
  return page.evaluate(
    (key): SavedOwners => JSON.parse(localStorage.getItem(key) ?? '{}'),
    STORAGE_KEY
  )
}

function browserTabIdForUrl(page: Page, worktreeId: string, url: string): Promise<string | null> {
  return page.evaluate(
    ({ worktreeId, url }) => {
      const state = window.__store?.getState()
      const browserTab = state?.browserTabsByWorktree[worktreeId]?.find((tab) => tab.url === url)
      const tab = state?.unifiedTabsByWorktree[worktreeId]?.find(
        (candidate) => candidate.contentType === 'browser' && candidate.entityId === browserTab?.id
      )
      return tab?.id ?? null
    },
    { worktreeId, url }
  )
}

function runCli(args: string[], env: Record<string, string | undefined>) {
  return run(process.execPath, [path.join(process.cwd(), 'out', 'cli', 'index.js'), ...args], {
    env
  }).catch((error: { message: string; stdout?: string; stderr?: string }) => {
    throw new Error(`${error.message}\nstdout: ${error.stdout}\nstderr: ${error.stderr}`)
  })
}

test('a tab an agent opens belongs to its chat and leaves a record when closed', async ({
  electronApp,
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  const { server, url } = await servePage()
  try {
    const worktreeId = await getActiveWorktreeId(orcaPage)
    expect(worktreeId).toBeTruthy()
    const userDataPath = await electronApp.evaluate(({ app }) => app.getPath('userData'))
    // The agent's own environment, with nothing from the shell running this test.
    const env = Object.fromEntries(
      Object.entries(process.env).filter(([key]) => !key.startsWith('ORCA_'))
    )
    const created = await run(
      process.execPath,
      [
        path.join(process.cwd(), 'out', 'cli', 'index.js'),
        'tab',
        'create',
        '--url',
        url,
        '--worktree',
        `id:${worktreeId}`,
        '--json'
      ],
      { env: { ...env, ORCA_USER_DATA_PATH: userDataPath, ORCA_AGENT_SESSION_ID: SESSION_ID } }
    ).catch((error: { message: string; stdout?: string; stderr?: string }) => {
      throw new Error(`${error.message}\nstdout: ${error.stdout}\nstderr: ${error.stderr}`)
    })
    expect(created.stdout).toContain('browserPageId')

    const found: { tabId: string | null } = { tabId: null }
    await expect
      .poll(async () => {
        const tabId = await browserTabIdForUrl(orcaPage, worktreeId ?? '', url)
        found.tabId = tabId
        return tabId ? (await readOwners(orcaPage))[worktreeId ?? '']?.links[tabId] : undefined
      })
      .toEqual({ chat: `session:${SESSION_ID}`, by: 'agent', at: expect.any(Number) })

    const { tabId } = found
    await orcaPage.evaluate((id) => window.__store?.getState().closeUnifiedTab(id ?? ''), tabId)
    await expect
      .poll(async () => (await readOwners(orcaPage))[worktreeId ?? '']?.closed)
      .toContainEqual(
        expect.objectContaining({ tabId, chat: `session:${SESSION_ID}`, url, kind: 'browser' })
      )
  } finally {
    server.close()
  }
})

// fleet/plans/room-tree.md, step 1: a tab remembers the tab it was opened from.
test('a page an agent opens from its own terminal sits under that terminal, then moves up', async ({
  electronApp,
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  const { server, url } = await servePage()
  try {
    const worktreeId = (await getActiveWorktreeId(orcaPage)) ?? ''
    expect(worktreeId).toBeTruthy()
    const userDataPath = await electronApp.evaluate(({ app }) => app.getPath('userData'))
    const base = {
      ...Object.fromEntries(
        Object.entries(process.env).filter(([key]) => !key.startsWith('ORCA_'))
      ),
      ORCA_USER_DATA_PATH: userDataPath
    }
    const chat = `session:${SESSION_ID}-tree`

    // The chat starts a terminal; the terminal belongs to the chat.
    const terminal = await runCli(
      ['terminal', 'create', '--worktree', `id:${worktreeId}`, '--json'],
      { ...base, ORCA_AGENT_SESSION_ID: `${SESSION_ID}-tree` }
    )
    const terminalTabId = /"tabId"\s*:\s*"([^"]+)"/.exec(terminal.stdout)?.[1] ?? ''
    expect(terminalTabId).toBeTruthy()
    await expect
      .poll(async () => (await readOwners(orcaPage))[worktreeId]?.links[terminalTabId]?.chat)
      .toBe(chat)

    // A script in that terminal opens a page: it joins the chat, under the terminal.
    await runCli(['tab', 'create', '--url', url, '--worktree', `id:${worktreeId}`, '--json'], {
      ...base,
      ORCA_TAB_ID: terminalTabId
    })
    const found: { tabId: string | null } = { tabId: null }
    await expect
      .poll(async () => {
        found.tabId = await browserTabIdForUrl(orcaPage, worktreeId, url)
        return found.tabId
          ? (await readOwners(orcaPage))[worktreeId]?.links[found.tabId]
          : undefined
      })
      .toEqual(expect.objectContaining({ chat, by: 'agent', from: terminalTabId }))

    // Closing the terminal moves the page up, right under the chat.
    await orcaPage.evaluate((id) => window.__store?.getState().closeUnifiedTab(id), terminalTabId)
    await expect
      .poll(async () => {
        const link = (await readOwners(orcaPage))[worktreeId]?.links[found.tabId ?? '']
        return link ? { chat: link.chat, from: link.from ?? null } : null
      })
      .toEqual({ chat, from: null })
  } finally {
    server.close()
  }
})
