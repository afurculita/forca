import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import {
  ensureTerminalVisible,
  waitForActiveWorktree,
  waitForSessionReady
} from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

// Forca fork only: a small local site served from a workspace terminal, and reads and writes of
// its page's cookies and storage, for the dev badge's state tests (LOCAL-270..272).

export type LocalSite = { tabId: string; stop: () => void }

async function serverAnswers(port: number): Promise<boolean> {
  try {
    return (await fetch(`http://127.0.0.1:${port}/`)).ok
  } catch {
    return false
  }
}

function stopServer(port: number): void {
  try {
    const pids = execFileSync('lsof', ['-t', `-iTCP:${port}`, '-sTCP:LISTEN'], {
      encoding: 'utf8'
    })
    for (const pid of pids.trim().split('\n').filter(Boolean)) {
      process.kill(Number(pid))
    }
  } catch {
    // Nothing listens any more.
  }
}

/** Serves a one-page site from the active workspace's terminal and opens it in a browser tab. */
export async function openLocalSiteWithBadge(
  page: Page,
  electronApp: ElectronApplication,
  port: number,
  folderName: string,
  files: Record<string, string> = {}
): Promise<LocalSite> {
  await waitForSessionReady(page)
  await dismissSetupScriptPrompts(page)
  await waitForActiveWorktree(page)
  const worktreePath = await page.evaluate(() => {
    const state = window.__store!.getState()
    const all = Object.values(state.worktreesByRepo).flat()
    return all.find((worktree) => worktree.id === state.activeWorktreeId)?.path ?? ''
  })
  expect(worktreePath).not.toBe('')
  const site = path.join(worktreePath, folderName)
  mkdirSync(site, { recursive: true })
  writeFileSync(path.join(site, 'index.html'), '<!doctype html><title>Local app</title><p>app</p>')
  for (const [name, text] of Object.entries(files)) {
    writeFileSync(path.join(site, name), text)
  }
  const stop = (): void => {
    stopServer(port)
    rmSync(site, { recursive: true, force: true })
  }
  try {
    await ensureTerminalVisible(page)
    const terminal = page.locator('.xterm').first()
    await expect(terminal).toBeVisible()
    await terminal.click()
    await page.keyboard.type(`cd ${site} && python3 -m http.server ${port} --bind 127.0.0.1`)
    await page.keyboard.press('Enter')
    await expect.poll(() => serverAnswers(port), { timeout: 20_000 }).toBe(true)
    const tabId = await page.evaluate((url) => {
      const state = window.__store!.getState()
      return (
        state.createBrowserTab(state.activeWorktreeId ?? '', url, {
          browserRuntimeEnvironmentId: null
        })?.id ?? ''
      )
    }, `http://127.0.0.1:${port}/`)
    expect(tabId).not.toBe('')
    await expect(page.locator('[data-forca-dev-badge]:visible')).toBeVisible({ timeout: 45_000 })
    await expect
      .poll(() => runInPage(electronApp, port, 'document.readyState').catch(() => ''))
      .toBe('complete')
    return { tabId, stop }
  } catch (error) {
    stop()
    throw error
  }
}

/**
 * Runs `code` in the page served on `port` and returns its result. With two pages on the same
 * address (two users side by side), `index` picks one, oldest first.
 */
export function runInPage(
  electronApp: ElectronApplication,
  port: number,
  code: string,
  index = 0
): Promise<unknown> {
  return electronApp.evaluate(
    async ({ webContents }, args) => {
      const guests = webContents
        .getAllWebContents()
        .filter(
          (contents) =>
            contents.getType() === 'webview' &&
            contents.getURL().startsWith(`http://127.0.0.1:${args.port}/`)
        )
        .sort((a, b) => a.id - b.id)
      const guest = guests[args.index]
      if (!guest) {
        throw new Error(`no page on port ${args.port}`)
      }
      return guest.executeJavaScript(args.code, true)
    },
    { port, code, index }
  )
}

export async function pageStorage(
  electronApp: ElectronApplication,
  port: number,
  index = 0
): Promise<unknown> {
  return runInPage(
    electronApp,
    port,
    '({ local: Object.entries(localStorage), session: Object.entries(sessionStorage) })',
    index
  ).catch(() => null)
}

type TestCookie = { name: string; value: string; httpOnly: boolean }

/** Sets a cookie in the session of the page served on `url`'s port, as its server would. */
export function setPageCookie(
  electronApp: ElectronApplication,
  url: string,
  cookie: TestCookie,
  index = 0
): Promise<void> {
  return electronApp.evaluate(
    async ({ webContents }, args) => {
      const guest = webContents
        .getAllWebContents()
        .filter((contents) => contents.getType() === 'webview' && contents.getURL() === args.url)
        .sort((a, b) => a.id - b.id)[args.index]
      if (!guest) {
        throw new Error('no page')
      }
      await guest.session.cookies.set({ url: args.url, ...args.cookie })
    },
    { url, cookie, index }
  )
}

/** The page's cookies by name, as its session holds them. */
export function pageCookies(
  electronApp: ElectronApplication,
  url: string,
  index = 0
): Promise<TestCookie[]> {
  return electronApp.evaluate(
    async ({ webContents }, args) => {
      const guest = webContents
        .getAllWebContents()
        .filter((contents) => contents.getType() === 'webview' && contents.getURL() === args.url)
        .sort((a, b) => a.id - b.id)[args.index]
      const cookies = guest ? await guest.session.cookies.get({ url: args.url }) : []
      return cookies
        .map((cookie) => ({
          name: cookie.name,
          value: cookie.value,
          httpOnly: Boolean(cookie.httpOnly)
        }))
        .sort((a, b) => a.name.localeCompare(b.name))
    },
    { url, index }
  )
}
