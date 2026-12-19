import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { turnSpacesOn } from './spaces-e2e-setup'
import { fillStartBox, startBoxInput, startBoxList, switchStartBoxToMenu } from './start-box-e2e'

// Forca fork only (fleet/plans/launcher-sidebar.md, fleet/plans/start-box-results.md): the Start
// box at the top of the left sidebar opens its own list there: the focused pane's search field and
// results, with chips under it. Typed text starts an agent with it. The floating "+" menu stays
// for bot homes and floating panels; one test below still checks it.
// A fake `claude` (claude-prompts-stub.cjs) answers the chats it starts.

const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-start-box-'))
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'claude-prompts-stub.cjs')
  )} ${JSON.stringify(path.join(stubRoot, 'claude-stub.jsonl'))} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

test.use({ orcaAppExtraEnv: { PATH: `${stubRoot}${path.delimiter}${process.env.PATH ?? ''}` } })

const T = { timeout: 15_000 }

test('start box: the box opens its own list in the sidebar and starts a chat', async ({
  orcaPage
}) => {
  // Starting Claude in a new tab waits for its terminal to come up.
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)
  await turnSpacesOn(orcaPage)

  const box = orcaPage.getByTestId('sidebar-start-box')
  const { list } = startBoxList(orcaPage)
  await expect(box).toBeVisible(T)
  await box.click()
  await expect(box).toHaveAttribute('aria-expanded', 'true')

  // The list opens in the sidebar, over the box; no menu opens beside it.
  await expect(list).toBeVisible(T)
  await expect(await startBoxInput(orcaPage)).toBeFocused(T)
  await expect(orcaPage.getByRole('menu')).toHaveCount(0)

  // Esc on the empty box closes it and the box shows closed.
  await orcaPage.keyboard.press('Escape')
  await expect(list).toHaveCount(0, T)
  await expect(box).toHaveAttribute('aria-expanded', 'false')

  // A typed sentence puts "Ask Claude" first; Enter starts Claude in a new tab.
  const tabCount = () =>
    orcaPage.evaluate(() => {
      const state = window.__store!.getState()
      return (state.unifiedTabsByWorktree[state.activeWorktreeId ?? ''] ?? []).length
    })
  const before = await tabCount()
  await fillStartBox(orcaPage, 'fix the cookie path')
  await expect(list.getByText(/^Ask Claude/).first()).toBeVisible(T)
  await orcaPage.keyboard.press('Enter')
  await expect(box).toHaveAttribute('aria-expanded', 'false', T)
  await expect.poll(tabCount, T).toBe(before + 1)

  // The tab bar keeps its own "+" after the last tab, beside the box, and its menu opens under it.
  const plus = orcaPage.locator('[data-contextual-tour-target="tab-create-menu"]:visible').first()
  await expect(plus).toBeVisible(T)
  await plus.click()
  const menu = orcaPage.locator('[data-radix-popper-content-wrapper]:has([role="menu"])').first()
  await expect(menu).toBeVisible(T)
  const plusBox = await plus.boundingBox()
  const menuBox = await menu.boundingBox()
  expect(plusBox !== null && menuBox !== null).toBe(true)
  if (plusBox && menuBox) {
    expect(menuBox.y).toBeGreaterThanOrEqual(plusBox.y + plusBox.height - 1)
    expect(Math.abs(menuBox.x - plusBox.x)).toBeLessThan(400)
  }
  await orcaPage.keyboard.press('Escape')
})

