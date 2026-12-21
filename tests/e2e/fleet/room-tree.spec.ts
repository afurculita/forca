import { createServer } from 'node:http'
import path from 'node:path'
import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { turnSpacesOn } from './spaces-e2e-setup'
import { makeChatRoom } from './chat-room-hook'
import { pageTabId, run, startChat, stubPathEnv, wrapperPath } from './room-tree-e2e-setup'
import {
  closeSelectedRoomTab,
  roomTab,
  roomTabIds,
  roomTabRow,
  selectedRoomTab
} from './room-tabs-e2e'

// Forca fork only (fleet/plans/room-tree.md; flat since fleet/plans/simple-screens.md step 1): a
// chat's views show in the sidebar as flat rows in the order of its tabs. Nothing folds.
// A fake `claude` (claude-prompts-stub.cjs) answers "Stub reply."; no model is called.

test.use({ orcaAppExtraEnv: stubPathEnv })

test('a chat lists its views as flat rows in tab order, with no folding', async ({
  electronApp,
  orcaPage
}) => {
  const T = { timeout: 30_000 }
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end(`<title>Page ${request.url}</title><h1>${request.url}</h1>`)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  const base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`
  try {
    await waitForSessionReady(orcaPage)
    await waitForActiveWorktree(orcaPage)
    const chat = await startChat(orcaPage)
    expect(chat.sessionId).not.toBe('')
    const userDataPath = await electronApp.evaluate(({ app }) => app.getPath('userData'))
    const env = {
      ...Object.fromEntries(
        Object.entries(process.env).filter(([key]) => !key.startsWith('ORCA_'))
      ),
      ORCA_USER_DATA_PATH: userDataPath
    }
    const cli = (args: string[], extra: Record<string, string>) =>
      run(process.execPath, [path.join(process.cwd(), 'out', 'cli', 'index.js'), ...args], {
        env: { ...env, ...extra }
      })
    const asChat = { ORCA_AGENT_SESSION_ID: chat.sessionId }
    const where = ['--worktree', `id:${chat.worktreeId}`, '--json']
    const openPage = async (name: string, extra: Record<string, string>): Promise<string> => {
      await cli(['tab', 'create', '--url', `${base}/${name}`, ...where], extra)
      let id: string | null = null
      await expect
        .poll(async () => (id = await pageTabId(orcaPage, chat.worktreeId, `${base}/${name}`)), T)
        .not.toBeNull()
      return id ?? ''
    }
    const activate = (tabId: string) =>
      orcaPage.evaluate(
        ({ worktreeId, tabId }) => window.__store!.getState().activateTab(tabId, { worktreeId }),
        { worktreeId: chat.worktreeId, tabId }
      )

    // The chat starts a terminal and opens a page; a script in the terminal opens another page.
    const made = await cli(['terminal', 'create', ...where], asChat)
    const terminal = /"tabId"\s*:\s*"([^"]+)"/.exec(made.stdout)?.[1] ?? ''
    expect(terminal).toBeTruthy()
    const tree = orcaPage.locator(
      `[data-forca-space-chats] [data-chat-room-tree="session:${chat.sessionId}"]`
    )
    const row = (id: string) => tree.locator(`[data-chat-room-tree-row="${id}"]`)
    await expect(row(terminal)).toBeVisible(T)
    const first = await openPage('first', asChat)
    const served = await openPage('served', { ORCA_TAB_ID: terminal })

    // Flat rows (fleet/plans/simple-screens.md): the served page is an equal row, not nested
    // under its terminal.
    await activate(served)
    for (const id of [served, terminal, first]) {
      await expect(row(id)).toBeVisible(T)
    }

    // Two more pages from the chat. Nothing folds into "N more": every view keeps its row, in
    // the order of the panes' tabs.
    const third = await openPage('third', asChat)
    const fourth = await openPage('fourth', asChat)
    for (const id of [first, third, terminal, fourth]) {
      await activate(id)
    }
    for (const id of [terminal, first, served, third, fourth]) {
      await expect(row(id)).toBeVisible(T)
    }
    const tabOrder = await orcaPage.evaluate(
      (worktreeId) =>
        (window.__store!.getState().groupsByWorktree[worktreeId] ?? []).flatMap(
          (group) => group.tabOrder
        ),
      chat.worktreeId
    )
    const rowOrder = await tree
      .locator('[data-chat-room-tree-row]')
      .evaluateAll((rows) => rows.map((entry) => entry.getAttribute('data-chat-room-tree-row')))
    expect(rowOrder).toEqual(tabOrder.filter((id) => rowOrder.includes(id)))
    await orcaPage.screenshot({ path: '/tmp/forca-room-tree.png' })

    // ✕ on a row closes its view.
    await row(first).hover()
    await tree.locator(`[data-chat-room-tree-close="${first}"]`).click()
    await expect(row(first)).toHaveCount(0, T)
  } finally {
    server.close()
  }
})

// fleet/plans/simple-screens.md, step 1: a room's right side shows a tab row of its things, with
// + to open a page from it and buttons to hide or fill the view.
test("a room's right side shows a tab row of its things", async ({ electronApp, orcaPage }) => {
  const T = { timeout: 30_000 }
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end(`<title>Page ${request.url}</title><h1>${request.url}</h1>`)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  const base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`
  try {
    await waitForSessionReady(orcaPage)
    await waitForActiveWorktree(orcaPage)
    const chat = await startChat(orcaPage)
    const key = `session:${chat.sessionId}`
    const userDataPath = await electronApp.evaluate(({ app }) => app.getPath('userData'))
    const env = {
      ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('ORCA_'))),
      ORCA_USER_DATA_PATH: userDataPath
    }
    const cli = (args: string[], extra: Record<string, string>) =>
      run(process.execPath, [path.join(process.cwd(), 'out', 'cli', 'index.js'), ...args], {
        env: { ...env, ...extra }
      })
    const where = ['--worktree', `id:${chat.worktreeId}`, '--json']

    // The room's chat starts a terminal; a script in it opens a page, which sits under it.
    const made = await cli(['terminal', 'create', ...where], {
      ORCA_AGENT_SESSION_ID: chat.sessionId
    })
    const terminal = /"tabId"\s*:\s*"([^"]+)"/.exec(made.stdout)?.[1] ?? ''
    expect(terminal).toBeTruthy()
    const tree = orcaPage.locator(`[data-forca-space-chats] [data-chat-room-tree="${key}"]`)
    await expect(tree.locator(`[data-chat-room-tree-row="${terminal}"]`)).toBeVisible(T)
    await cli(['tab', 'create', '--url', `${base}/served`, ...where], { ORCA_TAB_ID: terminal })
    let served: string | null = null
    await expect
      .poll(async () => (served = await pageTabId(orcaPage, chat.worktreeId, `${base}/served`)), T)
      .not.toBeNull()
    // The chat is laid out as a room (chat left, its views right).
    await makeChatRoom(orcaPage, key)
    await expect(orcaPage.locator(`[data-chat-room-tree-button="${key}"]`)).toBeVisible(T)
    await tree.locator(`[data-chat-room-tree-row="${served}"]`).click()

    // The right side: a tab row with the room's terminal and page, the page selected.
    const head = roomTabRow(orcaPage)
    await expect(selectedRoomTab(head, served)).toBeVisible(T)
    await expect(roomTab(head, terminal)).toBeVisible()
    await orcaPage.screenshot({ path: '/tmp/forca-room-view-head.png' })

    // A tab shows that view, and its sidebar row lights up.
    await roomTab(head, terminal).click()
    await expect(selectedRoomTab(head, terminal)).toBeVisible(T)
    await expect(tree.locator(`[data-chat-room-tree-row="${terminal}"]`)).toHaveAttribute(
      'aria-current',
      'true',
      T
    )

    // + opens a new page from the view on screen: it sits under the terminal.
    const before = await orcaPage.evaluate(
      (id) => (window.__store!.getState().unifiedTabsByWorktree[id] ?? []).map((tab) => tab.id),
      chat.worktreeId
    )
    await head.locator('[data-room-view-add]').click()
    // The header's + opens the new-tab menu right under itself, aimed at the view on screen.
    await expectMenuUnder(orcaPage, head.locator('[data-room-view-add]'))
    await plusMenuItem(orcaPage, 'New Browser Tab').click()
    await expect
      .poll(
        () =>
          orcaPage.evaluate(
            ({ worktreeId, before, terminal }) => {
              const saved = JSON.parse(localStorage.getItem('forca.chatRooms.tabOwners.v1') ?? '{}')
              const links: Record<string, { from?: string }> = saved[worktreeId]?.links ?? {}
              return (window.__store!.getState().unifiedTabsByWorktree[worktreeId] ?? []).some(
                (tab) =>
                  !before.includes(tab.id) &&
                  tab.contentType === 'browser' &&
                  links[tab.id]?.from === terminal
              )
            },
            { worktreeId: chat.worktreeId, before, terminal }
          ),
        T
      )
      .toBe(true)

    // Hide (rooms-simplify.md step 1): one button in the room's header hides its tabs and shows
    // them again. Fill is gone: the floating chat gives a tab the whole room.
    const hideTabs = orcaPage.locator('[data-room-tabs-toggle]')
    await expect(head.locator('[data-room-view-hide]')).toHaveCount(0)
    await expect(head.locator('[data-room-view-fill]')).toHaveCount(0)
    await hideTabs.click()
    await expect(roomTabRow(orcaPage)).toHaveCount(0, T)
    await expect(hideTabs).toHaveAttribute('data-room-tabs-toggle', 'hidden')
    await hideTabs.click()
    await expect(roomTabRow(orcaPage)).toBeVisible(T)
  } finally {
    server.close()
  }
})

