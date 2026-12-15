import { mkdtempSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { waitForActivePaneHookDescriptor } from '../terminal/input/terminal-active-pane'
import {
  claudeTranscriptLines,
  enableNativeChatSetting,
  seedClaudeProviderSession,
  toggleTerminalTabToChatView
} from '../agents/session-fixtures/native-chat-transcript-fixture'
import { activeRepo, closeToasts, shownSpace, turnSpacesOn } from './spaces-e2e-helpers'

// Forca fork only (fleet/plans/space-folders.md): at full width the side pane covers the workspace
// in use, chats included; and a tab of any kind (here a chat) pinned as a space tab shows in the
// side pane from the space's other workspaces. Both the tab's menu and the sidebar chat row's
// menu can pin it.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

function servePage(): Promise<{ server: Server; base: string }> {
  const server = createServer((_request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end('<title>Space page</title><h1 style="margin:40px">Space page</h1>')
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, base: `http://127.0.0.1:${port}` })
    })
  })
}

/** Turns the active terminal into a native chat with a short saved conversation. */
async function makeChat(
  page: Page,
  worktreeId: string
): Promise<{ tabId: string; paneKey: string }> {
  const { paneKey } = await waitForActivePaneHookDescriptor(page)
  const terminalId = paneKey.split(':')[0] ?? ''
  const tabId = await page.evaluate(
    ({ worktreeId, terminalId }) =>
      window.__store
        ?.getState()
        .unifiedTabsByWorktree[worktreeId]?.find(
          (tab) => tab.contentType === 'terminal' && tab.entityId === terminalId
        )?.id ?? '',
    { worktreeId, terminalId }
  )
  const sessionId = 'e2e-space-tab-chat'
  const transcriptPath = path.join(mkdtempSync(path.join(tmpdir(), 'forca-space-')), 'chat.jsonl')
  writeFileSync(
    transcriptPath,
    claudeTranscriptLines({
      sessionId,
      userText: 'Plan the space tabs.',
      assistantText: 'Pinned chat answer.'
    })
  )
  await seedClaudeProviderSession(page, { paneKey, worktreeId, sessionId, transcriptPath })
  await toggleTerminalTabToChatView(page, { tabId: terminalId, worktreeId })
  return { tabId, paneKey }
}

/** The surface drawn at a point of the work area: its workspace id, or null. */
function surfaceAt(page: Page, x: number, y: number): Promise<string | null> {
  return page.evaluate(
    ({ x, y }) =>
      document
        .elementFromPoint(x, y)
        ?.closest('[data-workspace-surface-id]')
        ?.getAttribute('data-workspace-surface-id') ?? null,
    { x, y }
  )
}

