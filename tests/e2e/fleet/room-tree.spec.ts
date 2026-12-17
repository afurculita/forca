import { execFile } from 'node:child_process'
import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { turnSpacesOn } from './spaces-e2e-helpers'
import { makeChatRoom } from './chat-room-hook'

// Forca fork only (fleet/plans/room-tree.md, step 3): a chat's views show in the sidebar as a
// tree. A page opened from the chat's terminal sits under that terminal; views off the open path
// fold into "N more"; closing a parent moves its children up.
// A fake `claude` (claude-prompts-stub.cjs) answers "Stub reply."; no model is called.

const run = promisify(execFile)
const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-room-tree-'))
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'claude-prompts-stub.cjs')
  )} ${JSON.stringify(path.join(stubRoot, 'claude-stub.jsonl'))} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

test.use({ orcaAppExtraEnv: { PATH: `${stubRoot}${path.delimiter}${process.env.PATH ?? ''}` } })

type Chat = { worktreeId: string; sessionId: string }

/** A native chat that has answered once: a room (the default), or picked as a plain chat. */
async function startChat(orcaPage: Page, as: 'room' | 'chat'): Promise<Chat> {
  const T = { timeout: 30_000 }
  await orcaPage.evaluate(async (claude) => {
    await window.__store!.getState().updateSettings({
      nativeChatProviders: { claude: true, codex: true },
      defaultTuiAgent: 'claude',
      claudeCodeThemeSyncOffer: 'settled',
      agentCmdOverrides: { claude }
    })
  }, wrapperPath)
  await turnSpacesOn(orcaPage)
  await orcaPage.getByTestId('sidebar-start-box').click()
  await orcaPage
    .getByRole('menuitem', { name: /^Claude(?:\s|$)/ })
    .first()
    .click({ force: true })
  const chatBox = orcaPage.locator('[data-native-chat-root="true"]').last().getByRole('textbox')
  await expect(chatBox).toBeVisible(T)
  if (as === 'chat') {
    await orcaPage.locator('[data-chat-room-start]').click()
    await orcaPage
      .locator('[data-chat-room-start-menu]')
      .getByRole('menuitemradio', { name: /Chat/ })
      .click()
  }
  await chatBox.click({ force: true })
  await orcaPage.keyboard.type('tree chat')
  await orcaPage.keyboard.press('Enter')
  await expect(orcaPage.getByText('Stub reply.').first()).toBeVisible(T)
  return orcaPage.evaluate(() => {
    const state = window.__store!.getState()
    const worktreeId = state.activeWorktreeId ?? ''
    const tab = (state.unifiedTabsByWorktree[worktreeId] ?? []).find(
      (entry) => entry.contentType === 'agent-session'
    )
    return { worktreeId, sessionId: tab?.entityId ?? '' }
  })
}

function pageTabId(orcaPage: Page, worktreeId: string, url: string): Promise<string | null> {
  return orcaPage.evaluate(
    ({ worktreeId, url }) => {
      const state = window.__store!.getState()
      const page = state.browserTabsByWorktree[worktreeId]?.find((tab) => tab.url === url)
      return (
        state.unifiedTabsByWorktree[worktreeId]?.find(
          (tab) => tab.contentType === 'browser' && tab.entityId === page?.id
        )?.id ?? null
      )
    },
    { worktreeId, url }
  )
}