test('start box: a new view lands under the view on screen, or alone with ⌥', async ({
  orcaPage
}) => {
  // Two terminals start and the tree is read after each.
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)
  await turnSpacesOn(orcaPage)

  const tabIds = () =>
    orcaPage.evaluate(() => {
      const state = window.__store!.getState()
      return (state.unifiedTabsByWorktree[state.activeWorktreeId ?? ''] ?? []).map((tab) => tab.id)
    })
  const depthOf = (tabId: string) =>
    orcaPage.locator(`[data-forca-workspace-open-tab="${tabId}"]`).first()
  const { list } = startBoxList(orcaPage)
  const newTerminal = () =>
    list.getByTestId('start-box-kinds').getByRole('button', { name: 'New Terminal', exact: true })

  // The box says where a view goes: under the terminal on screen.
  const box = orcaPage.getByTestId('sidebar-start-box')
  const where = orcaPage.getByTestId('sidebar-start-box-where')
  const before = await tabIds()
  await box.click()
  await expect(where).toHaveText(/^Opens under /, T)
  await newTerminal().first().click()
  await expect.poll(async () => (await tabIds()).length, T).toBe(before.length + 1)
  const under = (await tabIds()).find((id) => !before.includes(id))!
  await expect(depthOf(under)).toHaveAttribute('data-forca-open-tab-depth', '1', T)

  // With ⌥ held, it starts on its own instead.
  const beforeAlt = await tabIds()
  await box.click()
  await orcaPage.keyboard.down('Alt')
  await expect(where).toHaveText('Opens in a new room', T)
  await newTerminal()
    .first()
    .click({ modifiers: ['Alt'] })
  await orcaPage.keyboard.up('Alt')
  await expect.poll(async () => (await tabIds()).length, T).toBe(beforeAlt.length + 1)
  const alone = (await tabIds()).find((id) => !beforeAlt.includes(id))!
  await expect(depthOf(alone)).toHaveAttribute('data-forca-open-tab-depth', '0', T)

  // ⌘T opens the box. With text typed, ⌘T leaves it open; on the empty box it opens a terminal
  // under the view on screen.
  const beforeKey = await tabIds()
  // The new terminal takes the focus once it is up; a box opened before that would lose it.
  await expect(orcaPage.locator('.xterm-helper-textarea:focus')).toHaveCount(1, T)
  await orcaPage.keyboard.press('ControlOrMeta+t')
  await expect(box).toHaveAttribute('aria-expanded', 'true', T)
  await expect(await startBoxInput(orcaPage)).toBeFocused(T)
  await orcaPage.keyboard.type('abc')
  await orcaPage.keyboard.press('ControlOrMeta+t')
  await expect(box).toHaveAttribute('aria-expanded', 'true')
  expect(await tabIds()).toHaveLength(beforeKey.length)
  // Esc empties the box and keeps it open.
  await orcaPage.keyboard.press('Escape')
  // The list's field holds the box's text too: ⌘T reads it there.
  await expect(startBoxList(orcaPage).field).toHaveValue('', T)
  await orcaPage.keyboard.press('ControlOrMeta+t')
  await expect(box).toHaveAttribute('aria-expanded', 'false', T)
  await expect.poll(async () => (await tabIds()).length, T).toBe(beforeKey.length + 1)
  const keyed = (await tabIds()).find((id) => !beforeKey.includes(id))!
  await expect(depthOf(keyed)).toHaveAttribute('data-forca-open-tab-depth', '1', T)
  // The tab bar's own menu did not open in the box's place.
  await expect(orcaPage.getByRole('menu')).toHaveCount(0, T)
})

