import { execFile } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { makeChatRoom } from './chat-room-hook'
import { waitForActivePaneHookDescriptor } from '../terminal/input/terminal-active-pane'
import { waitForActivePanePtyId } from '../terminal/input/terminal'
import { createTerminalTabFromMenu } from '../terminal/layout/terminal-tab-menu'
import { execInTerminal } from '../terminal/layout/terminal-pane-operations'
import { attachGitRepo } from '../golden-journeys/multi-window/multi-window-golden-steps'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'
import {
  claudeTranscriptLines,
  enableNativeChatSetting,
  seedClaudeProviderSession,
  toggleTerminalTabToChatView
} from '../agents/session-fixtures/native-chat-transcript-fixture'

// Forca fork only (fleet/plans/spaces-rooms.md, step 5): spaces mode shows one project at a time,
// the dock and ⌘ number switch spaces, and a room's page in a space you left goes to sleep.

const run = promisify(execFile)

type SpacesHook = {
  store: { getState: () => { setOn: (on: boolean) => void; current: string | null } }
  sleepNow: (now: number) => Promise<string[]>
  swipe: (update: { kind: 'commit'; direction: 'back' | 'forward' }) => void
}

declare global {
  // oxlint-disable-next-line typescript-eslint/consistent-type-definitions -- declaration merging requires interface
  interface Window {
    __forcaSpaces?: SpacesHook
  }
}

async function makeSecondProject(page: Page, name: string): Promise<string> {
  const repoPath = path.join(mkdtempSync(path.join(tmpdir(), 'forca-space-')), name)
  mkdirSync(repoPath)
  writeFileSync(path.join(repoPath, 'README.md'), `# ${name}\n`)
  const git = (...args: string[]) => run('git', args, { cwd: repoPath })
  await git('init', '-q', '-b', 'main')
  await git('add', '.')
  await git(
    '-c',
    'user.name=e2e',
    '-c',
    'user.email=e2e@example.com',
    '-c',
    'commit.gpgsign=false',
    'commit',
    '-qm',
    'init'
  )
  const { repoId } = await attachGitRepo(page, repoPath, 1)
  return repoId
}

function shownSpace(page: Page): Promise<string | null> {
  return page.locator('[data-forca-space-sidebar]').getAttribute('data-forca-space-sidebar')
}

function activeRepo(page: Page): Promise<string> {
  return page.evaluate(() => {
    const state = window.__store?.getState()
    const active = state?.activeWorktreeId
    for (const [repoId, worktrees] of Object.entries(state?.worktreesByRepo ?? {})) {
      if (worktrees.some((worktree) => worktree.id === active)) {
        return repoId
      }
    }
    return ''
  })
}

/** Marks the active terminal as an agent in `state`, the way agent hooks report it. */
async function reportAgent(
  page: Page,
  state: 'working' | 'waiting',
  prompt: string
): Promise<void> {
  const { paneKey, worktreeId } = await waitForActivePaneHookDescriptor(page)
  await page.evaluate(
    ({ paneKey, worktreeId, state, prompt }) => {
      window.__store
        ?.getState()
        .setAgentStatus(paneKey, { state, agentType: 'claude', prompt }, prompt, undefined, {
          worktreeId
        })
    },
    { paneKey, worktreeId, state, prompt }
  )
}

/** The corner around the dock, where its peek and "All" open. */
async function bottomLeft(
  page: Page
): Promise<{ x: number; y: number; width: number; height: number }> {
  const dock = await page.locator('[data-forca-space-dock]').boundingBox()
  const bottom = dock ? dock.y + dock.height : 800
  const height = Math.min(520, bottom)
  return { x: 0, y: bottom - height, width: 560, height }
}

async function turnSpacesOn(page: Page): Promise<void> {
  // Upstream's setup-script card sits over the bottom of the sidebar, where the dock is.
  await dismissSetupScriptPrompts(page)
  await page
    .getByRole('button', { name: /^Workspace options/ })
    .first()
    .click()
  await page.locator('[data-forca-spaces-toggle]').click()
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-forca-space-sidebar]')).toBeVisible()
}

