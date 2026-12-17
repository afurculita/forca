import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import {
  ensureTerminalVisible,
  waitForActiveWorktree,
  waitForSessionReady
} from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

// Forca fork only (LOCAL-269): the dev badge's "Go to route" lists the app's routes from its
// framework's folders (a Next app here) and the paths visited on its server, and opens one in the
// tab; a route with a value asks for it first.

const PORT = 51_887
const SITE = 'app-routes-site-269'
const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

function write(root: string, file: string, text: string): void {
  mkdirSync(path.dirname(path.join(root, file)), { recursive: true })
  writeFileSync(path.join(root, file), text)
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

function tabUrl(page: Page, tabId: string): Promise<string> {
  return page.evaluate((id) => {
    const state = window.__store!.getState()
    const tabs = state.browserTabsByWorktree[state.activeWorktreeId ?? ''] ?? []
    return tabs.find((tab) => tab.id === id)?.url ?? ''
  }, tabId)
}

test('Go to route lists the app routes and opens one in the tab', async ({ orcaPage }) => {
  // Why: it starts a real server in a terminal and waits for a port scan before the badge shows.
  test.setTimeout(150_000)
  await waitForSessionReady(orcaPage)
  await dismissSetupScriptPrompts(orcaPage)
  await waitForActiveWorktree(orcaPage)
  const worktreePath = await orcaPage.evaluate(() => {
    const state = window.__store!.getState()
    const all = Object.values(state.worktreesByRepo).flat()
    return all.find((worktree) => worktree.id === state.activeWorktreeId)?.path ?? ''
  })
  expect(worktreePath).not.toBe('')
  const site = path.join(worktreePath, SITE)
  write(site, 'package.json', JSON.stringify({ dependencies: { next: '15.0.0' } }))
  write(site, 'app/page.tsx', 'export default function Home() {}')
  write(site, 'app/about/page.tsx', 'export default function About() {}')
  write(site, 'app/posts/[id]/page.tsx', 'export default function Post() {}')
  write(site, 'app/layout.tsx', 'export default function Layout() {}')
  // What the test server serves for those routes.
  write(site, 'index.html', '<title>Home</title>')
  write(site, 'extra.html', '<title>Extra</title>')
  write(site, 'about/index.html', '<title>About</title>')
  write(site, 'posts/7/index.html', '<title>Post 7</title>')
  try {
    await ensureTerminalVisible(orcaPage)
    const terminal = orcaPage.locator('.xterm').first()
    await expect(terminal).toBeVisible()
    await terminal.click()
    await orcaPage.keyboard.type(`cd ${site} && python3 -m http.server ${PORT} --bind 127.0.0.1`)
    await orcaPage.keyboard.press('Enter')
    await expect.poll(serverAnswers, { timeout: 20_000 }).toBe(true)
    const tabId = await orcaPage.evaluate((url) => {
      const state = window.__store!.getState()
      return (
        state.createBrowserTab(state.activeWorktreeId ?? '', url, {
          browserRuntimeEnvironmentId: null
        })?.id ?? ''
      )
    }, `http://127.0.0.1:${PORT}/extra.html`)
    expect(tabId).not.toBe('')
    const badge = orcaPage.locator('[data-forca-dev-badge]:visible')
    await expect(badge).toBeVisible({ timeout: 45_000 })

    const openRoutes = async (): Promise<void> => {
      await badge.click()
      await orcaPage.locator('[data-forca-app-routes]:visible').click()
    }
    await openRoutes()
    const route = (template: string) =>
      orcaPage.locator(`[data-forca-app-route="${template}"]:visible`)
    await expect(route('/')).toBeVisible()
    await expect(route('/about')).toBeVisible()
    await expect(route('/posts/[id]')).toBeVisible()
    if (SCREENSHOTS) {
      await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'app-routes-menu.png') })
    }
    await route('/about').click()
    await expect.poll(() => tabUrl(orcaPage, tabId), { timeout: 15_000 }).toContain('/about')

    // The page this tab showed before is listed too; a route with a value asks for it.
    await openRoutes()
    await expect(orcaPage.locator('[data-forca-visited-route="/extra.html"]:visible')).toBeVisible()
    await route('/posts/[id]').click()
    const dialog = orcaPage.locator('[data-forca-route-dialog]:visible')
    await expect(dialog).toBeVisible()
    await dialog.getByRole('textbox').fill('7')
    await expect(dialog).toContainText('/posts/7')
    await dialog.getByRole('button', { name: 'Open' }).click()
    await expect(dialog).toHaveCount(0)
    await expect.poll(() => tabUrl(orcaPage, tabId), { timeout: 15_000 }).toContain('/posts/7')
  } finally {
    stopServer()
    rmSync(site, { recursive: true, force: true })
  }
})