// fleet/plans/room-tree.md, step 5: a view the agent opens waits as a tab; ⌃Tab follows the
// tab order; ⌃⌘[ and ⌃⌘] go back and forward; ⌘\ hides the tabs; closing a view shows its neighbour.
test("a room's keys follow its tab order and history, and closing a view shows its neighbour", async ({
  electronApp,
  orcaPage
}) => {
  const T = { timeout: 30_000 }
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end(`<title>Page ${request.url}</title><h1>${request.url}</h1>`)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  const base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`
  try {
    await waitForSessionReady(orcaPage)
    await waitForActiveWorktree(orcaPage)
    const chat = await startChat(orcaPage)
    const key = `session:${chat.sessionId}`
    const userDataPath = await electronApp.evaluate(({ app }) => app.getPath('userData'))
    const env = {
      ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('ORCA_'))),
      ORCA_USER_DATA_PATH: userDataPath
    }
    const cli = (args: string[], extra: Record<string, string>) =>
      run(process.execPath, [path.join(process.cwd(), 'out', 'cli', 'index.js'), ...args], {
        env: { ...env, ...extra }
      })
    const where = ['--worktree', `id:${chat.worktreeId}`, '--json']
    const asChat = { ORCA_AGENT_SESSION_ID: chat.sessionId }
    const openPage = async (name: string, extra: Record<string, string>): Promise<string> => {
      await cli(['tab', 'create', '--url', `${base}/${name}`, ...where], extra)
      let id: string | null = null
      await expect
        .poll(async () => (id = await pageTabId(orcaPage, chat.worktreeId, `${base}/${name}`)), T)
        .not.toBeNull()
      return id ?? ''
    }
    const made = await cli(['terminal', 'create', ...where], asChat)
    const terminal = /"tabId"\s*:\s*"([^"]+)"/.exec(made.stdout)?.[1] ?? ''
    const tree = orcaPage.locator(`[data-forca-space-chats] [data-chat-room-tree="${key}"]`)
    const row = (id: string) => tree.locator(`[data-chat-room-tree-row="${id}"]`)
    await expect(row(terminal)).toBeVisible(T)
    const served = await openPage('served', { ORCA_TAB_ID: terminal })
    await makeChatRoom(orcaPage, key)
    await row(served).click()
    const head = roomTabRow(orcaPage)
    const showing = (id: string) => expect(selectedRoomTab(head, id)).toBeVisible(T)
    await showing(served)

    // The agent opens a page: the room keeps showing the served page; the new one waits as a tab,
    // marked new on its tab and its row.
    const later = await openPage('later', asChat)
    await expect(row(later).locator('[data-chat-room-tree-new]')).toBeVisible(T)
    await expect(roomTab(head, later)).toHaveAttribute('data-room-new', '', T)
    // Once the new page has loaded, any switch to it would have happened; the view stays put.
    await expect
      .poll(
        () =>
          orcaPage.evaluate(
            ({ worktreeId, url }) =>
              window
                .__store!.getState()
                .browserTabsByWorktree[worktreeId]?.find((tab) => tab.url === url)?.title ?? '',
            { worktreeId: chat.worktreeId, url: `${base}/later` }
          ),
        T
      )
      .toBe('Page /later')
    await showing(served)

    // ⌃Tab follows the flat tab order: terminal, its page, then the later page.
    const chatBox = orcaPage.locator('[data-native-chat-root="true"]').last().getByRole('textbox')
    const press = async (keys: string) => {
      await chatBox.click({ force: true })
      await orcaPage.keyboard.press(keys)
    }
    await press('Control+Tab')
    await showing(later)
    await press('Control+Shift+Tab')
    await showing(served)
    await press('Control+Shift+Tab')
    await showing(terminal)

    // History so far: served, later, served, terminal. Back twice, then forward.
    await press('Control+Meta+BracketLeft')
    await showing(served)
    await press('Control+Meta+BracketLeft')
    await showing(later)
    await press('Control+Meta+BracketRight')
    await showing(served)

    // ⌘\ hides the room's tabs, and shows them again.
    await press('Meta+Backslash')
    await expect(head).toHaveCount(0, T)
    await press('Meta+Backslash')
    await expect(head).toBeVisible(T)
    await showing(served)

    // Closing the view on screen shows its neighbour in the tab row, not the view it was opened
    // from (rooms-simplify.md step 1, journey 6).
    const neighbourIds = await roomTabIds(head)
    const neighbour =
      neighbourIds[neighbourIds.indexOf(served) + 1] ??
      neighbourIds[neighbourIds.indexOf(served) - 1] ??
      ''
    await closeSelectedRoomTab(head)
    await expect(row(served)).toHaveCount(0, T)
    await showing(neighbour)
    await row(terminal).click()
    await showing(terminal)

    // ⌘W in a terminal opened from the view on screen closes it and shows its neighbour.
    await head.locator('[data-room-view-add]').click()
    // The header's + opens the new-tab menu right under itself, aimed at the view on screen.
    await expectMenuUnder(orcaPage, head.locator('[data-room-view-add]'))
    await plusMenuItem(orcaPage, 'New Terminal').click()
    await expect(selectedRoomTab(head)).not.toHaveAttribute('data-room-tab', terminal, T)
    const added = (await selectedRoomTab(head).getAttribute('data-room-tab')) ?? ''
    await expect(roomTab(head, terminal)).toBeVisible(T)
    await orcaPage.locator('.xterm-helper-textarea').last().focus()
    const besideIds = await roomTabIds(head)
    const beside =
      besideIds[besideIds.indexOf(added) + 1] ?? besideIds[besideIds.indexOf(added) - 1] ?? ''
    await orcaPage.keyboard.press('Meta+w')
    await expect(row(added)).toHaveCount(0, T)
    await showing(beside)
  } finally {
    server.close()
  }
})

// fleet/plans/room-tree.md, step 6a: what is opened from a view no chat owns sits under it in the
// Tabs list: from + on its row, or a page opened right after a click in a terminal.
test('views opened from a tab outside any chat sit under it in the Tabs list', async ({
  electronApp,
  orcaPage
}) => {
  const T = { timeout: 30_000 }
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end(`<title>Page ${request.url}</title><h1>${request.url}</h1>`)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  const base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`
  try {
    await waitForSessionReady(orcaPage)
    const worktreeId = await waitForActiveWorktree(orcaPage)
    await turnSpacesOn(orcaPage)
    const tabs = () =>
      orcaPage.evaluate(
        (id) => (window.__store!.getState().unifiedTabsByWorktree[id] ?? []).map((tab) => tab.id),
        worktreeId
      )
    const row = (id: string) => orcaPage.locator(`[data-forca-workspace-open-tab="${id}"]`)
    const [terminal] = await tabs()
    expect(terminal).toBeTruthy()
    await expect(row(terminal)).toHaveAttribute('data-forca-open-tab-depth', '0', T)

    // + on the terminal's row: a new page sits under it.
    let before = await tabs()
    await row(terminal).hover()
    await orcaPage.locator(`[data-forca-open-tab-add="${terminal}"]`).click()
    // The sidebar Start box opens aimed at the row (fleet/plans/launcher-sidebar.md).
    await orcaPage
      .getByTestId('start-box-kinds')
      .getByRole('button', { name: 'New Browser Tab', exact: true })
      .first()
      .click()
    let fromPlus = ''
    await expect
      .poll(async () => (fromPlus = (await tabs()).find((id) => !before.includes(id)) ?? ''), T)
      .not.toBe('')
    await expect(row(fromPlus)).toHaveAttribute('data-forca-open-tab-depth', '1', T)
    // One even 12px step, as in a chat's tree, and a faint line under the middle of the parent's
    // icon, whichever of the two is on screen.
    const layout = (): Promise<{ step: number; line: number; lines: number }> =>
      orcaPage.evaluate(
        ({ parent, child }) => {
          const box = (id: string, part: string) =>
            document
              .querySelector(`[data-forca-workspace-open-tab="${id}"] ${part}`)!
              .getBoundingClientRect()
          const parentIcon = box(parent, '> :first-child')
          const guides = document.querySelectorAll(
            `[data-forca-workspace-open-tab="${child}"] [data-forca-open-tab-guide]`
          )
          return {
            step: Math.round(box(child, '> :first-child').left - parentIcon.left),
            line: Math.round(
              (guides[0]?.getBoundingClientRect().left ?? 0) -
                (parentIcon.left + parentIcon.width / 2)
            ),
            lines: guides.length
          }
        },
        { parent: terminal, child: fromPlus }
      )
    await expect.poll(layout, T).toEqual({ step: 12, line: 0, lines: 1 })
    await row(terminal).click()
    await expect(row(terminal)).toHaveAttribute('data-forca-active-glass', 'true', T)
    await expect.poll(layout, T).toEqual({ step: 12, line: 0, lines: 1 })

    // A click in the terminal, then a page opens (as a URL clicked there does): it sits under it.
    await orcaPage.evaluate(
      ({ worktreeId, terminal }) =>
        window.__store!.getState().activateTab(terminal, { worktreeId }),
      { worktreeId, terminal }
    )
    await orcaPage.locator(`[data-terminal-tab-id="${terminal}"]`).first().click()
    before = await tabs()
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
        `${base}/clicked`,
        '--worktree',
        `id:${worktreeId}`,
        '--json'
      ],
      { env: { ...env, ORCA_USER_DATA_PATH: userDataPath } }
    )
    let clicked = ''
    await expect
      .poll(async () => (clicked = (await tabs()).find((id) => !before.includes(id)) ?? ''), T)
      .not.toBe('')
    await expect(row(clicked)).toHaveAttribute('data-forca-open-tab-depth', '1', T)

    // Closing the terminal moves its pages up to the top.
    await orcaPage.evaluate((id) => window.__store!.getState().closeUnifiedTab(id), terminal)
    await expect(row(fromPlus)).toHaveAttribute('data-forca-open-tab-depth', '0', T)
    await expect(row(clicked)).toHaveAttribute('data-forca-open-tab-depth', '0', T)
  } finally {
    server.close()
  }
})

