import { writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import path from 'node:path'
import {
  expect,
  type ElectronApplication,
  type Locator,
  type Page
} from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { createRestartSession } from '../desktop/electron-fixtures/orca-restart'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { attachGitRepo } from '../golden-journeys/multi-window/multi-window-golden-steps'
import { cleanupTestRepository } from '../global-teardown'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'
import { createSeededTestRepo } from '../workspaces/repository-fixtures/seeded-test-repo'
import { startChat } from './room-two-chats-e2e-setup'
import { run, wrapperPath } from './room-tree-e2e-setup'
import { settingsTab } from './settings-tab-e2e'
import { closeToasts, turnSpacesOn } from './spaces-e2e-setup'
import { startBoxInput, startBoxList } from './start-box-e2e'

// Forca fork only (FOR-433, fleet/plans/forca-urls.md step 12): for each kind of place, Copy Link
// from its sidebar row, paste the link in the Start box, and land on the same place; again after a
// restart. A web page cannot open forca://; `orca go <url>` can.

const T = { timeout: 30_000 }

async function pageServer(): Promise<{ base: string; close: () => void }> {
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end(
      `<title>Page ${request.url}</title><h1>${request.url}</h1>` +
        '<a id="forca" href="forca://settings/appearance">Forca settings</a> ' +
        '<a id="next" href="/next">Next</a>'
    )
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (address === null || typeof address === 'string') {
    throw new Error('The test server has no port.')
  }
  return { base: `http://127.0.0.1:${address.port}`, close: () => server.close() }
}

/** The tab in the focused pane of the workspace on screen. */
function focusedTabId(page: Page): Promise<string> {
  return page.evaluate(() => {
    const state = window.__store!.getState()
    const wt = state.activeWorktreeId ?? ''
    const groups = state.groupsByWorktree[wt] ?? []
    const groupId = state.activeGroupIdByWorktree[wt]
    return (groups.find((g) => g.id === groupId) ?? groups[0])?.activeTabId ?? ''
  })
}

/** A tab's sidebar row: a chat row, or a row under Tabs. */
function rowOf(page: Page, tabId: string) {
  return page
    .locator(`[data-forca-space-chat^="${tabId}:"], [data-forca-workspace-open-tab="${tabId}"]`)
    .first()
}

/** Copy Link from a tab's sidebar row; returns what the clipboard holds. */
function copyLink(page: Page, app: ElectronApplication, tabId: string): Promise<string> {
  return copyRowLink(page, app, rowOf(page, tabId))
}

/** Copy Link from a sidebar row's right-click menu; returns what the clipboard holds. */
async function copyRowLink(page: Page, app: ElectronApplication, row: Locator): Promise<string> {
  await app.evaluate(({ clipboard }) => clipboard.writeText(''))
  // "Link copied" notices pile up over the bottom of the sidebar.
  await closeToasts(page)
  // A row that redraws (a title or a page address settling) closes its menu; open it again.
  await expect(async () => {
    await row.click({ button: 'right', timeout: 5_000 })
    await page
      .locator('[role="menu"]')
      .getByRole('menuitem', { name: 'Copy Link' })
      .first()
      .click({ timeout: 5_000 })
  }).toPass({ timeout: 60_000 })
  let text = ''
  await expect
    .poll(async () => (text = await app.evaluate(({ clipboard }) => clipboard.readText())), T)
    .not.toBe('')
  return text
}

/**
 * Puts a link in the Start box and presses Enter on its "Go to" row, until another tab is in
 * front. A web page that just loaded can take the keyboard focus once; that try is done again.
 */
async function enterInStartBox(
  page: Page,
  text: string,
  landed?: () => Promise<boolean>
): Promise<void> {
  const before = await focusedTabId(page)
  const arrived = landed ?? (async () => (await focusedTabId(page)) !== before)
  await expect(async () => {
    const input = await startBoxInput(page)
    const { list, field } = startBoxList(page)
    if (!(await input.isVisible())) {
      await page.getByTestId('sidebar-start-box').click()
    }
    await input.fill(text)
    await expect(field).toHaveValue(text, { timeout: 2_000 })
    // The first row goes there: "Go to" for forca://, "Open file" or the page for the others.
    await expect(list.getByRole('option').first()).toHaveAttribute('aria-selected', 'true', {
      timeout: 2_000
    })
    await expect(input).toBeFocused({ timeout: 1_000 })
    await page.keyboard.press('Enter')
    await expect.poll(arrived, { timeout: 5_000 }).toBe(true)
  }).toPass({ timeout: 60_000 })
}

function activeWorkspace(page: Page): Promise<string> {
  return page.evaluate(() => window.__store!.getState().activeWorktreeId ?? '')
}

/** From the other workspace, a workspace's link in the Start box goes back to it. */
async function workspaceRoundTrip(page: Page, wt: string, other: string, link: string) {
  await page.locator(`[data-forca-space-workspace="${other}"]`).first().click()
  await expect.poll(() => activeWorkspace(page), T).toBe(other)
  await enterInStartBox(page, link, async () => (await activeWorkspace(page)) === wt)
}

/**
 * The place landed on is the linked one: the same link, or the same page with more detail (Memory
 * writes its project into its address once it has shown).
 */
function expectSamePlace(landed: string, link: string): void {
  expect(landed === link || landed.startsWith(`${link}/`), `${landed} is ${link}`).toBe(true)
}

/** What a kind of place shows in: a file in the editor, a chat as a chat, the rest as named. */
const TAB_KIND: Record<string, string> = {
  terminal: 'terminal',
  file: 'editor',
  chat: 'agent-session'
}

/**
 * Pastes a link in the Start box and goes there; checks the tab is the right kind and returns the
 * link Copy Link gives for it.
 */
async function goByStartBox(
  page: Page,
  app: ElectronApplication,
  kind: string,
  link: string
): Promise<string> {
  await enterInStartBox(page, link)
  const tabId = await focusedTabId(page)
  const contentType = await page.evaluate((id) => {
    const state = window.__store!.getState()
    return state.unifiedTabsByWorktree[state.activeWorktreeId ?? '']?.find((t) => t.id === id)
      ?.contentType
  }, tabId)
  expect(contentType, `${link} opens in a ${TAB_KIND[kind] ?? 'browser'} tab`).toBe(
    TAB_KIND[kind] ?? 'browser'
  )
  return copyLink(page, app, tabId)
}

test('every kind of place: Copy Link, paste in the Start box, same place, also after a restart', async (// oxlint-disable-next-line no-empty-pattern -- manages its own restart session and repo
{}, testInfo) => {
  // Opens eleven kinds of place, round-trips each link, restarts, and round-trips them again.
  test.setTimeout(300_000)
  const repoPath = createSeededTestRepo({ publishPath: false })
  const pages = await pageServer()
  const session = createRestartSession(testInfo)
  let currentApp: ElectronApplication | undefined
  try {
    const first = await session.launch()
    currentApp = first.app
    const page = first.page
    await waitForSessionReady(page)
    await dismissSetupScriptPrompts(page)
    const { primaryWorktreeId: wt } = await attachGitRepo(page, repoPath, 1)
    await page.evaluate(async (claude) => {
      await window.__store!.getState().updateSettings({
        nativeChatProviders: { claude: true, codex: true },
        defaultTuiAgent: 'claude',
        claudeCodeThemeSyncOffer: 'settled',
        agentCmdOverrides: { claude }
      })
    }, wrapperPath)
    await turnSpacesOn(page, { sidebarOnlyTabs: true })
    const repo = await page.evaluate((id) => {
      const all = Object.values(window.__store!.getState().worktreesByRepo).flat()
      const repoId = all.find((w) => w.id === id)?.repoId ?? ''
      return { repoId, other: all.find((w) => w.repoId === repoId && w.id !== id)?.id ?? '' }
    }, wt)
    expect(repo.other).not.toBe('')
    const userDataPath = await currentApp.evaluate(({ app }) => app.getPath('userData'))
    const made = await run(
      process.execPath,
      [
        path.join(process.cwd(), 'out', 'cli', 'index.js'),
        'fleet-tasks',
        'create',
        '--tracker',
        'local',
        '--source',
        repo.repoId,
        '--title',
        'Round trip task',
        '--json'
      ],
      {
        env: {
          ...Object.fromEntries(
            Object.entries(process.env).filter(([key]) => !key.startsWith('ORCA_'))
          ),
          ORCA_USER_DATA_PATH: userDataPath
        }
      }
    )
    const taskKey = /"key"\s*:\s*"([A-Z]+-\d+)"/.exec(made.stdout)?.[1] ?? ''
    expect(taskKey, made.stdout).not.toBe('')

    // The places: a terminal, a file, a web page, four Forca pages and a chat.
    const tabs: Record<string, string> = {}
    await page.evaluate((id) => {
      const store = window.__store!.getState()
      store.setActiveView('terminal')
      store.setActiveWorktree(id)
    }, wt)
    await expect
      .poll(() => page.evaluate(() => window.__store!.getState().activeWorktreeId), T)
      .toBe(wt)
    const opening = await focusedTabId(page)
    await page.evaluate((id) => window.__store!.getState().createTab(id), wt)
    await expect.poll(() => focusedTabId(page), T).not.toBe(opening)
    tabs.terminal = await focusedTabId(page)
    await expect(rowOf(page, tabs.terminal)).toBeVisible(T)
    const root = await page.evaluate(
      (id) =>
        Object.values(window.__store!.getState().worktreesByRepo)
          .flat()
          .find((w) => w.id === id)?.path ?? '',
      wt
    )
    writeFileSync(path.join(root, 'round-trip-notes.md'), '# Notes\n\nline three\n')
    await page.evaluate(
      ({ id, root }) =>
        window.__store!.getState().openFile({
          filePath: `${root}/round-trip-notes.md`,
          relativePath: 'round-trip-notes.md',
          worktreeId: id,
          language: 'markdown',
          mode: 'edit'
        }),
      { id: wt, root }
    )
    await expect.poll(() => focusedTabId(page), T).not.toBe(tabs.terminal)
    tabs.file = await focusedTabId(page)
    await page.evaluate(
      ({ id, url }) => window.__store!.getState().createBrowserTab(id, url, { activate: true }),
      { id: wt, url: `${pages.base}/hello` }
    )
    await expect.poll(() => focusedTabId(page), T).not.toBe(tabs.file)
    tabs.web = await focusedTabId(page)
    await expect
      .poll(
        () =>
          page.evaluate(
            (id) => window.__store!.getState().browserTabsByWorktree[id]?.some((t) => t.loading),
            wt
          ),
        T
      )
      .toBe(false)
    for (const kind of ['settings/appearance', 'tasks', 'memory', 'focus', 'links']) {
      await enterInStartBox(page, `forca://${kind}`)
      tabs[kind] = await focusedTabId(page)
    }

    // Copy Link on each row gives the place's own link. The chat comes last: starting it puts the
    // view on screen into its room.
    const links: Record<string, string> = {}
    for (const [kind, tabId] of Object.entries(tabs)) {
      links[kind] = await copyLink(page, currentApp, tabId)
    }
    await startChat(page, wt, 'round trip chat')
    tabs.chat = await focusedTabId(page)
    links.chat = await copyLink(page, currentApp, tabs.chat)
    // A task: open it on the Tasks tab, whose address becomes the task's.
    await rowOf(page, tabs.tasks).click()
    await page.locator('[data-forca-page-tab="tasks"]').getByText('Round trip task').first().click()
    await expect
      .poll(
        () =>
          page.evaluate(
            (id) => (window.__store!.getState().browserTabsByWorktree[id] ?? []).map((t) => t.url),
            wt
          ),
        T
      )
      .toContain(`forca://tasks/${taskKey}`)
    tabs.task = tabs.tasks
    links.task = await copyLink(page, currentApp, tabs.task)
    // A workspace, from its row under Folders.
    const workspaceLink = await copyRowLink(
      page,
      currentApp,
      page.locator(`[data-forca-space-workspace="${wt}"]`).first()
    )
    expect(workspaceLink).toBe(`forca://workspace/${encodeURIComponent(wt)}`)
    expect(links.terminal).toMatch(/^forca:\/\/terminal\//)
    expect(links.file).toBe(`file://${root}/round-trip-notes.md`)
    expect(links.web).toBe(`${pages.base}/hello`)
    expect(links['settings/appearance']).toBe('forca://settings/appearance')
    expect(links.tasks).toBe('forca://tasks')
    expect(links.memory).toMatch(/^forca:\/\/memory/)
    expect(links.focus).toMatch(/^forca:\/\/focus/)
    expect(links.links).toBe('forca://links')
    expect(links.chat).toMatch(/^forca:\/\/chat\//)
    expect(links.task).toBe(`forca://tasks/${taskKey}`)

    // Pasting each link in the Start box lands on that same place.
    const kinds = Object.keys(tabs)
    for (const [index, kind] of kinds.entries()) {
      await rowOf(page, tabs[kinds[(index + 1) % kinds.length]]).click()
      expectSamePlace(await goByStartBox(page, currentApp, kind, links[kind]), links[kind])
    }
    await workspaceRoundTrip(page, wt, repo.other, workspaceLink)

    await session.close(currentApp)
    currentApp = undefined

    // After a restart, each link still lands on its place.
    const second = await session.launch()
    currentApp = second.app
    await waitForSessionReady(second.page)
    await expect(second.page.locator('[data-forca-space-sidebar]')).toBeVisible(T)
    for (const kind of kinds) {
      expectSamePlace(await goByStartBox(second.page, currentApp, kind, links[kind]), links[kind])
    }
    await workspaceRoundTrip(second.page, wt, repo.other, workspaceLink)
  } finally {
    pages.close()
    await session.dispose(currentApp)
    cleanupTestRepository(repoPath)
  }
})

test('a web page cannot open forca://, and orca go can', async ({ orcaPage, electronApp }) => {
  // A page clicks a forca:// link, then a plain one; then the CLI opens Settings.
  test.setTimeout(150_000)
  const pages = await pageServer()
  try {
    await waitForSessionReady(orcaPage)
    const wt = await orcaPage.evaluate(() => window.__store!.getState().activeWorktreeId ?? '')
    await orcaPage.evaluate(
      ({ id, url }) => window.__store!.getState().createBrowserTab(id, url, { activate: true }),
      { id: wt, url: `${pages.base}/start` }
    )
    const click = (id: string): Promise<boolean> =>
      electronApp.evaluate(
        async ({ webContents }, { url, id }) => {
          const guest = webContents.getAllWebContents().find((wc) => wc.getURL() === url)
          if (!guest) {
            return false
          }
          await guest.executeJavaScript(`document.getElementById('${id}').click()`, true)
          return true
        },
        { url: `${pages.base}/start`, id }
      )
    await expect.poll(() => click('forca'), T).toBe(true)
    // The plain link after it goes through, so the forca:// click had its chance first.
    await expect.poll(() => click('next'), T).toBe(true)
    await expect
      .poll(
        () =>
          orcaPage.evaluate(
            (id) => window.__store!.getState().browserTabsByWorktree[id]?.map((t) => t.url) ?? [],
            wt
          ),
        T
      )
      .toContain(`${pages.base}/next`)
    await expect(settingsTab(orcaPage)).toHaveCount(0)

    // `orca go` goes there.
    const userDataPath = await electronApp.evaluate(({ app }) => app.getPath('userData'))
    const env = {
      ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('ORCA_'))),
      ORCA_USER_DATA_PATH: userDataPath
    }
    const went = await run(
      process.execPath,
      [path.join(process.cwd(), 'out', 'cli', 'index.js'), 'go', 'forca://settings/appearance'],
      { env }
    )
    expect(went.stdout).toContain('Opened forca://settings/appearance')
    await expect
      .poll(() => orcaPage.evaluate(() => window.__store!.getState().activeView), T)
      .not.toBe('')
    await expect(settingsTab(orcaPage), went.stdout + went.stderr).toBeVisible(T)

    // Escape with nothing focused leaves a Settings tab that is not on screen open.
    const settingsOpen = () =>
      orcaPage.evaluate(
        (id) =>
          (window.__store!.getState().browserTabsByWorktree[id] ?? []).some((t) =>
            t.url.startsWith('forca://settings')
          ),
        wt
      )
    await orcaPage.evaluate(
      ({ id, url }) => window.__store!.getState().createBrowserTab(id, url, { activate: true }),
      { id: wt, url: `${pages.base}/after` }
    )
    await expect(settingsTab(orcaPage)).toBeHidden(T)
    await orcaPage.evaluate(() => {
      const focused = document.activeElement
      if (focused instanceof HTMLElement) {
        focused.blur()
      }
    })
    await orcaPage.keyboard.press('Escape')
    expect(await settingsOpen()).toBe(true)
  } finally {
    pages.close()
  }
})
