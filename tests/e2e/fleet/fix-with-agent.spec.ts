import { execFileSync } from 'node:child_process'
import { chmodSync, existsSync, mkdtempSync, writeFileSync } from 'node:fs'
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

// Forca fork only (LOCAL-265): the red error count's "Fix with agent" sends the page's address,
// console errors, failed requests, a screenshot and the server's last output to the room's agent.
// A fake `claude` plays the agent; no model is called.

const PORT = 51_881
const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR
const T = { timeout: 30_000 }
const PAGE = `<!doctype html><title>Broken 265</title><p>hello</p><script>
  console.error('boom-265')
  fetch('/missing-265.json')
</script>`

const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-fix-with-agent-'))
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'claude-prompts-stub.cjs')
  )} ${JSON.stringify(path.join(stubRoot, 'claude-stub.jsonl'))} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

test.use({ orcaAppExtraEnv: { PATH: `${stubRoot}${path.delimiter}${process.env.PATH ?? ''}` } })

async function startServerInTerminal(page: Page, folder: string): Promise<void> {
  await ensureTerminalVisible(page)
  const terminal = page.locator('.xterm').first()
  await expect(terminal).toBeVisible()
  await terminal.click()
  await page.keyboard.type(`python3 -m http.server ${PORT} --bind 127.0.0.1 --directory ${folder}`)
  await page.keyboard.press('Enter')
}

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

test('Fix with agent sends the page errors and server output to a room agent', async ({
  orcaPage
}) => {
  // Why: it starts a real server in a terminal, waits for a port scan, then starts a room chat.
  test.setTimeout(150_000)
  const folder = mkdtempSync(path.join(os.tmpdir(), 'forca-fix-with-agent-site-'))
  writeFileSync(path.join(folder, 'index.html'), PAGE)
  try {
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
    await startServerInTerminal(orcaPage, folder)
    await expect.poll(serverAnswers, { timeout: 20_000 }).toBe(true)
    const tabId = await orcaPage.evaluate((url) => {
      const state = window.__store!.getState()
      return (
        state.createBrowserTab(state.activeWorktreeId ?? '', url, {
          browserRuntimeEnvironmentId: null
        })?.id ?? ''
      )
    }, `http://127.0.0.1:${PORT}/`)
    expect(tabId).not.toBe('')
    // The badge shows once a port scan found the server, so its terminal can be read.
    await expect(orcaPage.locator('[data-forca-dev-badge]:visible')).toBeVisible({
      timeout: 45_000
    })

    const count = orcaPage.locator(`[data-tab-id="${tabId}"] [data-forca-page-errors]`)
    await expect(count).toHaveText('2', T)
    await count.click()
    const fix = orcaPage.getByRole('menuitem', { name: 'Fix with agent' })
    await expect(fix).toBeVisible()
    if (SCREENSHOTS) {
      await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'fix-with-agent-menu.png') })
    }
    await fix.click()

    // A room chat starts with the report and floats over the page.
    await expect(orcaPage.locator('[data-tab-chat-room-window="agent"]')).toBeVisible(T)
    const chatRoot = orcaPage.locator('[data-native-chat-root="true"]').last()
    const text = (): Promise<string> => chatRoot.innerText().catch(() => '')
    await expect.poll(text, T).toContain('shows errors')
    const sent = await text()
    if (SCREENSHOTS) {
      await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'fix-with-agent-chat.png') })
    }
    expect(sent).toContain(`http://127.0.0.1:${PORT}/`)
    expect(sent).toContain('boom-265')
    expect(sent).toContain(`404 http://127.0.0.1:${PORT}/missing-265.json`)
    // The server's own log line for the missing file.
    expect(sent).toContain('GET /missing-265.json HTTP/1.1" 404')
    const shot = /\S*forca-fix-with-agent\S*\.png/.exec(sent)?.[0] ?? ''
    expect(shot).not.toBe('')
    expect(existsSync(shot)).toBe(true)
  } finally {
    stopServer()
  }
})
