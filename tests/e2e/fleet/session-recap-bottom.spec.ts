import { chmodSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

// Forca fork only: a chat's recap bar sits at the bottom, above the composer, and opens the full
// recap (summary and worklog). Coming back to a chat where work happened writes a recap row into
// the chat. A fake `claude` answers, and summaries are off, so no model is called.

const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-recap-bottom-'))
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'claude-prompts-stub.cjs')
  )} ${JSON.stringify(path.join(stubRoot, 'claude-stub.jsonl'))} "$@"\n`
)
chmodSync(wrapperPath, 0o755)
// A fixed recap answer stands in for the chat's agent, which is a stub here.
const RECAP_ANSWER = JSON.stringify({
  headline: 'Hello recap is answered; next, check the reply.',
  goal: 'Say hello to the recap',
  done: ['Answered the hello'],
  problems: []
})
test.use({
  orcaAppExtraEnv: {
    PATH: `${stubRoot}${path.delimiter}${process.env.PATH ?? ''}`,
    FORCA_E2E_RECAP_ANSWER: RECAP_ANSWER
  }
})

type Box = { x: number; y: number; width: number; height: number }

async function box(locator: Locator): Promise<Box> {
  const found = await locator.boundingBox()
  expect(found).not.toBeNull()
  return found as Box
}

const visibleChat = (page: Page): Locator =>
  page.locator('[data-native-chat-root="true"]:visible').last()

async function newClaudeChat(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'New tab', exact: true }).last().click({ force: true })
  await page
    .getByRole('menuitem', { name: /^Claude(?:\s|$)/ })
    .first()
    .click({ force: true })
  const chat = visibleChat(page)
  await expect(chat).toBeVisible({ timeout: 30_000 })
  return chat
}

async function send(chat: Locator, text: string, replies: number): Promise<void> {
  await chat.getByRole('textbox').click({ force: true })
  await chat.page().keyboard.type(text)
  await chat.getByRole('button', { name: 'Send', exact: true }).click({ force: true })
  await expect(chat.getByText('Stub reply.')).toHaveCount(replies, { timeout: 30_000 })
}

type Seen = { id: string; at: number }

/** The chat's "last seen" mark, once it is written for what is on screen now. */
async function seenAfter(page: Page, since: number): Promise<{ key: string; seen: Seen }> {
  const read = () =>
    page.evaluate(() => {
      const key = Object.keys(localStorage).find((k) => k.startsWith('forca.sessionRecap.seen.'))
      return key ? { key, seen: JSON.parse(localStorage.getItem(key) ?? 'null') as Seen } : null
    })
  await expect
    .poll(async () => (await read())?.seen.at ?? 0, { timeout: 15_000 })
    .toBeGreaterThan(since)
  return (await read())!
}

test('the recap bar sits above the composer, and a return writes a recap into the chat', async ({
  orcaPage,
  electronApp
}, testInfo) => {
  // Summaries on; FORCA_E2E_RECAP_ANSWER answers for the stub agent.
  const home = await electronApp.evaluate(({ app }) => app.getPath('home'))
  mkdirSync(path.join(home, '.orca'), { recursive: true })
  writeFileSync(
    path.join(home, '.orca', 'fleet-session-recap.json'),
    JSON.stringify({ model: 'haiku', awayMinutes: 5 })
  )
  await waitForSessionReady(orcaPage)
  await dismissSetupScriptPrompts(orcaPage)
  await waitForActiveWorktree(orcaPage)
  await orcaPage.evaluate(async (claude) => {
    await window.__store!.getState().updateSettings({
      nativeChatProviders: { claude: true, codex: true },
      defaultTuiAgent: 'claude',
      claudeCodeThemeSyncOffer: 'settled',
      agentCmdOverrides: { claude }
    })
  }, wrapperPath)

  const chat = await newClaudeChat(orcaPage)
  const firstAt = await orcaPage.evaluate(() => Date.now())
  await send(chat, 'hello recap', 1)
  const bar = chat.locator('[data-forca-session-recap]')
  await expect(bar).toBeVisible({ timeout: 30_000 })

  // The bar is at the bottom: well below the header, and its bottom edge at or above the composer.
  const header = await box(chat.locator('.pane-title-bar').first())
  await expect
    .poll(
      async () =>
        (await box(chat.getByRole('textbox'))).y - ((await box(bar)).y + (await box(bar)).height)
    )
    .toBeGreaterThanOrEqual(-0.5)
  expect((await box(bar)).y).toBeGreaterThan(header.y + header.height + 100)
  await orcaPage.screenshot({ path: testInfo.outputPath('recap-bar-bottom.png') })

  // The bar's button opens the full recap: the summary and the worklog (Timeline).
  await bar.getByRole('button', { name: 'Open full recap' }).click()
  const panel = orcaPage.getByRole('dialog')
  await expect(panel.getByRole('tab', { name: 'Timeline' })).toBeVisible()
  // It opens inside the chat's own pane, not over the whole window.
  await expect(chat.locator('[data-forca-session-recap-panel]')).toHaveCount(1)
  const pane = await box(chat)
  const sheet = await box(panel)
  expect(sheet.x).toBeGreaterThanOrEqual(pane.x - 0.5)
  expect(sheet.x + sheet.width).toBeLessThanOrEqual(pane.x + pane.width + 0.5)
  expect(sheet.y).toBeGreaterThanOrEqual(pane.y - 0.5)
  await panel.getByRole('tab', { name: 'Timeline' }).click()
  await orcaPage.screenshot({ path: testInfo.outputPath('recap-panel-timeline.png') })
  await orcaPage.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)

  // Leave after the first reply; one more prompt and reply happen "while away".
  const first = await seenAfter(orcaPage, firstAt)
  const secondAt = await orcaPage.evaluate(() => Date.now())
  await send(chat, 'second prompt', 2)
  await seenAfter(orcaPage, secondAt)
  const tabId = await orcaPage.evaluate(() => {
    const tabs = Object.values(window.__store!.getState().unifiedTabsByWorktree).flat()
    return tabs.findLast((tab) => tab.contentType === 'agent-session')?.id ?? ''
  })
  expect(tabId).not.toBe('')
  await orcaPage.evaluate(
    ({ key, id }) =>
      localStorage.setItem(key, JSON.stringify({ id, at: Date.now() - 60 * 60_000 })),
    { key: first.key, id: first.seen.id }
  )
  // Leave for the other workspace, then come back. A chat on screen is a room, which has no tab
  // strip and so no "New tab" button to open a second chat from.
  const worktreeId = await orcaPage.evaluate(() => window.__store!.getState().activeWorktreeId)
  await orcaPage.getByRole('option', { name: /e2e-secondary/ }).click()
  await expect
    .poll(() => orcaPage.evaluate(() => window.__store!.getState().activeWorktreeId))
    .not.toBe(worktreeId)
  // The other workspace opens its own empty chat; the first chat is off screen.
  await expect(
    orcaPage.locator('[data-native-chat-root="true"]:visible').filter({ hasText: 'Stub reply.' })
  ).toHaveCount(0)
  await orcaPage.evaluate(
    ({ worktreeId, tabId }) => {
      const store = window.__store!.getState()
      store.setActiveWorktree(worktreeId!)
      store.activateTab(tabId)
    },
    { worktreeId, tabId }
  )

  // Back: a recap row lands in the chat, after the work it describes.
  const back = visibleChat(orcaPage)
  const row = back.locator('[data-forca-session-recap-row]')
  await expect(row).toBeVisible({ timeout: 30_000 })
  // Since 1b17ed8b4 the card is short: no prompt count and no goal, just the headline and results.
  // The goal stays in the full recap.
  await expect(row).toContainText('since you left at')
  await expect(row).not.toContainText('prompts')
  await expect(row).toContainText('Hello recap is answered; next, check the reply.')
  await expect(row).toContainText('Answered the hello')
  await expect(row).not.toContainText('Goal:')
  const lastReply = await box(back.getByText('Stub reply.').last())
  expect((await box(row)).y).toBeGreaterThan(lastReply.y)
  await row.scrollIntoViewIfNeeded()
  await orcaPage.screenshot({ path: testInfo.outputPath('recap-row-in-chat.png') })

  // The row opens the same full recap.
  await row.getByRole('button', { name: 'Open full recap' }).click()
  const fullRecap = orcaPage.getByRole('dialog')
  await expect(fullRecap.getByRole('tab', { name: 'Timeline' })).toBeVisible()
  await expect(fullRecap).toContainText('Goal: Say hello to the recap', { timeout: 30_000 })
})
