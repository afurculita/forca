import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { turnSpacesOn } from './spaces-e2e-setup'
import { dragRowTo, pageTabId, run, stubPathEnv, wrapperPath } from './room-tree-e2e-setup'

// Forca fork only: a busy workspace with two chats, found in a blind study (2026-12-18). A room
// split down keeps filling the window; a second chat started while focus sits in the first
// chat's bottom pane comes on screen instead of hiding there; a page the second chat's agent
// opens never sits in the first chat's room; the person's own panes show pane heads, not strips.
// A fake `claude` (claude-prompts-stub.cjs) answers "Stub reply."; no model is called.

test.use({ orcaAppExtraEnv: stubPathEnv })

const T = { timeout: 30_000 }

function groupOf(page: Page, worktreeId: string, tabId: string): Promise<string> {
  return page.evaluate(
    ({ worktreeId, tabId }) =>
      window.__store!.getState().unifiedTabsByWorktree[worktreeId]?.find((t) => t.id === tabId)
        ?.groupId ?? '',
    { worktreeId, tabId }
  )
}

function chatSessions(page: Page, worktreeId: string): Promise<string[]> {
  return page.evaluate(
    (id) =>
      (window.__store!.getState().unifiedTabsByWorktree[id] ?? [])
        .filter((t) => t.contentType === 'agent-session')
        .map((t) => t.entityId),
    worktreeId
  )
}

/** Starts a Claude chat from the Start box and sends one message; returns its session id. */
async function startChat(page: Page, worktreeId: string, message: string): Promise<string> {
  const before = await chatSessions(page, worktreeId)
  await page.getByTestId('sidebar-start-box').click()
  await page
    .getByRole('menuitem', { name: /^Claude(?:\s|$)/ })
    .first()
    .click({ force: true })
  const box = page
    .locator('[data-native-chat-root="true"]')
    .filter({ hasNotText: 'Stub reply.' })
    .last()
    .getByRole('textbox')
  // The new chat comes on screen by itself.
  await expect(box).toBeVisible(T)
  await box.click({ force: true })
  await page.keyboard.type(message)
  await page.keyboard.press('Enter')
  await expect(
    page
      .locator('[data-native-chat-root="true"]')
      .filter({ hasText: message })
      .getByText('Stub reply.')
  ).toBeVisible(T)
  let id = ''
  await expect
    .poll(
      async () =>
        (id = (await chatSessions(page, worktreeId)).find((s) => !before.includes(s)) ?? ''),
      T
    )
    .not.toBe('')
  return id
}