test('start box: typed text — a URL opens under the view, ⌥Enter starts a room, a task starts a chat', async ({
  orcaPage
}) => {
  // Two pages open, then a fake Claude chat starts and answers.
  test.setTimeout(150_000)
  await waitForSessionReady(orcaPage)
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
    orcaPage.evaluate(() => {
      const state = window.__store!.getState()
      return (state.unifiedTabsByWorktree[state.activeWorktreeId ?? ''] ?? []).map((tab) => ({
        id: tab.id,
        contentType: tab.contentType,
        entityId: tab.entityId
      }))
    })
  const newTab = async (before: { id: string }[]) => {
    await expect.poll(async () => (await tabs()).length, T).toBe(before.length + 1)
    return (await tabs()).find((tab) => !before.some((old) => old.id === tab.id))!
  }
  const depthOf = (tabId: string) =>
    orcaPage.locator(`[data-forca-workspace-open-tab="${tabId}"]`).first()

  // A URL opens a page under the view on screen.
  const beforeUrl = await tabs()
  await fillStartBox(orcaPage, 'localhost:4173')
  await orcaPage.keyboard.press('Enter')
  const page = await newTab(beforeUrl)
  expect(page.contentType).toBe('browser')
  await expect(depthOf(page.id)).toHaveAttribute('data-forca-open-tab-depth', '1', T)
  // A loading page takes the focus when it settles; the box opens again after that.
  await expect(orcaPage.getByText(/Nothing is running on localhost:4173/).first()).toBeVisible(T)

  // ⌥Enter opens it in a new room instead: a root of its own.
  const beforeAlt = await tabs()
  await fillStartBox(orcaPage, 'localhost:4174')
  // Sent straight to the field: the new page takes the keyboard while a real press is still
  // finishing, and the press then never returns. The box's own key listener handles it the same.
  await orcaPage.evaluate(() =>
    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', altKey: true, bubbles: true, cancelable: true })
    )
  )
  const alone = await newTab(beforeAlt)
  expect(alone.contentType).toBe('browser')
  await expect(depthOf(alone.id)).toHaveAttribute('data-forca-open-tab-depth', '0', T)
  await expect(orcaPage.getByText(/Nothing is running on localhost:4174/).first()).toBeVisible(T)

  // A task starts Claude with it as the first prompt, in a chat that is a room of its own.
  const beforeTask = await tabs()
  const list = await fillStartBox(orcaPage, 'fix the cookie path')
  await expect(list.getByText(/^Ask Claude/).first()).toBeVisible(T)
  await orcaPage.keyboard.press('Enter')
  const chat = await newTab(beforeTask)
  expect(chat.contentType).toBe('agent-session')
  const transcript = orcaPage.locator('[data-native-chat-root="true"]').last()
  await expect(transcript.getByText('fix the cookie path').first()).toBeVisible(T)
  await expect(transcript.getByText('Stub reply.').first()).toBeVisible(T)
  // The chat sits in the sidebar's chats, not under the page it was started from.
  await expect(orcaPage.locator(`[data-forca-workspace-open-tab="${chat.id}"]`)).toHaveCount(0)
  await expect(
    orcaPage.locator('[data-forca-space-chats]').getByText('fix the cookie path').first()
  ).toBeVisible(T)
})

test('start box: an agent’s options open inside the list and launch the chosen model', async ({
  orcaPage
}) => {
  // fleet/plans/start-box-results.md steps 5 and 6. Launching Claude waits for its terminal.
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)
  await turnSpacesOn(orcaPage)

  const list = await fillStartBox(orcaPage, 'claude')
  const { field } = startBoxList(orcaPage)
  const configure = list.getByRole('button', { name: 'Configure Claude' }).first()
  await expect(configure).toBeVisible(T)
  const panel = list.locator('[data-agent-setup-inline]')

  // The › opens the options under the row, inside the list; no side menu opens.
  await configure.click()
  await expect(panel).toBeVisible(T)
  await expect(configure).toHaveAttribute('aria-expanded', 'true')
  await expect(orcaPage.locator('[data-slot="dropdown-menu-sub-content"]')).toHaveCount(0)
  const listRect = (await list.boundingBox())!
  const panelRect = (await panel.boundingBox())!
  expect(panelRect.x).toBeGreaterThanOrEqual(listRect.x)
  expect(panelRect.x + panelRect.width).toBeLessThanOrEqual(listRect.x + listRect.width + 1)
  await expect(panel.getByRole('button', { name: /^Launch/ }).first()).toBeVisible(T)
  if (process.env.START_BOX_SHOT) {
    await list.screenshot({ path: process.env.START_BOX_SHOT })
  }

  // Focus is inside the options (the model search, or the panel while models load).
  const focusInPanel = () =>
    orcaPage.evaluate(() => document.activeElement?.closest('[data-agent-setup-inline]') != null)
  // Esc closes only the options; the box stays open with the typed text.
  await expect.poll(focusInPanel, T).toBe(true)
  await orcaPage.keyboard.press('Escape')
  await expect(panel).toBeHidden(T)
  await expect(list).toBeVisible()
  await expect(field).toHaveValue('claude')

  // ← on the empty model search closes them too, and typing goes back to the search field.
  await configure.click()
  await expect(panel).toBeVisible(T)
  await expect.poll(focusInPanel, T).toBe(true)
  await orcaPage.keyboard.press('ArrowLeft')
  await expect(panel).toBeHidden(T)
  await expect(await startBoxInput(orcaPage)).toBeFocused(T)

  // A model picked in the options is the one Claude starts with; the box closes.
  const tabCount = () =>
    orcaPage.evaluate(() => {
      const state = window.__store!.getState()
      return (state.unifiedTabsByWorktree[state.activeWorktreeId ?? ''] ?? []).length
    })
  const before = await tabCount()
  await configure.click()
  await expect(panel).toBeVisible(T)
  await panel
    .getByRole('option', { name: /Sonnet/ })
    .first()
    .click()
  await panel
    .getByRole('button', { name: /^Launch/ })
    .first()
    .click()
  const box = orcaPage.getByTestId('sidebar-start-box')
  await expect(box).toHaveAttribute('aria-expanded', 'false', T)
  await expect.poll(tabCount, T).toBe(before + 1)
  // The new chat's model pill names the pick.
  await expect(
    orcaPage
      .locator('[data-native-chat-root="true"]')
      .last()
      .getByRole('button', { name: /^Sonnet/ })
  ).toBeVisible(T)
})

