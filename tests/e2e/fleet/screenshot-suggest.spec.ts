import { execFileSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

// Forca fork only: a screenshot macOS just saved shows as a chip above the chat composer, and
// Attach adds it like a dropped file. The watcher watches a temp folder instead of the Desktop; the
// test marks its PNG with the flag macOS puts on screenshots.

const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-screenshot-'))
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'claude-prompts-stub.cjs')
  )} ${JSON.stringify(path.join(stubRoot, 'claude-stub.jsonl'))} "$@"\n`
)
chmodSync(wrapperPath, 0o755)
const screenshotDir = path.join(stubRoot, 'screenshots')
mkdirSync(screenshotDir)
// A 1x1 PNG.
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
)

/** Saves a PNG the way macOS saves a screenshot: written, then flagged. */
function saveImage(name: string): void {
  const file = path.join(screenshotDir, name)
  writeFileSync(file, png)
  execFileSync('/usr/bin/xattr', ['-w', 'com.apple.metadata:kMDItemIsScreenCapture', '1', file])
}

test.use({
  orcaAppExtraEnv: {
    PATH: `${stubRoot}${path.delimiter}${process.env.PATH ?? ''}`,
    ORCA_E2E_SCREENSHOT_DIR: screenshotDir
  }
})

test('new screenshots are suggested in the chat, and approving adds them to the message', async ({
  orcaPage
}) => {
  test.skip(process.platform !== 'darwin', 'screenshot suggestions are macOS only')
  const T = { timeout: 30_000 }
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

  await orcaPage.getByRole('button', { name: 'New tab', exact: true }).last().click({ force: true })
  await orcaPage
    .getByRole('menuitem', { name: /^Claude(?:\s|$)/ })
    .first()
    .click({ force: true })
  const chatRoot = orcaPage.locator('[data-native-chat-root="true"]').last()
  const chatBox = chatRoot.getByRole('textbox')
  await expect(chatBox).toBeVisible(T)
  await chatBox.click({ force: true })
  await orcaPage.keyboard.type('hello')
  await orcaPage.keyboard.press('Enter')
  await expect(orcaPage.getByText('Stub reply.').first()).toBeVisible(T)
  await chatBox.click({ force: true })

  saveImage('Screenshot 2026-12-15 at 10.00.00.png')
  saveImage('Screenshot 2026-12-15 at 10.00.05.png')

  // One suggestion card in the chat, not above the composer, holding both screenshots.
  const card = chatRoot.locator('[data-fleet-screenshot-suggestion]')
  await expect(card).toHaveCount(1, T)
  await expect(card).toContainText('You took 2 screenshots', T)
  await expect(
    chatRoot.locator('[data-native-chat-composer-scope] [data-fleet-screenshot-suggestion]')
  ).toHaveCount(0)
  await expect(card.getByRole('img')).toHaveCount(2)
  await card.screenshot({ path: path.join(stubRoot, 'card.png') })
  await chatRoot.screenshot({ path: path.join(stubRoot, 'chat.png') })

  await card.getByRole('button', { name: 'Add to message' }).click()
  await expect(card).toHaveCount(0)
  const attachments = chatRoot.locator('[data-native-chat-composer-attachments]')
  await expect(attachments).toBeVisible(T)
  await expect(attachments.getByRole('img')).toHaveCount(2, T)
  await chatRoot.screenshot({ path: path.join(stubRoot, 'attached.png') })
  console.log(`screenshots in ${stubRoot}`)
})