test('spaces: one project at a time, switched from the dock, ⌘ number and a sidebar swipe', async ({
  electronApp,
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  const first = await activeRepo(orcaPage)
  await reportAgent(orcaPage, 'working', 'Fix checkout tax rounding')
  const second = await makeSecondProject(orcaPage, 'billing')

  // Each project's colour (Repo.badgeColor) tints its space.
  await orcaPage.evaluate(
    async ({ first, second }) => {
      const state = window.__store?.getState()
      await state?.updateRepo(first, { badgeColor: '#e8833a' })
      await state?.updateRepo(second, { badgeColor: '#5b9cf2' })
    },
    { first, second }
  )
  await turnSpacesOn(orcaPage)
  await expect.poll(() => shownSpace(orcaPage)).toBe(first)
  const squares = orcaPage.locator('[data-forca-space-dock-square]')
  await expect(squares).toHaveCount(2)

  // A dock click shows the other project and opens its workspace.
  await orcaPage.locator(`[data-forca-space-dock-square="${second}"]`).click()
  await expect.poll(() => shownSpace(orcaPage)).toBe(second)
  await expect.poll(() => activeRepo(orcaPage)).toBe(second)
  await reportAgent(orcaPage, 'waiting', 'Approve the invoice migration')

  // ⌘1 follows the dock order: back to the first project. Main sends this message for ⌘1 (the key
  // itself does not reach main's shortcut routing in a hidden test window).
  await electronApp.evaluate(({ BrowserWindow }) => {
    BrowserWindow.getAllWindows()[0]?.webContents.send('ui:jumpToWorktreeIndex', 0)
  })
  await expect.poll(() => shownSpace(orcaPage)).toBe(first)
  await expect.poll(() => activeRepo(orcaPage)).toBe(first)

  // The other space's waiting chat: an orange count on its square and a row under Needs you.
  await expect(
    orcaPage.locator(`[data-forca-space-dock-square="${second}"] [data-forca-space-waiting="1"]`)
  ).toBeVisible()
  await expect(orcaPage.locator('[data-forca-space-needs-you]')).toContainText(
    'Approve the invoice migration'
  )
  await expect(orcaPage.locator('[data-forca-space-sidebar]')).toContainText(
    'Fix checkout tax rounding'
  )
  // Right-click on a chat row opens the same menu as in the normal sidebar.
  await orcaPage
    .locator('[data-forca-space-sidebar] [data-forca-space-chat]')
    .filter({ hasText: 'Fix checkout tax rounding' })
    .first()
    .click({ button: 'right' })
  const menu = orcaPage.locator('[role="menu"]').first()
  await expect(menu).toBeVisible()
  await expect(menu.locator('[role="menuitem"]').first()).toBeVisible()
  await orcaPage.screenshot({ path: '/tmp/forca-space-chat-menu.png' })
  await orcaPage.keyboard.press('Escape')
  await orcaPage.locator('[data-sidebar-content-shell]').screenshot({
    path: '/tmp/forca-step5-sidebar.png'
  })

  // Hovering a square peeks at that space without switching (a click on it closes the peek until
  // the pointer leaves, so start from elsewhere).
  await orcaPage.mouse.move(600, 300)
  await orcaPage.locator(`[data-forca-space-dock-square="${second}"]`).hover()
  await expect(orcaPage.locator(`[data-forca-space-peek="${second}"]`)).toBeVisible()
  expect(await shownSpace(orcaPage)).toBe(first)
  await orcaPage.screenshot({
    path: '/tmp/forca-step5-peek.png',
    clip: await bottomLeft(orcaPage)
  })
  await orcaPage.mouse.move(600, 300)

  // "All" shows every space.
  await expect(orcaPage.locator('[data-forca-space-peek]')).toHaveCount(0)
  await orcaPage.locator('[data-forca-space-all-button]').click()
  await expect(orcaPage.locator('[data-forca-space-card]')).toHaveCount(2)
  await orcaPage
    .locator('[data-forca-space-all]')
    .evaluate((element) =>
      Promise.all(element.getAnimations({ subtree: true }).map((animation) => animation.finished))
    )
  // It stays inside the window, though "All" sits at the sidebar's right edge.
  const allBox = await orcaPage.locator('[data-forca-space-all]').boundingBox()
  expect(allBox?.x ?? -1).toBeGreaterThanOrEqual(0)
  await orcaPage.screenshot({
    path: '/tmp/forca-step5-all.png',
    clip: await bottomLeft(orcaPage)
  })
  await orcaPage.keyboard.press('Escape')

  // A committed swipe over the sidebar (what main sends for a two-finger swipe there) moves on.
  await orcaPage.evaluate(() =>
    window.__forcaSpaces?.swipe({ kind: 'commit', direction: 'forward' })
  )
  await expect.poll(() => shownSpace(orcaPage)).toBe(second)
  await orcaPage.evaluate(() => window.__forcaSpaces?.swipe({ kind: 'commit', direction: 'back' }))
  await expect.poll(() => shownSpace(orcaPage)).toBe(first)
})

test('turning spaces on gives each grey project its own colour', async ({ orcaPage }) => {
  await waitForSessionReady(orcaPage)
  const first = await activeRepo(orcaPage)
  const second = await makeSecondProject(orcaPage, 'billing')
  const third = await makeSecondProject(orcaPage, 'website')
  const colors = (): Promise<string[]> =>
    orcaPage.evaluate(
      (ids) =>
        ids.map(
          (id) => window.__store?.getState().repos.find((repo) => repo.id === id)?.badgeColor ?? ''
        ),
      [first, second, third]
    )
  // New projects start grey.
  expect(new Set(await colors())).toEqual(new Set(['#737373']))

  await turnSpacesOn(orcaPage)
  await expect.poll(async () => new Set(await colors()).size).toBe(3)
  expect(await colors()).not.toContain('#737373')
  // The letter on each square is black or white, whichever reads better on its colour.
  for (const id of [first, second, third]) {
    await expect(orcaPage.locator(`[data-forca-space-dock-square="${id}"] span`).first()).toHaveCSS(
      'color',
      /^rgb\((0, 0, 0|255, 255, 255)\)$/
    )
  }
  // Every square is drawn at full colour; only the current one has a ring.
  for (const id of [first, second, third]) {
    await expect(orcaPage.locator(`[data-forca-space-dock-square="${id}"]`)).toHaveCSS(
      'opacity',
      '1'
    )
  }
  await expect(orcaPage.locator('[data-forca-space-dock-square][aria-current="true"]')).toHaveCount(
    1
  )
  await orcaPage.locator('[data-forca-space-dock]').screenshot({ path: '/tmp/forca-fix3-dock.png' })
})

test('a folder workspace has a space: its folder group, listed and followed like a project', async ({
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  const first = await activeRepo(orcaPage)
  const root = mkdtempSync(path.join(tmpdir(), 'forca-space-folder-'))
  const paths = ['journal', 'recipes'].map((name) => {
    mkdirSync(path.join(root, name))
    return path.join(root, name)
  })
  const created = await orcaPage.evaluate(async (paths) => {
    const state = window.__store?.getState()
    const group = await state?.createProjectGroup('Notes', 'local')
    const folders: string[] = []
    for (const [index, folderPath] of paths.entries()) {
      const result = group
        ? await state?.createFolderWorkspace(
            { projectGroupId: group.id, name: index === 0 ? 'Journal' : 'Recipes', folderPath },
            { runtimeEnvironmentId: null }
          )
        : null
      folders.push(result?.folderWorkspace.id ?? '')
    }
    return { group: group?.id ?? '', folders }
  }, paths)
  expect(created.group).not.toBe('')
  expect(created.folders).not.toContain('')
  const [journal = '', recipes = ''] = created.folders.map((id) => `folder:${id}`)

  await turnSpacesOn(orcaPage)
  // The folder group has no git project, so it is a space of its own, in the dock.
  const square = orcaPage.locator(`[data-forca-space-dock-square="${created.group}"]`)
  await expect(square).toBeVisible()
  await expect.poll(() => shownSpace(orcaPage)).toBe(first)
  await square.click()
  await expect.poll(() => shownSpace(orcaPage)).toBe(created.group)
  const active = () => orcaPage.evaluate(() => window.__store?.getState().activeWorktreeId ?? null)
  // The square opens one of the space's folder workspaces; both are listed.
  await expect.poll(active).toMatch(/^folder:/)
  await expect(orcaPage.locator(`[data-forca-space-workspace="${journal}"]`)).toContainText(
    'Journal'
  )
  await expect(orcaPage.locator(`[data-forca-space-workspace="${recipes}"]`)).toContainText(
    'Recipes'
  )
  const other = (await active()) === journal ? recipes : journal
  await orcaPage.locator(`[data-forca-space-workspace="${other}"]`).click()
  await expect.poll(active).toBe(other)

  // Opening a git workspace elsewhere and then the folder workspace again brings its space back.
  await orcaPage.locator(`[data-forca-space-dock-square="${first}"]`).click()
  await expect.poll(() => shownSpace(orcaPage)).toBe(first)
  await orcaPage.evaluate(
    (id) => window.__store?.getState().setActiveFolderWorkspace(id),
    other.slice('folder:'.length)
  )
  await expect.poll(() => shownSpace(orcaPage)).toBe(created.group)
})

function servePages(): Promise<{ server: Server; base: string }> {
  const server = createServer((request, response) => {
    const name = `Page ${(request.url ?? '/').slice(1).toUpperCase()}`
    response.setHeader('content-type', 'text/html')
    response.end(`<title>${name}</title><h1>${name}</h1><div style="height:4000px"></div>`)
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, base: `http://127.0.0.1:${port}` })
    })
  })
}