test('start box list: type in the box itself, results cover the sidebar', async ({ orcaPage }) => {
  // fleet/plans/start-box-results.md step 1. A page opens, then Claude's options.
  test.setTimeout(150_000)
  await waitForSessionReady(orcaPage)
  await turnSpacesOn(orcaPage)

  const box = orcaPage.getByTestId('sidebar-start-box')
  const list = orcaPage.getByTestId('start-box-list')
  const field = list.getByRole('combobox')
  const results = list.locator('#tab-create-entry-results')

  // The box itself takes the typing; no menu opens beside it, and the empty box covers only itself.
  await box.click()
  await expect(await startBoxInput(orcaPage)).toBeFocused(T)
  await expect(box).toHaveAttribute('aria-expanded', 'true')
  await expect(orcaPage.getByRole('menu')).toHaveCount(0)
  const boxRect = (await box.boundingBox())!
  const emptyRect = (await list.boundingBox())!
  expect(Math.abs(emptyRect.y - boxRect.y)).toBeLessThan(4)
  // The box and its row of kind chips (step 3). With the command box (the default), the box is
  // the chat input with its toolbar and the sigil line, so it stands taller.
  expect(emptyRect.height).toBeLessThan(170)
  await expect(results).toBeHidden()
  await expect(list.getByTestId('start-box-kinds')).toBeVisible(T)

  // Typing shows the results under the box, inside the sidebar, with where a pick lands.
  await orcaPage.keyboard.type('localhost:4173')
  await expect(results).toBeVisible(T)
  const typedRect = (await list.boundingBox())!
  const sidebarRect = (await orcaPage.locator('[data-forca-space-sidebar]').first().boundingBox())!
  expect(typedRect.y + typedRect.height).toBeGreaterThan(boxRect.y + boxRect.height + 20)
  expect(typedRect.x + typedRect.width).toBeLessThanOrEqual(sidebarRect.x + sidebarRect.width + 1)
  await expect(list.getByTestId('start-box-list-where')).toBeVisible()
  if (process.env.START_BOX_LIST_SHOT) {
    await orcaPage.screenshot({ path: process.env.START_BOX_LIST_SHOT })
  }

  // Esc clears the text and keeps the box open; Esc on the empty box closes it.
  await orcaPage.keyboard.press('Escape')
  await expect(field).toHaveValue('')
  await expect(results).toBeHidden()
  await expect(box).toHaveAttribute('aria-expanded', 'true')
  await orcaPage.keyboard.press('Escape')
  await expect(list).toHaveCount(0, T)
  await expect(box).toHaveAttribute('aria-expanded', 'false')

  // Enter opens the page under the view on screen.
  const tabs = () =>
    orcaPage.evaluate(() => {
      const state = window.__store!.getState()
      return (state.unifiedTabsByWorktree[state.activeWorktreeId ?? ''] ?? []).map((tab) => ({
        id: tab.id,
        contentType: tab.contentType
      }))
    })
  const before = await tabs()
  await box.click()
  await expect(await startBoxInput(orcaPage)).toBeFocused(T)
  await orcaPage.keyboard.type('localhost:4173')
  await expect(results).toBeVisible(T)
  await orcaPage.keyboard.press('Enter')
  await expect.poll(async () => (await tabs()).length, T).toBe(before.length + 1)
  const page = (await tabs()).find((tab) => !before.some((old) => old.id === tab.id))!
  expect(page.contentType).toBe('browser')
  await expect(
    orcaPage.locator(`[data-forca-workspace-open-tab="${page.id}"]`).first()
  ).toHaveAttribute('data-forca-open-tab-depth', '1', T)
  await expect(list).toHaveCount(0, T)
  // A loading page takes the focus when it settles; open the box again after that.
  await expect(orcaPage.getByText(/Nothing is running on localhost:4173/).first()).toBeVisible(T)

  // → at the end of the text opens the selected agent's options inline; Esc closes only them.
  await box.click()
  await expect(await startBoxInput(orcaPage)).toBeFocused(T)
  await (await startBoxInput(orcaPage)).fill('claude')
  const panel = list.locator('[data-agent-setup-inline]')
  await expect(list.getByRole('button', { name: 'Configure Claude' }).first()).toBeVisible(T)
  await orcaPage.keyboard.press('ArrowRight')
  await expect(panel).toBeVisible(T)
  await expect(panel.getByRole('button', { name: /^Launch/ }).first()).toBeVisible(T)
  await orcaPage.keyboard.press('Escape')
  await expect(panel).toBeHidden(T)
  await expect(field).toHaveValue('claude')
  await expect(box).toHaveAttribute('aria-expanded', 'true')

  // A press outside the box closes it.
  const pane = (await orcaPage.locator('[data-forca-space-sidebar]').first().boundingBox())!
  await orcaPage.mouse.click(pane.x + pane.width + 200, pane.y + pane.height / 2)
  await expect(list).toHaveCount(0, T)
  await expect(box).toHaveAttribute('aria-expanded', 'false')
})