// A view others were opened from is a room's root with no chat: it shows "Ask about this…", and
// "Let it act" makes the agent its chat, which takes the whole tree with it (step 6b). In Chats
// the view stays the room's top row, the chat under it (step 6c).
test('Ask about this on a root view, then Let it act moves its tree into the chat', async ({
  orcaPage
}) => {
  const T = { timeout: 30_000 }
  await waitForSessionReady(orcaPage)
  const worktreeId = await waitForActiveWorktree(orcaPage)
  await orcaPage.evaluate(async (claude) => {
    await window.__store!.getState().updateSettings({
      nativeChatProviders: { claude: true, codex: true },
      defaultTuiAgent: 'claude',
      claudeCodeThemeSyncOffer: 'settled',
      agentCmdOverrides: { claude }
    })
  }, wrapperPath)
  await turnSpacesOn(orcaPage)
  const tabs = () =>
    orcaPage.evaluate(
      (id) => (window.__store!.getState().unifiedTabsByWorktree[id] ?? []).map((tab) => tab.id),
      worktreeId
    )
  const row = (id: string) => orcaPage.locator(`[data-forca-workspace-open-tab="${id}"]`)
  const [terminal] = await tabs()
  const ask = orcaPage.locator('[data-room-root-ask]')
  // A view nothing was opened from has no bar.
  await expect(row(terminal)).toBeVisible(T)
  await expect(ask).toHaveCount(0)

  // + on the terminal's row: a page under it, so the terminal is a root.
  const before = await tabs()
  await row(terminal).hover()
  await orcaPage.locator(`[data-forca-open-tab-add="${terminal}"]`).click()
  // The sidebar Start box opens aimed at the row (fleet/plans/launcher-sidebar.md).
  await orcaPage
    .getByTestId('start-box-kinds')
    .getByRole('button', { name: 'New Browser Tab', exact: true })
    .first()
    .click()
  let page = ''
  await expect
    .poll(async () => (page = (await tabs()).find((id) => !before.includes(id)) ?? ''), T)
    .not.toBe('')
  await expect(row(page)).toHaveAttribute('data-forca-open-tab-depth', '1', T)
  // The page has no children: no bar on it.
  await expect(ask).toHaveCount(0)

  // Back on the terminal, the bar shows and opens the tab chat.
  await orcaPage.evaluate(
    ({ worktreeId, terminal }) => window.__store!.getState().activateTab(terminal, { worktreeId }),
    { worktreeId, terminal }
  )
  await expect(ask).toBeVisible(T)
  await ask.getByRole('button', { name: 'Ask about this…' }).click()
  await expect(orcaPage.locator('[data-tab-chat-window="terminal"]')).toBeVisible(T)
  await expect(ask).toHaveCount(0)

  // Let it act: the new chat owns the terminal, and the page sits under it in the room.
  await orcaPage.locator('[data-tab-chat-let-it-act]').click()
  await expect
    .poll(
      () =>
        orcaPage.evaluate(
          ({ worktreeId, terminal, page }) => {
            const saved = JSON.parse(localStorage.getItem('forca.chatRooms.tabOwners.v1') ?? '{}')
            const links: Record<string, { chat: string; from?: string }> =
              saved[worktreeId]?.links ?? {}
            // Empty, it is stored as "undefined", which reads back as nothing.
            const rawLoose = localStorage.getItem('forca.chatRooms.looseParents.v1')
            const loose = rawLoose?.startsWith('{') ? JSON.parse(rawLoose) : {}
            return {
              sameChat: Boolean(links[terminal]) && links[page]?.chat === links[terminal]?.chat,
              pageFrom: links[page]?.from ?? null,
              loose: Object.keys(loose[worktreeId] ?? {}).length
            }
          },
          { worktreeId, terminal, page }
        ),
      T
    )
    .toEqual({ sameChat: true, pageFrom: terminal, loose: 0 })
  await expect(ask).toHaveCount(0)

  // In Chats the terminal is the room's top row; the chat sits under it, a step in, and the
  // page is in the chat's tree instead of under a second terminal row (step 6c).
  const rootRow = orcaPage.locator(`[data-chat-room-root="${terminal}"]:visible`)
  await expect(rootRow).toHaveCount(1, T)
  await expect(rootRow.locator('[data-chat-room-tree-row]')).toHaveAttribute(
    'aria-current',
    'true',
    T
  )
  const tree = orcaPage.locator('[data-chat-room-tree]:visible')
  await expect(tree.locator(`[data-chat-room-tree-row="${page}"]`)).toBeVisible(T)
  await expect(tree.locator(`[data-chat-room-tree-row="${terminal}"]`)).toHaveCount(0)
  const rootBox = await rootRow.boundingBox()
  const chatBox = await orcaPage
    .locator(`[data-chat-room-root="${terminal}"]:visible + *`)
    .boundingBox()
  expect(rootBox && chatBox ? chatBox.y > rootBox.y && chatBox.x > rootBox.x : false).toBe(true)

  // The chat floats over the room now: its Map covers the room's view, not the small window, and
  // the chat's box brings the window back.
  await expect(orcaPage.locator('[data-tab-chat-room-window]')).toBeVisible(T)
  await orcaPage.locator('[data-room-view-map]').first().click()
  const map = orcaPage.locator('[data-room-map]')
  await expect(map).toBeVisible(T)
  const mapBox = await map.boundingBox()
  const viewHead = await roomTabRow(orcaPage).first().boundingBox()
  expect(mapBox && viewHead ? Math.abs(mapBox.x - viewHead.x) < 2 : false).toBe(true)
  expect(mapBox && viewHead ? mapBox.width > viewHead.width - 2 : false).toBe(true)
  await map.locator('[data-room-map-kind="chat"]').click()
  await expect(map).toHaveCount(0)
  await expect(orcaPage.locator('[data-tab-chat-room-window="agent"]')).toBeVisible(T)
})