test('a chat lists its views as a tree that folds around what is on screen', async ({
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
    const chat = await startChat(orcaPage, 'chat')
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

    // On screen, the served page sits one level under its terminal.
    await activate(served)
    await expect(row(served)).toHaveAttribute('data-chat-room-tree-depth', '1', T)
    await expect(row(terminal)).toHaveAttribute('data-chat-room-tree-depth', '0')
    await expect(row(first)).toHaveAttribute('data-chat-room-tree-depth', '0')

    // Two more pages from the chat. With the newest on screen, the two oldest top-level views
    // fold into "2 more"; opening it shows them, the terminal with its page folded inside.
    const third = await openPage('third', asChat)
    const fourth = await openPage('fourth', asChat)
    for (const id of [first, third, terminal, fourth]) {
      await activate(id)
    }
    await expect(tree.locator('[data-chat-room-tree-more="2"]')).toBeVisible(T)
    await expect(row(terminal)).toHaveCount(0)
    await expect(row(first)).toHaveCount(0)
    await expect(row(third)).toBeVisible()
    await tree.locator('[data-chat-room-tree-more]').click()
    await expect(row(terminal)).toBeVisible(T)
    await expect(row(first)).toBeVisible()
    await expect(row(terminal).locator('[data-chat-room-tree-folded="1"]')).toHaveCount(1)
    await orcaPage.screenshot({ path: '/tmp/forca-room-tree.png' })

    // ✕ on a row closes its view.
    await row(first).hover()
    await tree.locator(`[data-chat-room-tree-close="${first}"]`).click()
    await expect(row(first)).toHaveCount(0, T)

    // Closing the terminal moves its page up to the top level.
    await orcaPage.evaluate((id) => window.__store!.getState().closeUnifiedTab(id), terminal)
    await activate(served)
    await expect(row(served)).toHaveAttribute('data-chat-room-tree-depth', '0', T)
  } finally {
    server.close()
  }
})

// fleet/plans/room-tree.md, step 4: a room's right side has no tab strip. Its header shows the
// path to the view on screen, + to open a page from it, and buttons to hide or fill the view.
test("a room's right side shows the path to its view instead of a tab strip", async ({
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
    const chat = await startChat(orcaPage, 'room')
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

    // The right side: the path "terminal › page", and no tab strip.
    const head = orcaPage.locator('[data-room-view-head]')
    await expect(head.locator(`[data-room-view-current="${served}"]`)).toBeVisible(T)
    await expect(head.locator(`[data-room-view-crumb="${terminal}"]`)).toBeVisible()
    const right = (await head.getAttribute('data-room-view-head')) ?? ''
    await expect(orcaPage.locator(`[data-tab-group-strip-id="${right}"]`)).toHaveCount(0)
    await orcaPage.screenshot({ path: '/tmp/forca-room-view-head.png' })

    // A step of the path shows that view.
    await head.locator(`[data-room-view-crumb="${terminal}"]`).click()
    await expect(head.locator(`[data-room-view-current="${terminal}"]`)).toBeVisible(T)

    // + opens a new page from the view on screen: it sits under the terminal.
    const before = await orcaPage.evaluate(
      (id) => (window.__store!.getState().unifiedTabsByWorktree[id] ?? []).map((tab) => tab.id),
      chat.worktreeId
    )
    await head.locator('[data-room-view-add]').click()
    // The header's + aims the sidebar Start box (fleet/plans/launcher-sidebar.md).
    await orcaPage
      .getByRole('menu')
      .last()
      .getByRole('button', { name: 'New Browser Tab', exact: true })
      .first()
      .click()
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

    // Hide: only the chat shows; its header brings the view back.
    await head.locator('[data-room-view-hide]').click()
    await expect(orcaPage.locator('[data-room-view-head]')).toHaveCount(0, T)
    await orcaPage.locator('[data-room-view-show]').click()
    await expect(orcaPage.locator('[data-room-view-head]')).toBeVisible(T)

    // Fill: only the view shows, so its header moves to the room's left edge (the chat pane stays
    // mounted but out of the layout). A second press brings the chat back.
    const headX = async () =>
      (await orcaPage.locator('[data-room-view-head]').boundingBox())?.x ?? 0
    const beside = await headX()
    await orcaPage.locator('[data-room-view-fill]').click()
    await expect(orcaPage.locator('[data-room-view-fill]')).toHaveAttribute(
      'data-room-view-fill',
      'on',
      T
    )
    await expect.poll(headX, T).toBeLessThan(beside - 100)
    await orcaPage.locator('[data-room-view-fill]').click()
    await expect.poll(headX, T).toBe(beside)
  } finally {
    server.close()
  }
})