test('full width covers the workspace in use, and a pinned chat shows in the side pane', async ({
  orcaPage
}) => {
  const { server, base } = await servePage()
  try {
    await waitForSessionReady(orcaPage)
    const first = await activeRepo(orcaPage)
    const main = await orcaPage.evaluate(() => window.__store?.getState().activeWorktreeId ?? '')
    await enableNativeChatSetting(orcaPage)
    const chat = await makeChat(orcaPage, main)
    await expect(orcaPage.getByText('Pinned chat answer.').first()).toBeVisible()
    await turnSpacesOn(orcaPage)
    await expect.poll(() => shownSpace(orcaPage)).toBe(first)

    // A page in the space folder, shown in the side pane beside the chat.
    const overview = orcaPage.locator(`[data-forca-space-overview="${first}"]`)
    const tabs = overview.locator(`[data-forca-space-tabs="${first}"]`)
    await tabs.getByRole('button', { name: 'New space tab' }).click()
    const homeId = await orcaPage
      .locator('[data-forca-space-folders] [data-forca-space-home]')
      .getAttribute('data-forca-space-home')
    expect(homeId).toBeTruthy()
    const pageTab = await orcaPage.evaluate(
      ({ homeId, url }) =>
        window.__store?.getState().createBrowserTab(homeId, url, {
          browserRuntimeEnvironmentId: null
        })?.id ?? '',
      { homeId: homeId ?? '', url: `${base}/space` }
    )
    await tabs.locator(`[data-forca-space-tab="${pageTab}"]`).click()
    const pane = orcaPage.locator(`[data-forca-space-side-pane="${first}"]`)
    await expect(pane).toBeVisible()

    // Full width: the pane's surface is what you see everywhere, the chat does not show through.
    await pane.getByRole('button', { name: 'Full width' }).click()
    const box = await orcaPage.locator(`[data-workspace-surface-id="${homeId}"]`).boundingBox()
    expect(box).not.toBeNull()
    const spots = [0.1, 0.3, 0.5, 0.9].map((share) => ({
      x: (box?.x ?? 0) + (box?.width ?? 0) * share,
      y: (box?.y ?? 0) + (box?.height ?? 0) * 0.5
    }))
    for (const spot of spots) {
      await expect.poll(() => surfaceAt(orcaPage, spot.x, spot.y)).toBe(homeId)
    }
    await expect(orcaPage.getByText('Pinned chat answer.')).toBeHidden()
    if (SCREENSHOTS) {
      await closeToasts(orcaPage)
      await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'space-tabs-full-width.png') })
    }
    // Back beside: the chat is on the left again.
    await pane.getByRole('button', { name: 'Back beside the workspace' }).click()
    await expect(orcaPage.getByText('Pinned chat answer.').first()).toBeVisible()
    await pane.getByRole('button', { name: 'Close the side pane' }).click()

    // Pin the chat from its tab's right-click menu.
    await closeToasts(orcaPage)
    await orcaPage.locator(`[data-tab-id="${chat.tabId}"]`).first().click({ button: 'right' })
    await orcaPage.getByRole('menuitem', { name: 'Make it a space tab' }).click()
    const pinned = tabs.locator(`[data-forca-space-tab-ref="${chat.tabId}"]`)
    await expect(pinned).toBeVisible()

    // From the space's other workspace, the pinned chat shows in the side pane.
    await overview
      .locator('[data-forca-space-folders] [data-forca-space-workspace]')
      .filter({ hasText: 'e2e-secondary' })
      .click()
    await expect
      .poll(() => orcaPage.evaluate(() => window.__store?.getState().activeWorktreeId ?? ''))
      .not.toBe(main)
    await expect(orcaPage.getByText('Pinned chat answer.')).toBeHidden()
    await pinned.click()
    await expect(pane).toBeVisible()
    const answer = orcaPage.getByText('Pinned chat answer.').first()
    await expect(answer).toBeVisible()
    const paneBox = await pane.boundingBox()
    const answerBox = await answer.boundingBox()
    expect(answerBox?.x ?? 0).toBeGreaterThanOrEqual(paneBox?.x ?? 0)
    if (SCREENSHOTS) {
      await closeToasts(orcaPage)
      await orcaPage.mouse.move(600, 300)
      await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'space-tabs-pinned-chat.png') })
    }

    // Unpinned, it leaves the list; the chat itself stays open in its workspace.
    await pinned.hover()
    await pinned.getByRole('button', { name: 'Remove from space tabs' }).click()
    await expect(pinned).toHaveCount(0)
    expect(
      await orcaPage.evaluate(
        ({ main, id }) =>
          window.__store?.getState().unifiedTabsByWorktree[main]?.some((tab) => tab.id === id),
        { main, id: chat.tabId }
      )
    ).toBe(true)

    // The chat's row in the sidebar has the same item on its right-click menu.
    await orcaPage
      .locator(`[data-forca-space-chat="${chat.paneKey}"]`)
      .first()
      .click({ button: 'right' })
    await orcaPage.getByRole('menuitem', { name: 'Make it a space tab' }).click()
    await expect(pinned).toBeVisible()
  } finally {
    server.close()
  }
})