// A page opened with + in a room's header stays in the room: the room stays on screen and shows
// the new page, which the room's chat owns.
test("+ › New page in a room's header opens the page inside the room", async ({
  electronApp,
  orcaPage
}) => {
  const T = { timeout: 30_000 }
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end(`<title>Page ${request.url}</title><h1>${request.url}</h1>`)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  const base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`
  try {
    await waitForSessionReady(orcaPage)
    await waitForActiveWorktree(orcaPage)
    const chat = await startChat(orcaPage)
    const key = `session:${chat.sessionId}`
    const userDataPath = await electronApp.evaluate(({ app }) => app.getPath('userData'))
    const env = {
      ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('ORCA_'))),
      ORCA_USER_DATA_PATH: userDataPath
    }
    const where = ['--worktree', `id:${chat.worktreeId}`, '--json']
    // The chat opens a page; the room shows it on the right.
    await run(
      process.execPath,
      [
        path.join(process.cwd(), 'out', 'cli', 'index.js'),
        'tab',
        'create',
        '--url',
        `${base}/p`,
        ...where
      ],
      { env: { ...env, ORCA_AGENT_SESSION_ID: chat.sessionId } }
    )
    let served: string | null = null
    await expect
      .poll(async () => (served = await pageTabId(orcaPage, chat.worktreeId, `${base}/p`)), T)
      .not.toBeNull()
    await makeChatRoom(orcaPage, key)
    const tree = orcaPage.locator(`[data-forca-space-chats] [data-chat-room-tree="${key}"]`)
    await tree.locator(`[data-chat-room-tree-row="${served}"]`).click()
    const head = roomTabRow(orcaPage)
    await expect(selectedRoomTab(head, served)).toBeVisible(T)

    // A pane outside the room that takes only pages (Pane Actions › Tabs in this pane › Browsers).
    const pages = await orcaPage.evaluate((worktreeId) => {
      const state = window.__store!.getState()
      const chatPane = (state.unifiedTabsByWorktree[worktreeId] ?? []).find(
        (entry) => entry.contentType === 'agent-session'
      )?.groupId
      return chatPane ? state.createEmptySplitGroup(worktreeId, chatPane, 'left') : null
    }, chat.worktreeId)
    expect(pages).toBeTruthy()
    await orcaPage
      .locator(`[data-tab-group-strip-id="${pages}"] [data-pane-actions-menu-trigger]`)
      .click()
    await orcaPage.getByRole('menuitem', { name: /Tabs in this pane/ }).click()
    await orcaPage.getByRole('menuitemcheckbox', { name: 'Browsers' }).click()
    await orcaPage.keyboard.press('Escape')
    await orcaPage.keyboard.press('Escape')
    await tree.locator(`[data-chat-room-tree-row="${served}"]`).click()
    await expect(selectedRoomTab(head, served)).toBeVisible(T)

    await head.locator('[data-room-view-add]').click()
    // The header's + opens the new-tab menu right under itself, aimed at the view on screen.
    await expectMenuUnder(orcaPage, head.locator('[data-room-view-add]'))
    await plusMenuItem(orcaPage, 'New Browser Tab').click()
    await expect(selectedRoomTab(head, served)).toHaveCount(0, T)
    const added = (await selectedRoomTab(head).getAttribute('data-room-tab')) ?? ''
    // Still in the room's right pane, not the "Pages" pane; the chat owns it and lists it.
    await expect(head).toBeVisible()
    await expect
      .poll(() =>
        orcaPage.evaluate(
          ({ worktreeId, id }) =>
            window
              .__store!.getState()
              .unifiedTabsByWorktree[worktreeId]?.find((entry) => entry.id === id)?.groupId,
          { worktreeId: chat.worktreeId, id: added }
        )
      )
      .toBe(await head.getAttribute('data-tab-group-strip-id'))
    await expect(tree.locator(`[data-chat-room-tree-row="${added}"]`)).toBeVisible(T)
  } finally {
    server.close()
  }
})

// Step 7: Map shows the whole room as boxes, and ⇱ moves a branch out into a new room (with no
// chat yet, so it is listed in Tabs), with Undo.
test("a room's Map shows its views, and ⇱ moves a branch into a new room", async ({
  electronApp,
  orcaPage
}) => {
  const T = { timeout: 30_000 }
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end(`<title>Page ${request.url}</title><h1>${request.url}</h1>`)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  const base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`
  try {
    await waitForSessionReady(orcaPage)
    await waitForActiveWorktree(orcaPage)
    const chat = await startChat(orcaPage)
    const key = `session:${chat.sessionId}`
    const userDataPath = await electronApp.evaluate(({ app }) => app.getPath('userData'))
    const env = {
      ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('ORCA_'))),
      ORCA_USER_DATA_PATH: userDataPath
    }
    const cli = (args: string[], extra: Record<string, string>) =>
      run(process.execPath, [path.join(process.cwd(), 'out', 'cli', 'index.js'), ...args], {
        env: { ...env, ...extra }
      })
    const where = ['--worktree', `id:${chat.worktreeId}`, '--json']

    // The chat's terminal, and a page opened from it.
    const made = await cli(['terminal', 'create', ...where], {
      ORCA_AGENT_SESSION_ID: chat.sessionId
    })
    const terminal = /"tabId"\s*:\s*"([^"]+)"/.exec(made.stdout)?.[1] ?? ''
    expect(terminal).toBeTruthy()
    const tree = orcaPage.locator(`[data-forca-space-chats] [data-chat-room-tree="${key}"]`)
    await expect(tree.locator(`[data-chat-room-tree-row="${terminal}"]`)).toBeVisible(T)
    await cli(['tab', 'create', '--url', `${base}/branch`, ...where], { ORCA_TAB_ID: terminal })
    let page: string | null = null
    await expect
      .poll(async () => (page = await pageTabId(orcaPage, chat.worktreeId, `${base}/branch`)), T)
      .not.toBeNull()
    await makeChatRoom(orcaPage, key)
    await tree.locator(`[data-chat-room-tree-row="${terminal}"]`).click()
    const head = roomTabRow(orcaPage)
    await expect(selectedRoomTab(head, terminal)).toBeVisible(T)

    // Map: the chat, the terminal and the page; the terminal on screen is marked.
    await head.locator('[data-room-view-map]').click()
    const map = orcaPage.locator(`[data-room-map="${key}"]`)
    await expect(map).toBeVisible(T)
    await expect(map.locator('[data-room-map-kind="chat"]')).toHaveCount(1)
    await expect(map.locator(`[data-room-map-box="${terminal}"]`)).toHaveAttribute(
      'aria-current',
      'true'
    )
    await expect(map.locator('[data-room-map-lines] path')).toHaveCount(2)
    // A box opens its view and closes the map.
    await map.locator(`[data-room-map-box="${page}"]`).click()
    await expect(map).toHaveCount(0)
    await expect(selectedRoomTab(head, page)).toBeVisible(T)
    // ⌃⌘M opens it again; Esc closes it.
    await tree.locator(`[data-chat-room-tree-row="${terminal}"]`).click()
    await orcaPage.keyboard.press('Control+Meta+KeyM')
    await expect(map).toBeVisible(T)
    await orcaPage.keyboard.press('Escape')
    await expect(map).toHaveCount(0)

    // ⇱ on the terminal: it and its page leave the room and keep their shape in Tabs.
    await tree.locator(`[data-chat-room-tree-row="${terminal}"]`).hover()
    await orcaPage.locator(`[data-chat-room-tree-move-out="${terminal}"]`).click()
    await expect(tree.locator(`[data-chat-room-tree-row="${terminal}"]`)).toHaveCount(0, T)
    await expect(tree.locator(`[data-chat-room-tree-row="${page}"]`)).toHaveCount(0)
    const tabsRow = (id: string) => orcaPage.locator(`[data-forca-workspace-open-tab="${id}"]`)
    await expect(tabsRow(terminal)).toHaveAttribute('data-forca-open-tab-depth', '0', T)
    await expect(tabsRow(page!)).toHaveAttribute('data-forca-open-tab-depth', '1', T)
    const toast = orcaPage.locator('[data-sonner-toast]', { hasText: 'moved into a new room' })
    await expect(toast).toBeVisible(T)

    // Undo puts the branch back in the room, the page still under the terminal.
    await toast.getByRole('button', { name: 'Undo' }).click()
    await expect(tree.locator(`[data-chat-room-tree-row="${terminal}"]`)).toBeVisible(T)
    await expect(tabsRow(terminal)).toHaveCount(0, T)
    await expect
      .poll(
        () =>
          orcaPage.evaluate(
            ({ worktreeId, page }) => {
              const saved = JSON.parse(localStorage.getItem('forca.chatRooms.tabOwners.v1') ?? '{}')
              return saved[worktreeId]?.links?.[page ?? '']?.from ?? null
            },
            { worktreeId: chat.worktreeId, page }
          ),
        T
      )
      .toBe(terminal)
  } finally {
    server.close()
  }
})

