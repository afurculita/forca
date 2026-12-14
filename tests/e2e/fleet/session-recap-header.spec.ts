import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'
import { makeChatRoom } from './chat-room-hook'

// Forca fork only: a chat's recap strip sits below the chat's floating header, never under it, so the
// header's buttons stay clickable. A fake `claude` answers; no model is called.

const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-recap-header-'))
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'claude-prompts-stub.cjs')
  )} ${JSON.stringify(path.join(stubRoot, 'claude-stub.jsonl'))} "$@"\n`
)
chmodSync(wrapperPath, 0o755)
test.use({ orcaAppExtraEnv: { PATH: `${stubRoot}${path.delimiter}${process.env.PATH ?? ''}` } })

type Box = { x: number; y: number; width: number; height: number }

async function box(locator: Locator): Promise<Box> {
  const found = await locator.boundingBox()
  expect(found).not.toBeNull()
  return found as Box
}

async function openChatWithRecap(page: Page): Promise<Locator> {
  await waitForSessionReady(page)
  await dismissSetupScriptPrompts(page)
  await waitForActiveWorktree(page)
  await page.evaluate(async (claude) => {
    await window.__store!.getState().updateSettings({
      nativeChatProviders: { claude: true, codex: true },
      defaultTuiAgent: 'claude',
      claudeCodeThemeSyncOffer: 'settled',
      agentCmdOverrides: { claude }
    })
  }, wrapperPath)
  await page.getByRole('button', { name: 'New tab', exact: true }).last().click({ force: true })
  await page
    .getByRole('menuitem', { name: /^Claude(?:\s|$)/ })
    .first()
    .click({ force: true })
  const chat = page.locator('[data-native-chat-root="true"]').last()
  await expect(chat).toBeVisible({ timeout: 30_000 })
  await chat.getByRole('textbox').click({ force: true })
  await page.keyboard.type('hello recap')
  await chat.getByRole('button', { name: 'Send', exact: true }).click({ force: true })
  await expect(chat.locator('[data-forca-session-recap]')).toBeVisible({ timeout: 30_000 })
  return chat
}

/** Whether the point's top element is inside an element matching `selector`. */
async function hits(button: Locator, selector: string): Promise<boolean> {
  const center = await box(button)
  return button
    .page()
    .evaluate(({ x, y, selector }) => Boolean(document.elementFromPoint(x, y)?.closest(selector)), {
      x: center.x + center.width / 2,
      y: center.y + center.height / 2,
      selector
    })
}

/** The strip starts at or below the header's bottom, and the header's first button gets the click. */
async function expectStripBelowHeader(chat: Locator): Promise<void> {
  const header = chat.locator('.pane-title-bar').first()
  const strip = chat.locator('[data-forca-session-recap]')
  await expect
    .poll(async () => {
      const headerBox = await box(header)
      return (await box(strip)).y - (headerBox.y + headerBox.height)
    })
    .toBeGreaterThanOrEqual(-0.5)
  // The first message sits close under the strip: the transcript's header padding does not stack on it.
  const gap = await chat.evaluate((root) => {
    const stripBottom = root
      .querySelector('[data-forca-session-recap]')!
      .getBoundingClientRect().bottom
    const inset = root.querySelector<HTMLElement>('.native-chat-transcript-inset')!
    return (
      inset.getBoundingClientRect().top +
      Number.parseFloat(getComputedStyle(inset).paddingTop) -
      stripBottom
    )
  })
  expect(gap).toBeGreaterThanOrEqual(0)
  expect(gap).toBeLessThan(24)
  await expect.poll(() => hits(header.locator('button').first(), '.pane-title-bar')).toBe(true)
}

test('the recap strip sits below the chat header and leaves its buttons clickable', async ({
  orcaPage
}, testInfo) => {
  const chat = await openChatWithRecap(orcaPage)
  await expectStripBelowHeader(chat)
  await orcaPage.screenshot({ path: testInfo.outputPath('recap-strip.png') })
  const header = await box(chat.locator('.pane-title-bar').first())
  const strip = await box(chat.locator('[data-forca-session-recap]'))
  await orcaPage.screenshot({
    path: testInfo.outputPath('recap-strip-header.png'),
    clip: {
      x: header.x,
      y: header.y,
      width: header.width,
      height: strip.y + strip.height + 60 - header.y
    }
  })

  // In a room the header gains the tree button at its left; it must take the click too.
  const sessionId = await orcaPage.evaluate(() => {
    const state = window.__store!.getState()
    const tabs = Object.values(state.unifiedTabsByWorktree).flat()
    return tabs.findLast((tab) => tab.contentType === 'agent-session')?.entityId ?? ''
  })
  expect(sessionId).not.toBe('')
  await makeChatRoom(orcaPage, `session:${sessionId}`)
  const tree = chat.locator(`[data-chat-room-tree-button="session:${sessionId}"]`)
  await expect(tree).toBeVisible()
  await expectStripBelowHeader(chat)
  await expect.poll(() => hits(tree, '[data-chat-room-tree-button]')).toBe(true)
  await orcaPage.screenshot({ path: testInfo.outputPath('recap-strip-room.png') })
})
