import { execFileSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import {
  ensureTerminalVisible,
  waitForActiveWorktree,
  waitForSessionReady
} from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

// Forca fork only (LOCAL-268): after an agent's turn that changed files, Forca reloads the
// workspace's local page, checks it and shows a before/after card in the agent's chat, with a
// button that sends the check to the agent. A fake `claude` plays the agent and edits the page.

const PORT = 51_886
const SITE = 'page-check-site-268'
const T = { timeout: 30_000 }
const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-page-check-'))
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'claude-prompts-stub.cjs')
  )} ${JSON.stringify(path.join(stubRoot, 'claude-stub.jsonl'))} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

test.use({ orcaAppExtraEnv: { PATH: `${stubRoot}${path.delimiter}${process.env.PATH ?? ''}` } })

async function serverAnswers(): Promise<boolean> {
  try {
    return (await fetch(`http://127.0.0.1:${PORT}/`)).ok
  } catch {
    return false
  }
}

function stopServer(): void {
  try {
    const pids = execFileSync('lsof', ['-t', `-iTCP:${PORT}`, '-sTCP:LISTEN'], { encoding: 'utf8' })
    for (const pid of pids.trim().split('\n').filter(Boolean)) {
      process.kill(Number(pid))
    }
  } catch {
    // Nothing listens any more.
  }
}

async function activeWorktreePath(page: Page): Promise<string> {
  return page.evaluate(() => {
    const state = window.__store!.getState()
    const all = Object.values(state.worktreesByRepo).flat()
    return all.find((worktree) => worktree.id === state.activeWorktreeId)?.path ?? ''
  })
}

test('a turn that edits files gets a page check card in its chat', async ({ orcaPage }) => {
  // Why: it starts a real server in a terminal, waits for a port scan, then runs a chat turn
  // and a reload of the page.
  test.setTimeout(180_000)
  await waitForSessionReady(orcaPage)
  await dismissSetupScriptPrompts(orcaPage)
  await waitForActiveWorktree(orcaPage)
  const worktreePath = await activeWorktreePath(orcaPage)
  expect(worktreePath).not.toBe('')
  const site = path.join(worktreePath, SITE)
  mkdirSync(site, { recursive: true })
  writeFileSync(path.join(site, 'index.html'), '<!doctype html><title>Check 268</title><p>v1</p>')
  try {
    await orcaPage.evaluate(async (claude) => {
      await window.__store!.getState().updateSettings({
        nativeChatProviders: { claude: true, codex: true },
        defaultTuiAgent: 'claude',
        claudeCodeThemeSyncOffer: 'settled',
        agentCmdOverrides: { claude }
      })
    }, wrapperPath)

    // The server runs in this workspace's terminal, so the workspace owns the page.
    await ensureTerminalVisible(orcaPage)
    const terminal = orcaPage.locator('.xterm').first()
    await expect(terminal).toBeVisible()
    await terminal.click()
    await orcaPage.keyboard.type(
      `python3 -m http.server ${PORT} --bind 127.0.0.1 --directory ${site}`
    )
    await orcaPage.keyboard.press('Enter')
    await expect.poll(serverAnswers, { timeout: 20_000 }).toBe(true)
    await orcaPage.evaluate((url) => {
      const state = window.__store!.getState()
      state.createBrowserTab(state.activeWorktreeId ?? '', url, {
        browserRuntimeEnvironmentId: null
      })
    }, `http://127.0.0.1:${PORT}/`)
    const badge = orcaPage.locator('[data-forca-dev-badge]:visible')
    await expect(badge).toBeVisible({ timeout: 45_000 })

    // The check is off until switched on from the badge's menu.
    await badge.click()
    const toggle = orcaPage.locator('[data-forca-page-check-toggle]:visible')
    await expect(toggle).toHaveAttribute('data-forca-page-check-toggle', 'off')
    await toggle.click()
    await expect(toggle).toHaveAttribute('data-forca-page-check-toggle', 'on')
    await orcaPage.keyboard.press('Escape')

    await orcaPage
      .getByRole('button', { name: 'New tab', exact: true })
      .last()
      .click({ force: true })
    await orcaPage
      .getByRole('menuitem', { name: /^Claude(?:\s|$)/ })
      .first()
      .click({ force: true })
    const chatRoot = orcaPage.locator('[data-native-chat-root="true"]').last()
    const chatBox = chatRoot.getByRole('textbox')
    await expect(chatBox).toBeVisible(T)

    // A turn with no edits gets no check.
    await chatBox.click({ force: true })
    await orcaPage.keyboard.type('just talk')
    await orcaPage.keyboard.press('Enter')
    await expect(chatRoot.getByText('Stub reply.').first()).toBeVisible(T)

    const edit = Buffer.from(
      JSON.stringify({
        file: `${SITE}/index.html`,
        text: "<!doctype html><title>Check 268</title><p>v2</p><script>console.error('boom-268')</script>"
      })
    ).toString('base64')
    await chatBox.click({ force: true })
    await orcaPage.keyboard.type(`edit-file ${edit}`)
    await orcaPage.keyboard.press('Enter')

    const card = chatRoot.locator('[data-fleet-page-check="problems"]')
    await expect(card).toBeVisible({ timeout: 45_000 })
    await expect(chatRoot.locator('[data-fleet-page-check]')).toHaveCount(1)
    await expect(card).toContainText('1 console errors')
    // A hidden window never paints its pages, so its shots stay empty and the card shows the
    // placeholders; a shown window gets real images.
    const hidden = process.env.ORCA_BACKGROUND_LAUNCH === '1'
    for (const name of ['Before', 'After']) {
      const shot = hidden
        ? card.locator('figure', { hasText: name })
        : card.getByRole('img', { name })
      await expect(shot).toBeVisible()
    }
    if (SCREENSHOTS) {
      await chatRoot.screenshot({ path: path.join(SCREENSHOTS, 'page-check-card.png') })
    }

    // Sent only on request; the agent's answering turn edits nothing, so no new check follows.
    await card.getByRole('button', { name: 'Send to agent' }).click()
    await expect(chatRoot.locator('[data-fleet-page-check]')).toHaveCount(0, T)
    const text = (): Promise<string> => chatRoot.innerText().catch(() => '')
    await expect.poll(text, T).toContain('After your last turn I reloaded the local page')
    await expect.poll(text, T).toContain('boom-268')
    await expect.poll(async () => (await text()).split('Stub reply.').length - 1, T).toBe(3)
    await expect(chatRoot.locator('[data-fleet-page-check]')).toHaveCount(0)
  } finally {
    stopServer()
    rmSync(site, { recursive: true, force: true })
  }
})