/** The test pages' webview guests: path to scroll position. */
function guests(electronApp: ElectronApplication): Promise<Record<string, number>> {
  return electronApp.evaluate(async ({ webContents }) => {
    const result: Record<string, number> = {}
    for (const contents of webContents.getAllWebContents()) {
      const url = contents.getURL()
      if (contents.getType() === 'webview' && url.startsWith('http://127.0.0.1')) {
        result[new URL(url).pathname] = await contents.executeJavaScript('window.scrollY')
      }
    }
    return result
  })
}

test('a room page in a space you left goes to sleep and comes back; a running terminal keeps running', async ({
  electronApp,
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  const first = await activeRepo(orcaPage)
  const { server, base } = await servePages()
  try {
    // A terminal that keeps writing: it must never stop.
    const ticks = path.join(mkdtempSync(path.join(tmpdir(), 'forca-ticks-')), 'ticks.txt')
    await waitForActivePaneHookDescriptor(orcaPage)
    await createTerminalTabFromMenu(orcaPage)
    const ptyId = await waitForActivePanePtyId(orcaPage)
    await execInTerminal(orcaPage, ptyId, `while true; do echo tick >> '${ticks}'; sleep 0.2; done`)

    // A chat that opened one long page, made into a room, with the page scrolled down.
    await createTerminalTabFromMenu(orcaPage)
    const { paneKey, worktreeId } = await waitForActivePaneHookDescriptor(orcaPage)
    const terminalId = paneKey.split(':')[0] ?? ''
    const tabId = await orcaPage.evaluate(
      ({ worktreeId, terminalId }) =>
        window.__store
          ?.getState()
          .unifiedTabsByWorktree[worktreeId]?.find(
            (tab) => tab.contentType === 'terminal' && tab.entityId === terminalId
          )?.id ?? '',
      { worktreeId, terminalId }
    )
    const transcriptPath = path.join(mkdtempSync(path.join(tmpdir(), 'forca-sleep-')), 'chat.jsonl')
    writeFileSync(
      transcriptPath,
      claudeTranscriptLines({
        sessionId: 'e2e-sleep-session',
        userText: 'Read the long page.',
        assistantText: 'I opened it.'
      })
    )
    await enableNativeChatSetting(orcaPage)
    await seedClaudeProviderSession(orcaPage, {
      paneKey,
      worktreeId,
      sessionId: 'e2e-sleep-session',
      transcriptPath
    })
    await toggleTerminalTabToChatView(orcaPage, { tabId: terminalId, worktreeId })
    // The agent opens one page; upstream keeps a page an agent drives awake for a while.
    const userDataPath = await electronApp.evaluate(({ app }) => app.getPath('userData'))
    const env = Object.fromEntries(
      Object.entries(process.env).filter(([key]) => !key.startsWith('ORCA_'))
    )
    await run(
      process.execPath,
      [
        path.join(process.cwd(), 'out', 'cli', 'index.js'),
        'tab',
        'create',
        '--url',
        `${base}/held`,
        '--worktree',
        `id:${worktreeId}`,
        '--json'
      ],
      { env: { ...env, ORCA_USER_DATA_PATH: userDataPath, ORCA_TAB_ID: tabId } }
    )
    await orcaPage.evaluate((id) => window.__store?.getState().activateTab(id), tabId)
    await makeChatRoom(orcaPage, `tab:${tabId}`)
    await expect(orcaPage.locator(`[data-chat-room-tree-button="tab:${tabId}"]`)).toBeVisible()
    // You open a long page while the room is on screen, so it is the room's too.
    await orcaPage.evaluate(
      ({ worktreeId, url }) => {
        const state = window.__store?.getState()
        // The room's right pane, as the rooms store saved it.
        const targetGroupId: string | undefined = JSON.parse(
          localStorage.getItem('forca.chatRooms.rooms.v1') ?? '{}'
        )?.panes?.[worktreeId]?.right
        state?.createBrowserTab(worktreeId, url, { activate: true, targetGroupId })
      },
      { worktreeId, url: `${base}/long` }
    )
    await expect.poll(async () => '/long' in (await guests(electronApp))).toBe(true)
    await electronApp.evaluate(async ({ webContents }) => {
      for (const contents of webContents.getAllWebContents()) {
        if (contents.getType() === 'webview' && contents.getURL().endsWith('/long')) {
          await contents.executeJavaScript('window.scrollTo(0, 900)')
        }
      }
    })
    await expect.poll(async () => (await guests(electronApp))['/long']).toBe(900)

    // Leave the space. Before the sleep time nothing sleeps.
    const second = await makeSecondProject(orcaPage, 'docs')
    await turnSpacesOn(orcaPage)
    await orcaPage.locator(`[data-forca-space-dock-square="${second}"]`).click()
    await expect.poll(() => shownSpace(orcaPage)).toBe(second)
    const later = 31 * 60_000
    expect(await orcaPage.evaluate(() => window.__forcaSpaces?.sleepNow(Date.now()))).toEqual([])
    // While the room's agent is working, nothing sleeps either.
    const setChat = (state: 'working' | 'done') =>
      orcaPage.evaluate(
        ({ paneKey, worktreeId, state }) =>
          window.__store
            ?.getState()
            .setAgentStatus(
              paneKey,
              { state, agentType: 'claude', prompt: 'Read' },
              'Read',
              undefined,
              {
                worktreeId
              }
            ),
        { paneKey, worktreeId, state }
      )
    await setChat('working')
    expect(
      await orcaPage.evaluate((later) => window.__forcaSpaces?.sleepNow(Date.now() + later), later)
    ).toEqual([])
    // Once it is done, the page you opened drops its webview; the agent's page stays awake.
    await setChat('done')
    const slept = await orcaPage.evaluate(
      (later) => window.__forcaSpaces?.sleepNow(Date.now() + later),
      later
    )
    expect(slept).toHaveLength(1)
    await expect.poll(async () => '/long' in (await guests(electronApp))).toBe(false)
    expect('/held' in (await guests(electronApp))).toBe(true)

    // The terminal is still writing.
    const count = (): number => readFileSync(ticks, 'utf8').split('\n').length
    const before = count()
    await expect.poll(count, { timeout: 5_000 }).toBeGreaterThan(before + 2)

    // The sleeping page shows a moon in the room's tree (seen in the peek of its space).
    await orcaPage.mouse.move(600, 300)
    await orcaPage.locator(`[data-forca-space-dock-square="${first}"]`).hover()
    await expect(orcaPage.locator('[data-chat-room-tree-asleep]')).toBeVisible()
    await orcaPage.screenshot({
      path: '/tmp/forca-step5-asleep.png',
      clip: await bottomLeft(orcaPage)
    })
    await orcaPage.mouse.move(600, 300)

    // Coming back shows the room at once; the page loads again at the same URL and scroll.
    await orcaPage.locator(`[data-forca-space-dock-square="${first}"]`).click()
    await expect.poll(() => shownSpace(orcaPage)).toBe(first)
    await expect(orcaPage.locator(`[data-chat-room-tree-button="tab:${tabId}"]`)).toBeVisible()
    await expect
      .poll(async () => (await guests(electronApp))['/long'], { timeout: 15_000 })
      .toBe(900)
  } finally {
    server.close()
  }
})