test("a page playing sound shows a speaker on its chat's row and its tree row", async ({
  electronApp,
  orcaPage
}) => {
  const T = { timeout: 30_000 }
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end(`<title>Page ${request.url}</title><h1>${request.url}</h1>`)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  const base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`
  try {
    await waitForSessionReady(orcaPage)
    await waitForActiveWorktree(orcaPage)
    const chat = await startChat(orcaPage)
    const userDataPath = await electronApp.evaluate(({ app }) => app.getPath('userData'))
    const env = {
      ...Object.fromEntries(
        Object.entries(process.env).filter(([key]) => !key.startsWith('ORCA_'))
      ),
      ORCA_USER_DATA_PATH: userDataPath,
      ORCA_AGENT_SESSION_ID: chat.sessionId
    }
    await run(
      process.execPath,
      [
        path.join(process.cwd(), 'out', 'cli', 'index.js'),
        'tab',
        'create',
        '--url',
        `${base}/song`,
        '--worktree',
        `id:${chat.worktreeId}`
      ],
      { env }
    )
    let tabId: string | null = null
    await expect
      .poll(async () => (tabId = await pageTabId(orcaPage, chat.worktreeId, `${base}/song`)), T)
      .not.toBeNull()
    const tree = orcaPage.locator(
      `[data-forca-space-chats] [data-chat-room-tree="session:${chat.sessionId}"]`
    )
    await expect(tree.locator(`[data-chat-room-tree-row="${tabId}"]`)).toBeVisible(T)
    await expect(orcaPage.locator('[data-forca-room-sound]')).toHaveCount(0)

    // The page starts playing: the main process reports it audible.
    const browserTabId = await orcaPage.evaluate(
      ({ worktreeId, tabId }) =>
        window
          .__store!.getState()
          .unifiedTabsByWorktree[worktreeId]?.find((tab) => tab.id === tabId)?.entityId ?? '',
      { worktreeId: chat.worktreeId, tabId }
    )
    await orcaPage.evaluate((id) => {
      const state = window.__store!.getState()
      for (const page of state.browserPagesByWorkspace[id] ?? []) {
        state.setBrowserPageAudible(page.id, true)
      }
    }, browserTabId)
    await expect(orcaPage.locator('[data-forca-room-sound="playing"]').first()).toBeVisible(T)
    const speaker = tree.locator('[data-chat-room-tree-sound]')
    await expect(speaker).toHaveAttribute('data-chat-room-tree-sound', 'playing', T)

    // A click mutes it; both marks say so.
    await speaker.click()
    await expect(speaker).toHaveAttribute('data-chat-room-tree-sound', 'muted', T)
    await expect(orcaPage.locator('[data-forca-room-sound="muted"]').first()).toBeVisible(T)
    expect(
      await orcaPage.evaluate(
        (id) => window.__store!.getState().browserAudioMutedTabIds[id] === true,
        browserTabId
      )
    ).toBe(true)
  } finally {
    server.close()
  }
})

/** An item in the open "+" menu, by its name (a row or an icon button). */
function plusMenuItem(page: Page, name: string): Locator {
  return page
    .locator('[data-radix-popper-content-wrapper]:has([role="menu"])')
    .locator(`[aria-label="${name}"], [role="menuitem"]:has-text("${name}")`)
    .first()
}

/** The open "+" menu sits right under the button that opened it, not in the sidebar. */
async function expectMenuUnder(page: Page, button: Locator): Promise<void> {
  const menu = page.locator('[data-radix-popper-content-wrapper]:has([role="menu"])').first()
  await expect(menu).toBeVisible()
  const plus = await button.boundingBox()
  const box = await menu.boundingBox()
  expect(plus !== null && box !== null).toBe(true)
  if (plus && box) {
    expect(box.y).toBeGreaterThanOrEqual(plus.y + plus.height - 1)
    expect(Math.abs(box.x - plus.x)).toBeLessThan(400)
  }
}