test('two chats in one workspace: each comes on screen, and neither hides in the other', async ({
  electronApp,
  orcaPage
}) => {
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end(`<title>Page ${request.url}</title><h1>${request.url}</h1>`)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  try {
    await waitForSessionReady(orcaPage)
    const wt = await waitForActiveWorktree(orcaPage)
    // The person's own terminal, open before any chat.
    const own = await orcaPage.evaluate(
      (id) =>
        window
          .__store!.getState()
          .unifiedTabsByWorktree[id]?.find((t) => t.contentType === 'terminal')?.id ?? '',
      wt
    )
    expect(own).not.toBe('')
    await orcaPage.evaluate(async (claude) => {
      await window.__store!.getState().updateSettings({
        nativeChatProviders: { claude: true, codex: true },
        defaultTuiAgent: 'claude',
        claudeCodeThemeSyncOffer: 'settled',
        agentCmdOverrides: { claude }
      })
    }, wrapperPath)
    await turnSpacesOn(orcaPage, { sidebarOnlyTabs: true })
    const userDataPath = await electronApp.evaluate(({ app }) => app.getPath('userData'))
    const env = {
      ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('ORCA_'))),
      ORCA_USER_DATA_PATH: userDataPath
    }
    const cli = (args: string[], extra: Record<string, string>) =>
      run(process.execPath, [path.join(process.cwd(), 'out', 'cli', 'index.js'), ...args], {
        env: { ...env, ...extra }
      })
    const where = ['--worktree', `id:${wt}`, '--json']
    const terminal = async (title: string, extra: Record<string, string>) => {
      const made = await cli(['terminal', 'create', '--title', title, ...where], extra)
      return /"tabId"\s*:\s*"([^"]+)"/.exec(made.stdout)?.[1] ?? ''
    }
    const openPage = async (name: string, extra: Record<string, string>) => {
      await cli(['tab', 'create', '--url', `${base}/${name}`, ...where], extra)
      let id: string | null = null
      await expect
        .poll(async () => (id = await pageTabId(orcaPage, wt, `${base}/${name}`)), T)
        .not.toBeNull()
      return id ?? ''
    }
    const strips = orcaPage.locator(
      '[data-tab-group-strip-id]:not([data-pane-head]):not([data-room-view-head]):visible'
    )
    const ownHeads = orcaPage.locator(`[data-pane-head][data-worktree-id="${wt}"]:visible`)

    // Chat A: a terminal and a page, then its room splits down and the terminal moves there.
    const a = await startChat(orcaPage, wt, 'Fix the checkout bug')
    const asA = { ORCA_AGENT_SESSION_ID: a }
    const tests = await terminal('unit tests', asA)
    const checkout = await openPage('checkout', asA)
    await orcaPage.evaluate(
      ({ wt, tabId }) => window.__store!.getState().activateTab(tabId, { worktreeId: wt }),
      { wt, tabId: checkout }
    )
    await expect(orcaPage.locator(`[data-room-view-current="${checkout}"]`)).toBeVisible(T)
    const top = await groupOf(orcaPage, wt, checkout)
    const bottom = await orcaPage.evaluate(
      ({ wt, g }) => window.__store!.getState().createEmptySplitGroup(wt, g, 'down') ?? '',
      { wt, g: top }
    )
    await expect(async () => {
      try {
        await dragRowTo(
          orcaPage,
          orcaPage.locator(`[data-chat-room-tree-row="${tests}"]`).first(),
          orcaPage.locator(`[data-room-pane-drop="${bottom}"]`)
        )
      } finally {
        await orcaPage.mouse.up()
      }
      expect(await groupOf(orcaPage, wt, tests)).toBe(bottom)
    }).toPass(T)
    await expect.poll(() => groupOf(orcaPage, wt, tests), T).toBe(bottom)
    // The move focused the bottom pane: the room still fills the window.
    await expect(orcaPage.locator(`[data-room-view-head="${bottom}"]`)).toBeVisible(T)
    await expect(ownHeads).toHaveCount(0)
    await expect(strips).toHaveCount(0)

    // Chat B, started while focus sits in chat A's bottom pane, comes on screen (startChat checks).
    const b = await startChat(orcaPage, wt, 'Write the release notes')
    const chatTab = (session: string) =>
      orcaPage.evaluate(
        ({ wt, session }) =>
          window.__store!.getState().unifiedTabsByWorktree[wt]?.find((t) => t.entityId === session)
            ?.id ?? '',
        { wt, session }
      )
    const bTab = await chatTab(b)
    expect([top, bottom]).not.toContain(await groupOf(orcaPage, wt, bTab))

    // Chat B's agent opens a page: it never sits in chat A's room.
    const notes = await openPage('changelog', { ORCA_AGENT_SESSION_ID: b })
    await expect.poll(() => groupOf(orcaPage, wt, notes), T).not.toBe(bottom)

    // Clicking each chat's row shows that chat.
    const row = (text: string) =>
      orcaPage
        .locator('[data-forca-space-chat]')
        .filter({ hasText: text })
        .first()
        .getByText(text, { exact: true })
        .first()
    const shownChat = (text: string) =>
      orcaPage.locator('[data-native-chat-root="true"]:visible').filter({ hasText: text })
    await row('Fix the checkout bug').click()
    await expect(shownChat('Fix the checkout bug')).toHaveCount(1, T)
    await row('Write the release notes').click()
    await expect(shownChat('Write the release notes')).toHaveCount(1, T)
    expect([top, bottom]).not.toContain(await groupOf(orcaPage, wt, bTab))

    // A chat's page clicked in the tree, while the other chat is on screen, brings its chat too.
    await row('Fix the checkout bug').click()
    await expect(shownChat('Fix the checkout bug')).toHaveCount(1, T)
    await orcaPage.locator(`[data-chat-room-tree-row="${notes}"]`).first().click()
    await expect(shownChat('Write the release notes')).toHaveCount(1, T)
    await expect(orcaPage.locator(`[data-room-view-current="${notes}"]`)).toBeVisible(T)

    // The person's own tab: their panes show pane heads, never upstream's strips.
    await orcaPage.locator(`[data-forca-workspace-open-tab="${own}"]`).click()
    await expect(ownHeads.first()).toBeVisible(T)
    await expect(strips).toHaveCount(0)
  } finally {
    server.close()
  }
})
