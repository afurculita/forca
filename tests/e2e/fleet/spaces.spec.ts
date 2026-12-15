import { execFile } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { expect, type ElectronApplication } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { makeChatRoom } from './chat-room-hook'
import {
  activeRepo,
  bottomLeft,
  listedWorkspaces,
  makeSecondProject,
  openFromSheet,
  reportAgent,
  shownSpace,
  turnSpacesOn
} from './spaces-e2e-helpers'
import { waitForActivePaneHookDescriptor } from '../terminal/input/terminal-active-pane'
import { waitForActivePanePtyId } from '../terminal/input/terminal'
import { createTerminalTabFromMenu } from '../terminal/layout/terminal-tab-menu'
import { execInTerminal } from '../terminal/layout/terminal-pane-operations'
import {
  claudeTranscriptLines,
  enableNativeChatSetting,
  seedClaudeProviderSession,
  toggleTerminalTabToChatView
} from '../agents/session-fixtures/native-chat-transcript-fixture'

// Forca fork only (fleet/plans/spaces-rooms.md, step 5; fleet/plans/space-folders.md): spaces mode
// shows one space at a time (Tabs, Chats, Folders), the dock, ⌘ number, the swipe and the All sheet
// switch spaces, and a room's page in a space you left goes to sleep.

const run = promisify(execFile)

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

  // "All" opens the sheet of every space, by project group.
  await expect(orcaPage.locator('[data-forca-space-peek]')).toHaveCount(0)
  await orcaPage.locator('[data-forca-space-all-button]').click()
  await expect(
    orcaPage.locator('[data-forca-space-sheet-section^="g:"] [data-forca-space-sheet-card]')
  ).toHaveCount(2)
  const sheetBox = await orcaPage.locator('[data-forca-space-sheet]').boundingBox()
  expect(sheetBox?.x ?? -1).toBeGreaterThanOrEqual(0)
  await orcaPage.keyboard.press('Escape')
  await expect(orcaPage.locator('[data-forca-space-sheet]')).toHaveCount(0)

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

type SeedIcon =
  | { type: 'emoji'; emoji: string }
  | { type: 'lucide'; name: string }
  | { type: 'letters'; text: string }

/** Projects in three of the user's project groups, a few with icons, the rest on their letter. */
const SEED: { group: string; projects: [string, SeedIcon | null][] }[] = [
  {
    group: 'Products',
    projects: [
      ['listio', { type: 'emoji', emoji: '🧾' }],
      ['deqo', { type: 'emoji', emoji: '🧩' }],
      ['vauly', { type: 'lucide', name: 'Database' }],
      ['typeroom', { type: 'letters', text: 'TR' }]
    ]
  },
  {
    group: 'Tools & Forca',
    projects: [
      ['forca', { type: 'emoji', emoji: '🐋' }],
      ['orca-fork', null],
      ['lab', { type: 'lucide', name: 'Sparkles' }]
    ]
  },
  {
    group: 'Personal',
    projects: [
      ['ideas', { type: 'emoji', emoji: '💡' }],
      ['learning', null],
      ['storyjamas', { type: 'emoji', emoji: '🌙' }]
    ]
  },
  { group: '', projects: [['calculator', null]] }
]