test('start box list: kind chips open a view under the one on screen, or in a new room', async ({
  orcaPage
}) => {
  // fleet/plans/start-box-results.md step 3.
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)
  await turnSpacesOn(orcaPage)
  const box = orcaPage.getByTestId('sidebar-start-box')
  const list = orcaPage.getByTestId('start-box-list')
  const field = list.getByRole('combobox')
  const kinds = list.getByTestId('start-box-kinds')
  const tabs = () =>
    orcaPage.evaluate(() => {
      const state = window.__store!.getState()
      return (state.unifiedTabsByWorktree[state.activeWorktreeId ?? ''] ?? []).map((tab) => ({
        id: tab.id,
        contentType: tab.contentType
      }))
    })
  const newTab = async (before: { id: string }[]) => {
    await expect.poll(async () => (await tabs()).length, T).toBe(before.length + 1)
    return (await tabs()).find((tab) => !before.some((old) => old.id === tab.id))!
  }
  const depthOf = (id: string) =>
    orcaPage.locator(`[data-forca-workspace-open-tab="${id}"]`).first()

  // The chips show only while the box is empty.
  await box.click()
  await expect(await startBoxInput(orcaPage)).toBeFocused(T)
  await expect(kinds).toBeVisible(T)
  await orcaPage.keyboard.type('abc')
  await expect(kinds).toHaveCount(0, T)
  await orcaPage.keyboard.press('Escape')
  await expect(field).toHaveValue('')
  await expect(kinds).toBeVisible(T)
  if (process.env.START_BOX_KINDS_SHOT) {
    await orcaPage
      .locator('[data-forca-space-sidebar]')
      .first()
      .screenshot({ path: process.env.START_BOX_KINDS_SHOT })
  }

  // A click on Terminal opens one under the view on screen and closes the box.
  const beforeTerminal = await tabs()
  await kinds
    .getByRole('button', { name: /^New Terminal/ })
    .first()
    .click()
  const terminal = await newTab(beforeTerminal)
  expect(terminal.contentType).toBe('terminal')
  await expect(depthOf(terminal.id)).toHaveAttribute('data-forca-open-tab-depth', '1', T)
  await expect(list).toHaveCount(0, T)

  // ⌥-click on Browser opens a page in a new room: a root of its own.
  await box.click()
  await expect(kinds).toBeVisible(T)
  const beforeBrowser = await tabs()
  await kinds.getByRole('button', { name: 'New Browser Tab' }).click({ modifiers: ['Alt'] })
  const page = await newTab(beforeBrowser)
  expect(page.contentType).toBe('browser')
  await expect(depthOf(page.id)).toHaveAttribute('data-forca-open-tab-depth', '0', T)
  await expect(list).toHaveCount(0, T)
})