// fleet/plans/room-tree.md, step 5: a view the agent opens waits in the tree; ⌃Tab follows the
// tree; ⌃⌘[ and ⌃⌘] go back and forward; ⌘\ hides the view; closing a view shows its parent.
test("a room's keys follow its tree and history, and closing a view shows its parent", async ({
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
    const chat = await startChat(orcaPage, 'room')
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
    const head = orcaPage.locator('[data-room-view-head]')
    const showing = (id: string) =>
      expect(head.locator(`[data-room-view-current="${id}"]`)).toBeVisible(T)
    await showing(served)

    // The agent opens a page: the room keeps showing the served page; the new one waits, marked new.
    const later = await openPage('later', asChat)
    await expect(row(later).locator('[data-chat-room-tree-new]')).toBeVisible(T)
    await orcaPage.waitForTimeout(1500)
    await showing(served)

    // ⌃Tab follows the tree: terminal, its page, then the later page.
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

    // ⌘\ hides the view, and shows it again.
    await press('Meta+Backslash')
    await expect(head).toHaveCount(0, T)
    await press('Meta+Backslash')
    await expect(head).toBeVisible(T)
    await showing(served)

    // Closing the view on screen shows its parent.
    await head.locator('[data-room-view-close]').click()
    await expect(row(served)).toHaveCount(0, T)
    await showing(terminal)

    // ⌘W in a terminal opened from the view on screen closes it and shows that view again.
    await head.locator('[data-room-view-add]').click()
    // The header's + aims the sidebar Start box (fleet/plans/launcher-sidebar.md).
    await orcaPage
      .getByRole('menu')
      .last()
      .getByRole('button', { name: 'New Terminal', exact: true })
      .first()
      .click()
    await expect(head.locator('[data-room-view-current]')).not.toHaveAttribute(
      'data-room-view-current',
      terminal,
      T
    )
    const added =
      (await head.locator('[data-room-view-current]').getAttribute('data-room-view-current')) ?? ''
    await expect(head.locator(`[data-room-view-crumb="${terminal}"]`)).toBeVisible(T)
    await orcaPage.locator('.xterm-helper-textarea').last().focus()
    await orcaPage.keyboard.press('Meta+w')
    await expect(row(added)).toHaveCount(0, T)
    await showing(terminal)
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
      .getByRole('menu')
      .last()
      .getByRole('button', { name: 'New Browser Tab', exact: true })
      .first()
      .click()
    let fromPlus = ''
    await expect
      .poll(async () => (fromPlus = (await tabs()).find((id) => !before.includes(id)) ?? ''), T)
      .not.toBe('')
    await expect(row(fromPlus)).toHaveAttribute('data-forca-open-tab-depth', '1', T)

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
    .getByRole('menu')
    .last()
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
  await expect(tree.locator(`[data-chat-room-tree-row="${page}"]`)).toHaveAttribute(
    'data-chat-room-tree-depth',
    '0',
    T
  )
  await expect(tree.locator(`[data-chat-room-tree-row="${terminal}"]`)).toHaveCount(0)
  const rootBox = await rootRow.boundingBox()
  const chatBox = await orcaPage
    .locator(`[data-chat-room-root="${terminal}"]:visible + *`)
    .boundingBox()
  expect(rootBox && chatBox ? chatBox.y > rootBox.y && chatBox.x > rootBox.x : false).toBe(true)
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
    const chat = await startChat(orcaPage, 'room')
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
    const head = orcaPage.locator('[data-room-view-head]')
    await expect(head.locator(`[data-room-view-current="${served}"]`)).toBeVisible(T)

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
    await expect(head.locator(`[data-room-view-current="${served}"]`)).toBeVisible(T)

    await head.locator('[data-room-view-add]').click()
    // The header's + aims the sidebar Start box (fleet/plans/launcher-sidebar.md).
    await orcaPage
      .getByRole('menu')
      .last()
      .getByRole('button', { name: 'New Browser Tab', exact: true })
      .first()
      .click()
    await expect(head.locator(`[data-room-view-current="${served}"]`)).toHaveCount(0, T)
    const added =
      (await head.locator('[data-room-view-current]').getAttribute('data-room-view-current')) ?? ''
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
      .toBe(await head.getAttribute('data-room-view-head'))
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
    const chat = await startChat(orcaPage, 'room')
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
    const head = orcaPage.locator('[data-room-view-head]')
    await expect(head.locator(`[data-room-view-current="${terminal}"]`)).toBeVisible(T)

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
    await expect(head.locator(`[data-room-view-current="${page}"]`)).toBeVisible(T)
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
              return saved[worktreeId]?.links?.[page]?.from ?? null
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
    const chat = await startChat(orcaPage, 'room')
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