test('the sidebar lists only the folders and workspaces of the space on screen', async ({
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  const first = await activeRepo(orcaPage)
  const second = await makeSecondProject(orcaPage, 'billing')
  const notesPath = mkdtempSync(path.join(tmpdir(), 'forca-space-notes-'))
  const notes = await orcaPage.evaluate(async (folderPath) => {
    const state = window.__store?.getState()
    const group = await state?.createProjectGroup('Notes', 'local')
    const result = group
      ? await state?.createFolderWorkspace(
          { projectGroupId: group.id, name: 'Journal', folderPath },
          { runtimeEnvironmentId: null }
        )
      : null
    return { group: group?.id ?? '', folder: `folder:${result?.folderWorkspace.id ?? ''}` }
  }, notesPath)
  await turnSpacesOn(orcaPage)
  await expect.poll(() => shownSpace(orcaPage)).toBe(first)

  // One space on screen: its header, and under Folders only its own project and workspaces
  // (the test repo's main checkout and its second worktree).
  const overview = orcaPage.locator('[data-forca-space-overview]')
  await expect(overview).toHaveCount(1)
  await expect(overview).toHaveAttribute('data-forca-space-overview', first)
  const members = orcaPage.locator('[data-forca-space-sidebar] [data-forca-space-member]')
  await expect(members).toHaveCount(1)
  await expect(members).toHaveAttribute('data-forca-space-member', first)
  await expect.poll(() => listedWorkspaces(orcaPage)).toHaveLength(2)
  for (const id of await listedWorkspaces(orcaPage)) {
    expect(id.startsWith(`${first}::`)).toBe(true)
  }
  await expect(orcaPage.locator('[data-forca-space-sidebar]')).not.toContainText('billing')
  await expect(orcaPage.locator('[data-forca-space-sidebar]')).not.toContainText('Journal')

  // Another space: only its project and its one workspace.
  await orcaPage.locator(`[data-forca-space-dock-square="${second}"]`).click()
  await expect.poll(() => shownSpace(orcaPage)).toBe(second)
  await expect(overview).toHaveAttribute('data-forca-space-overview', second)
  await expect(members).toHaveCount(1)
  await expect(members).toHaveAttribute('data-forca-space-member', second)
  await expect.poll(() => listedWorkspaces(orcaPage)).toHaveLength(1)
  expect((await listedWorkspaces(orcaPage))[0]?.startsWith(`${second}::`)).toBe(true)

  // A folder group's space lists its folder workspace and no project.
  await orcaPage.locator(`[data-forca-space-dock-square="${notes.group}"]`).click()
  await expect.poll(() => shownSpace(orcaPage)).toBe(notes.group)
  await expect(members).toHaveCount(0)
  await expect.poll(() => listedWorkspaces(orcaPage)).toEqual([notes.folder])
})

test('spaces navigation: the All sheet and ⇧⌘P switch spaces, the dock is short', async ({
  orcaPage
}) => {
  // Seeding eleven git projects and switching through the sheet outlasts the default budget.
  test.setTimeout(240_000)
  await waitForSessionReady(orcaPage)
  const first = await activeRepo(orcaPage)
  await reportAgent(orcaPage, 'working', 'Fix checkout tax rounding')
  const ids: Record<string, string> = {}
  for (const { group, projects } of SEED) {
    for (const [name] of projects) {
      ids[name] = await makeSecondProject(orcaPage, name)
    }
    if (!group) {
      continue
    }
    await orcaPage.evaluate(
      async ({ group, members }) => {
        const state = window.__store?.getState()
        const created = await state?.createProjectGroup(group, 'local')
        for (const id of members) {
          const repo = window.__store?.getState().repos.find((entry) => entry.id === id)
          if (created && repo) {
            await window.__store?.getState().moveProjectToGroup(repo, created.id)
          }
        }
      },
      { group, members: projects.map(([name]) => ids[name] ?? '') }
    )
  }
  await orcaPage.evaluate(
    async (icons) => {
      for (const [id, repoIcon] of icons) {
        await window.__store?.getState().updateRepo(id, { repoIcon })
      }
    },
    SEED.flatMap(({ projects }) =>
      projects.flatMap(([name, icon]) => (icon ? [[ids[name] ?? '', icon] as const] : []))
    )
  )
  await turnSpacesOn(orcaPage)
  await expect.poll(() => shownSpace(orcaPage)).toBe(first)
  await expect(orcaPage.locator('[data-forca-space-chat-list]')).toContainText(
    'Fix checkout tax rounding'
  )

  // A card in the All sheet switches space; the header shows its icon. One is working, one waits.
  for (const [name, state, prompt] of [
    ['forca', 'working', 'Rebase on upstream'],
    ['deqo', 'waiting', 'Approve the schema change']
  ] as const) {
    await openFromSheet(orcaPage, ids[name] ?? '')
    await reportAgent(orcaPage, state, prompt)
  }
  await expect(
    orcaPage.locator(`[data-forca-space-overview="${ids.deqo}"] [data-forca-space-icon="emoji"]`)
  ).toContainText('🧩')
  await openFromSheet(orcaPage, first)
  await expect(orcaPage.locator('[data-forca-space-needs-you]')).toContainText(
    'Approve the schema change'
  )

  // The dock: pinned projects, then busy ones, and nothing else.
  await orcaPage.evaluate(
    (docked) => window.__forcaSpaces?.store.setState({ docked }),
    [first, ids.listio ?? '']
  )
  const dock = () =>
    orcaPage
      .locator('[data-forca-space-dock-square]')
      .evaluateAll((squares) =>
        squares.map((square) => square.getAttribute('data-forca-space-dock-square'))
      )
  await expect.poll(dock).toEqual([first, ids.listio, ids.deqo, ids.forca])
  await expect(
    orcaPage.locator(`[data-forca-space-dock-square="${ids.deqo}"] [data-forca-space-waiting="1"]`)
  ).toBeVisible()
  // Pinning from a sheet card's right-click menu adds it after the other pinned ones.
  await orcaPage.locator('[data-forca-space-all-button]').click()
  await orcaPage
    .locator(
      `[data-forca-space-sheet-section^="g:"] [data-forca-space-sheet-card="${ids.storyjamas}"]`
    )
    .click({ button: 'right' })
  await orcaPage.locator(`[data-forca-space-pin="${ids.storyjamas}"]`).click()
  await expect.poll(dock).toEqual([first, ids.listio, ids.storyjamas, ids.deqo, ids.forca])
  await orcaPage.keyboard.press('Escape')
  await expect(orcaPage.locator('[data-forca-space-sheet]')).toHaveCount(0)
  await expect(orcaPage.locator('[data-forca-space-all-button]')).toContainText('All 12')
  await orcaPage.mouse.move(600, 300)
  await orcaPage.locator('[data-forca-space-dock]').screenshot({ path: '/tmp/forca-nav-dock.png' })

  // ⇧⌘P opens the All sheet, with its search box focused: recent and busy first, then each
  // group's cards; chips and search filter it.
  await orcaPage.keyboard.press('ControlOrMeta+Shift+P')
  const sheet = orcaPage.locator('[data-forca-space-sheet]')
  await expect(sheet).toBeVisible()
  await expect(sheet.locator('[data-forca-space-sheet-search]')).toBeFocused()
  // Find icons sits in the sheet's header.
  await expect(sheet.locator('[data-forca-space-sheet-actions] button')).toHaveCount(1)
  // The working dots spin forever; wait only for the sheet's opening animation.
  await sheet.evaluate((element) =>
    Promise.all(
      element
        .getAnimations({ subtree: true })
        .filter((animation) => animation.effect?.getTiming().iterations !== Infinity)
        .map((animation) => animation.finished)
    )
  )
  const groupCards = sheet.locator(
    '[data-forca-space-sheet-section^="g:"] [data-forca-space-sheet-card]'
  )
  await expect(groupCards).toHaveCount(12)
  await expect(
    sheet.locator(`[data-forca-space-sheet-card="${ids.listio}"] [data-forca-space-icon="emoji"]`)
  ).toContainText('🧾')
  await expect(sheet.locator('[data-forca-space-sheet-section="recent"]')).toBeVisible()
  await orcaPage.screenshot({ path: '/tmp/forca-nav-sheet.png' })
  // Arrows move between cards.
  await orcaPage.keyboard.press('ArrowDown')
  const selected = sheet.locator('[data-forca-space-sheet-card][data-selected="true"]')
  await expect(selected).toHaveCount(1)
  const before = await selected.getAttribute('data-card-key')
  await orcaPage.keyboard.press('ArrowRight')
  await expect(selected).not.toHaveAttribute('data-card-key', before ?? '')
  await sheet.locator('[data-forca-space-sheet-filter="waiting"]').click()
  await expect(sheet.locator('[data-forca-space-sheet-card]')).toHaveCount(1)
  await expect(sheet.locator(`[data-forca-space-sheet-card="${ids.deqo}"]`)).toBeVisible()
  await sheet.locator('[data-forca-space-sheet-filter="all"]').click()
  await sheet.locator('[data-forca-space-sheet-search]').fill('learn')
  await expect(sheet.locator('[data-forca-space-sheet-card]')).toHaveCount(1)
  await orcaPage.keyboard.press('Enter')
  await expect(sheet).toHaveCount(0)
  await expect.poll(() => shownSpace(orcaPage)).toBe(ids.learning)
  // Esc closes it.
  await orcaPage.locator('[data-forca-space-all-button]').click()
  await expect(sheet).toBeVisible()
  await orcaPage.keyboard.press('Escape')
  await expect(sheet).toHaveCount(0)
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

    // The sleeping page shows as a moon on its workspace in the peek of its space.
    await orcaPage.mouse.move(600, 300)
    await orcaPage.locator(`[data-forca-space-dock-square="${first}"]`).hover()
    await expect(
      orcaPage.locator(`[data-forca-space-peek="${first}"] [data-forca-space-peek-asleep="1"]`)
    ).toBeVisible()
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