test('start box: ⇧Enter opens a page in the background and keeps the box open', async ({
  orcaPage
}) => {
  // fleet/plans/start-box-results.md step 2: in the floating menu (bot homes and floating panels
  // keep it), then in the list.
  test.setTimeout(150_000)
  await waitForSessionReady(orcaPage)
  await turnSpacesOn(orcaPage)
  await switchStartBoxToMenu(orcaPage)

  const box = orcaPage.getByTestId('sidebar-start-box')
  const tabs = () =>
    orcaPage.evaluate(() => {
      const state = window.__store!.getState()
      return (state.unifiedTabsByWorktree[state.activeWorktreeId ?? ''] ?? []).map((tab) => ({
        id: tab.id,
        contentType: tab.contentType
      }))
    })
  const shownTab = () =>
    orcaPage.evaluate(() => {
      const state = window.__store!.getState()
      const worktreeId = state.activeWorktreeId ?? ''
      const groupId = state.activeGroupIdByWorktree[worktreeId]
      return state.groupsByWorktree[worktreeId]?.find((group) => group.id === groupId)?.activeTabId
    })

  const openInBackground = async (
    field: ReturnType<typeof orcaPage.getByRole>,
    url: string,
    // The field a person types in: the chat input with the command box on, in the list.
    input: ReturnType<typeof orcaPage.getByRole> = field
  ): Promise<void> => {
    const before = await tabs()
    const shown = await shownTab()
    await box.click()
    await expect(input).toBeFocused(T)
    await orcaPage.keyboard.type(url)
    await orcaPage.keyboard.press('Shift+Enter')
    // A page opens under the view on screen, but that view stays shown.
    await expect.poll(async () => (await tabs()).length, T).toBe(before.length + 1)
    const page = (await tabs()).find((tab) => !before.some((old) => old.id === tab.id))!
    expect(page.contentType).toBe('browser')
    await expect(
      orcaPage.locator(`[data-forca-workspace-open-tab="${page.id}"]`).first()
    ).toHaveAttribute('data-forca-open-tab-depth', '1', T)
    await expect.poll(shownTab, T).toBe(shown)
    // The box is still open, with the same text and the cursor in it.
    await expect(box).toHaveAttribute('aria-expanded', 'true')
    await expect(field).toHaveValue(url, T)
    await expect(input).toBeFocused(T)
    await expect.poll(shownTab).toBe(shown)
  }

  // In the menu beside the box.
  await openInBackground(orcaPage.getByRole('menu').last().getByRole('combobox'), 'localhost:4175')
  await orcaPage.keyboard.press('Escape')
  await expect(box).toHaveAttribute('aria-expanded', 'false', T)

  // In the list.
  await orcaPage.evaluate(() =>
    (
      window as unknown as { __forcaStartBox: { setOwnList: (on: boolean) => void } }
    ).__forcaStartBox.setOwnList(true)
  )
  await openInBackground(
    orcaPage.getByTestId('start-box-list').getByRole('combobox'),
    'localhost:4176',
    await startBoxInput(orcaPage)
  )
  await orcaPage.keyboard.press('Escape')
  await orcaPage.keyboard.press('Escape')
  await expect(box).toHaveAttribute('aria-expanded', 'false', T)
})
