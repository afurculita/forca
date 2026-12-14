import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  expect,
  type ElectronApplication,
  type Locator,
  type Page
} from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { getActiveTabId, waitForSessionReady } from '../desktop/renderer-probes/store'
import { createTerminalTabFromMenu } from '../terminal/layout/terminal-tab-menu'
import {
  activeRepo,
  bottomLeft,
  makeSecondProject,
  reportAgent,
  shownSpace,
  turnSpacesOn
} from './spaces-e2e-helpers'

// Forca fork only (fleet/plans/spaces-rooms.md, "Navigating many spaces"): the dock is reordered
// by dragging, projects drop onto it from the tree and the sheet, and a square dragged off unpins.

type SeedIcon = { type: 'emoji'; emoji: string } | { type: 'lucide'; name: string }

const PROJECTS: [string, SeedIcon][] = [
  ['listio', { type: 'emoji', emoji: '🧾' }],
  ['deqo', { type: 'emoji', emoji: '🧩' }],
  ['vauly', { type: 'lucide', name: 'Database' }],
  ['forca', { type: 'emoji', emoji: '🐋' }],
  ['lab', { type: 'lucide', name: 'Sparkles' }],
  ['ideas', { type: 'emoji', emoji: '💡' }],
  ['storyjamas', { type: 'emoji', emoji: '🌙' }]
]

async function seedProjects(page: Page): Promise<Record<string, string>> {
  const ids: Record<string, string> = {}
  for (const [name] of PROJECTS) {
    ids[name] = await makeSecondProject(page, name)
  }
  await page.evaluate(
    async (icons) => {
      for (const [id, repoIcon] of icons) {
        await window.__store?.getState().updateRepo(id, { repoIcon })
      }
    },
    PROJECTS.map(([name, icon]) => [ids[name] ?? '', icon] as const)
  )
  return ids
}

/** Local tasks for a project, where the app keeps them (the test's own home folder). */
async function seedLocalTasks(
  electronApp: ElectronApplication,
  repoId: string,
  tasks: { id: number; title: string; status: string }[]
): Promise<void> {
  const home = await electronApp.evaluate(({ app }) => app.getPath('home'))
  const dir = path.join(home, '.orca', 'fleet-trackers', 'local')
  mkdirSync(dir, { recursive: true })
  writeFileSync(
    path.join(dir, `${Buffer.from(repoId).toString('base64url')}.json`),
    JSON.stringify({ tasks })
  )
}

function dockOrder(page: Page): Promise<(string | null)[]> {
  return page
    .locator('[data-forca-space-dock-square]')
    .evaluateAll((squares) =>
      squares.map((square) => square.getAttribute('data-forca-space-dock-square'))
    )
}

function savedDock(page: Page): Promise<string[] | null> {
  return page.evaluate(
    () => JSON.parse(localStorage.getItem('forca.spaces.v1') ?? '{}').docked ?? null
  )
}

function square(page: Page, id: string): Locator {
  return page.locator(`[data-forca-space-dock-square="${id}"]`)
}

async function center(locator: Locator): Promise<{ x: number; y: number }> {
  const box = await locator.boundingBox()
  if (!box) {
    throw new Error('not on screen')
  }
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

/** Presses on `from` and moves far enough for the drag to start. */
async function startDrag(page: Page, from: Locator): Promise<void> {
  const start = await center(from)
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(start.x + 10, start.y - 4, { steps: 3 })
}

/** Lets go; dnd-kit swallows clicks for 50 ms after a drop, so wait that out. */
async function drop(page: Page): Promise<void> {
  await page.mouse.up()
  await page.waitForTimeout(100)
}

async function moveTo(page: Page, point: { x: number; y: number }): Promise<void> {
  await page.mouse.move(point.x, point.y, { steps: 12 })
}

test('spaces dock: drag to reorder, drop from the tree or sheet to pin, drag off to unpin', async ({
  electronApp,
  orcaPage
}) => {
  test.setTimeout(240_000)
  await waitForSessionReady(orcaPage)
  const first = await activeRepo(orcaPage)
  const ids = await seedProjects(orcaPage)
  await turnSpacesOn(orcaPage)
  const pinned = [first, ids.listio ?? '', ids.deqo ?? '', ids.vauly ?? '']
  await orcaPage.evaluate((docked) => window.__forcaSpaces?.store.setState({ docked }), pinned)
  await expect.poll(() => dockOrder(orcaPage)).toEqual(pinned)

  // Drag the last square to the front: the order is saved and ⌘1 follows it.
  const slot0 = await center(square(orcaPage, first))
  await startDrag(orcaPage, square(orcaPage, ids.vauly ?? ''))
  await moveTo(orcaPage, slot0)
  await expect(square(orcaPage, ids.vauly ?? '')).toHaveAttribute('data-placeholder', 'true')
  await drop(orcaPage)
  const reordered = [ids.vauly, first, ids.listio, ids.deqo]
  await expect.poll(() => dockOrder(orcaPage)).toEqual(reordered)
  await expect.poll(() => savedDock(orcaPage)).toEqual(reordered)
  await electronApp.evaluate(({ BrowserWindow }) => {
    BrowserWindow.getAllWindows()[0]?.webContents.send('ui:jumpToWorktreeIndex', 0)
  })
  await expect.poll(() => shownSpace(orcaPage)).toBe(ids.vauly)

  // A project row from the tree drops onto the dock and is pinned at that spot.
  const slot1 = await center(square(orcaPage, first))
  const ideasRow = orcaPage.locator(
    `[data-forca-space-tree-project="${ids.ideas}"] [data-forca-space-project-button]`
  )
  await startDrag(orcaPage, ideasRow)
  await moveTo(orcaPage, { x: slot1.x, y: slot1.y - 60 })
  await expect(orcaPage.locator('[data-forca-space-drag-hint="none"]')).toBeVisible()
  await moveTo(orcaPage, slot1)
  await expect(orcaPage.locator('[data-forca-space-drag-hint="slot"]')).toContainText('Pin here')
  await expect(orcaPage.locator('[data-forca-space-dock][data-drop="true"]')).toBeVisible()
  // The dragged square follows the pointer.
  const ghost = await orcaPage.locator('[data-forca-space-drag-ghost]').boundingBox()
  expect(Math.abs((ghost?.x ?? 0) + 12 - slot1.x)).toBeLessThan(6)
  await orcaPage.screenshot({ path: '/tmp/forca-dock-drag.png' })
  await drop(orcaPage)
  await expect
    .poll(() => dockOrder(orcaPage))
    .toEqual([ids.vauly, ids.ideas, first, ids.listio, ids.deqo])

  // A square dragged off the dock is unpinned, with a hint while it is held there.
  await startDrag(orcaPage, square(orcaPage, ids.deqo ?? ''))
  await moveTo(orcaPage, { x: slot1.x + 40, y: slot1.y - 200 })
  await expect(orcaPage.locator('[data-forca-space-drag-hint="off"]')).toContainText(
    'Unpin from dock'
  )
  await expect(square(orcaPage, ids.deqo ?? '')).toHaveCount(0)
  await drop(orcaPage)
  await expect.poll(() => dockOrder(orcaPage)).toEqual([ids.vauly, ids.ideas, first, ids.listio])

  // A card in the All spaces sheet drops onto the dock behind it; the sheet fades meanwhile.
  await orcaPage.mouse.move(600, 300)
  await expect(orcaPage.locator('[data-forca-space-peek]')).toHaveCount(0)
  await orcaPage.locator('[data-forca-space-all-button]').click()
  const sheet = orcaPage.locator('[data-forca-space-sheet]')
  const card = sheet.locator(
    `[data-forca-space-sheet-section^="g:"] [data-forca-space-sheet-card="${ids.lab}"]`
  )
  await expect(card).toBeVisible()
  await startDrag(orcaPage, card)
  await expect(sheet).toHaveAttribute('data-dragging', 'true')
  await moveTo(orcaPage, slot0)
  await expect(orcaPage.locator('[data-forca-space-drag-hint="slot"]')).toBeVisible()
  await drop(orcaPage)
  await expect(sheet).not.toHaveAttribute('data-dragging', 'true')
  await expect
    .poll(() => dockOrder(orcaPage))
    .toEqual([ids.lab, ids.vauly, ids.ideas, first, ids.listio])
  await orcaPage.keyboard.press('Escape')
  await expect(sheet).toHaveCount(0)

  // The right-click menu: the same items on a dock square, a tree row and a sheet card.
  const menuItems = [
    'open',
    'new-chat',
    'move-left',
    'move-right',
    'icon',
    'color',
    'settings',
    'reveal',
    'copy-path'
  ]
  await orcaPage.mouse.move(600, 300)
  await square(orcaPage, ids.ideas ?? '').click({ button: 'right' })
  const menu = orcaPage.locator(`[data-forca-space-menu="${ids.ideas}"]`)
  await expect(menu).toBeVisible()
  for (const name of menuItems) {
    await expect(menu.locator(`[data-forca-space-menu-item="${name}"]`)).toBeVisible()
  }
  await expect(menu.locator(`[data-forca-space-pin="${ids.ideas}"]`)).toContainText(
    'Unpin from Dock'
  )
  await orcaPage.screenshot({ path: '/tmp/forca-dock-menu.png', clip: await bottomLeft(orcaPage) })
  // Move Left swaps it with its left neighbour, and is greyed out at the left end.
  await menu.locator('[data-forca-space-menu-item="move-left"]').click()
  await expect
    .poll(() => dockOrder(orcaPage))
    .toEqual([ids.lab, ids.ideas, ids.vauly, first, ids.listio])
  await square(orcaPage, ids.lab ?? '').click({ button: 'right' })
  await expect(
    orcaPage.locator(
      `[data-forca-space-menu="${ids.lab}"] [data-forca-space-menu-item="move-left"]`
    )
  ).toHaveAttribute('data-disabled', '')
  // Change Colour picks a swatch from its submenu; the square takes it at once.
  await orcaPage
    .locator(`[data-forca-space-menu="${ids.lab}"] [data-forca-space-menu-item="color"]`)
    .hover()
  const colors = orcaPage.locator('[data-forca-space-menu-colors]')
  await expect(colors).toBeVisible()
  await colors.locator('button[aria-pressed="false"]').nth(2).click()
  await expect
    .poll(() =>
      orcaPage.evaluate(
        (id) => window.__store?.getState().repos.find((repo) => repo.id === id)?.badgeColor,
        ids.lab ?? ''
      )
    )
    .not.toBe(undefined)
  await orcaPage.keyboard.press('Escape')

  // A tree row's menu has the same items; an unpinned project offers Pin to Dock, no moves.
  await orcaPage
    .locator(`[data-forca-space-tree-project="${ids.forca}"] [data-forca-space-project-button]`)
    .click({ button: 'right' })
  const treeMenu = orcaPage.locator(`[data-forca-space-menu="${ids.forca}"]`)
  await expect(treeMenu.locator(`[data-forca-space-pin="${ids.forca}"]`)).toContainText(
    'Pin to Dock'
  )
  await expect(treeMenu.locator('[data-forca-space-menu-item="move-left"]')).toHaveCount(0)
  // Change Icon… opens Find icons for just this project.
  await treeMenu.locator('[data-forca-space-menu-item="icon"]').click()
  const finder = orcaPage.locator('[data-forca-find-icons]')
  await expect(finder).toBeVisible()
  await expect(finder.locator('[data-forca-icon-row]')).toHaveCount(1)
  await expect(finder.locator(`[data-forca-icon-row="${ids.forca}"]`)).toBeVisible()
  await expect(finder.locator('[data-forca-icon-include]')).toHaveCount(0)
  await orcaPage.keyboard.press('Escape')
  await expect(finder).toHaveCount(0)

  // And a sheet card's.
  await orcaPage.locator('[data-forca-space-all-button]').click()
  await orcaPage
    .locator(
      `[data-forca-space-sheet-section^="g:"] [data-forca-space-sheet-card="${ids.storyjamas}"]`
    )
    .click({ button: 'right' })
  await expect(
    orcaPage.locator(
      `[data-forca-space-menu="${ids.storyjamas}"] [data-forca-space-menu-item="settings"]`
    )
  ).toBeVisible()
  await orcaPage.keyboard.press('Escape')
})

test('spaces dock: the hover peek shows what a project is doing and jumps to a chat', async ({
  electronApp,
  orcaPage
}) => {
  test.setTimeout(240_000)
  await waitForSessionReady(orcaPage)
  const first = await activeRepo(orcaPage)
  // Three chats in the first project: one working on a step, one waiting, one finished.
  await reportAgent(orcaPage, 'working', 'Fix checkout tax rounding', {
    toolName: 'Bash',
    toolInput: 'pnpm test checkout'
  })
  await createTerminalTabFromMenu(orcaPage)
  const waitingTab = await getActiveTabId(orcaPage)
  await reportAgent(orcaPage, 'waiting', 'Approve the schema change')
  await createTerminalTabFromMenu(orcaPage)
  await reportAgent(orcaPage, 'done', 'Rename invoice fields')
  const ids = await seedProjects(orcaPage)
  // Two of the project's Local tasks are in progress, one is not.
  await seedLocalTasks(electronApp, first, [
    { id: 1, title: 'Ship invoice export', status: 'doing' },
    { id: 2, title: 'Tax rounding audit', status: 'review' },
    { id: 3, title: 'Plan Q1 pricing', status: 'todo' }
  ])
  await turnSpacesOn(orcaPage)
  await orcaPage.evaluate(
    (docked) => window.__forcaSpaces?.store.setState({ docked }),
    [first, ids.listio ?? '', ids.deqo ?? '', ids.vauly ?? '']
  )
  await orcaPage
    .locator(`[data-forca-space-tree-project="${ids.forca}"] [data-forca-space-project-button]`)
    .click()
  await expect.poll(() => shownSpace(orcaPage)).toBe(ids.forca)
  await reportAgent(orcaPage, 'working', 'Rebase on upstream', {
    toolName: 'Read',
    toolInput: 'fleet/SEAMS.md'
  })

  // Every project icon carries the same badges: waiting (orange), working (blue), tasks (grey).
  for (const icon of [
    square(orcaPage, first),
    orcaPage.locator(`[data-forca-space-tree-project="${first}"]`)
  ]) {
    await expect(icon.locator('[data-forca-space-waiting="1"]')).toBeVisible()
    await expect(icon.locator('[data-forca-space-working="1"]')).toBeVisible()
    await expect(icon.locator('[data-forca-space-tasks="2"]')).toBeVisible()
  }
  await expect(square(orcaPage, first)).toHaveAttribute(
    'aria-label',
    /: 1 agent working, 1 needs you, 2 tasks in progress$/
  )
  await expect(
    square(orcaPage, ids.forca ?? '').locator('[data-forca-space-working="1"]')
  ).toBeVisible()

  // Hover the first project's square from elsewhere: its overview card opens.
  await orcaPage.mouse.move(600, 300)
  await square(orcaPage, first).hover()
  const peek = orcaPage.locator(`[data-forca-space-peek="${first}"]`)
  await expect(peek).toBeVisible()
  await expect(peek.locator('[data-forca-space-peek-summary]')).toHaveText(
    '1 working · 1 needs you · 2 tasks'
  )
  await expect(peek.locator('[data-forca-space-peek-section="tasks"]')).toContainText(
    'Ship invoice export'
  )
  await expect(peek.locator('[data-forca-space-peek-task]')).toHaveCount(2)
  const working = peek.locator('[data-forca-space-peek-section="working"]')
  await expect(working).toContainText('Fix checkout tax rounding')
  await expect(working).toContainText('pnpm test checkout')
  await expect(peek.locator('[data-forca-space-peek-section="waiting"]')).toContainText(
    'Approve the schema change'
  )
  await expect(peek.locator('[data-forca-space-peek-section="finished"]')).toContainText(
    'Rename invoice fields'
  )
  await expect(peek.locator('[data-forca-space-peek-section="workspaces"]')).toContainText('3 tabs')
  await expect(peek.locator('[data-forca-space-peek-action]')).toHaveCount(2)
  await peek.evaluate((element) =>
    Promise.all(
      (element.closest('[data-slot="hover-card-content"]') ?? element)
        .getAnimations({ subtree: true })
        .filter((animation) => animation.effect?.getTiming().iterations !== Infinity)
        .map((animation) => animation.finished)
    )
  )
  await orcaPage.screenshot({ path: '/tmp/forca-dock-peek.png', clip: await bottomLeft(orcaPage) })

  // A click on the waiting chat goes to that project and that chat.
  await peek
    .locator('[data-forca-space-peek-section="waiting"] [data-forca-space-peek-chat]')
    .click()
  await expect.poll(() => shownSpace(orcaPage)).toBe(first)
  await expect.poll(() => getActiveTabId(orcaPage)).toBe(waitingTab)
  await expect(peek).toHaveCount(0)

  // Esc closes a peek; a project with nothing running says so.
  await orcaPage.mouse.move(600, 300)
  await square(orcaPage, ids.listio ?? '').hover()
  const quiet = orcaPage.locator(`[data-forca-space-peek="${ids.listio}"]`)
  await expect(quiet).toContainText('Nothing running here')
  await orcaPage.keyboard.press('Escape')
  await expect(quiet).toHaveCount(0)

  // The status badge filters the sidebar to working chats across all of the project's
  // workspaces: a second workspace gets a working chat too.
  const status = orcaPage.locator(
    `[data-forca-space-tree-project="${first}"] [data-forca-space-status-button]`
  )
  const otherWorkspace = orcaPage
    .locator(`[data-forca-space-tree] [data-forca-space-workspace]`)
    .filter({ hasText: 'e2e-secondary' })
  await otherWorkspace.click()
  await reportAgent(orcaPage, 'working', 'Write the invoice migration', {
    toolName: 'Edit',
    toolInput: 'db/migrations/0042_invoices.sql'
  })
  await expect(status).toHaveText('2 working')
  await expect(status).toHaveAttribute('aria-pressed', 'false')
  await status.click()
  await expect(status).toHaveAttribute('aria-pressed', 'true')
  const filtered = orcaPage.locator('[data-forca-space-filtered="working"] [data-forca-space-chat]')
  await expect(filtered).toHaveCount(2)
  await expect(orcaPage.locator('[data-forca-space-filtered="working"]').first()).toBeVisible()
  const treeChats = orcaPage.locator('[data-forca-space-tree] [data-forca-space-chat]')
  await expect(treeChats.filter({ hasText: 'Fix checkout tax rounding' })).toHaveCount(1)
  await expect(treeChats.filter({ hasText: 'Write the invoice migration' })).toHaveCount(1)
  await expect(treeChats.filter({ hasText: 'Approve the schema change' })).toHaveCount(0)
  await orcaPage.mouse.move(600, 300)
  await orcaPage
    .locator('[data-sidebar-content-shell]')
    .screenshot({ path: '/tmp/forca-badge-filter.png' })
  // × Clear goes back to the usual tree: today's chats under the workspace in use only.
  await orcaPage.locator('[data-forca-space-status-clear]').click()
  await expect(status).toHaveAttribute('aria-pressed', 'false')
  await expect(orcaPage.locator('[data-forca-space-filtered]')).toHaveCount(0)
  await expect(treeChats.filter({ hasText: 'Write the invoice migration' })).toHaveCount(1)
  await expect(treeChats.filter({ hasText: 'Fix checkout tax rounding' })).toHaveCount(0)
  // Esc clears it too.
  await status.click()
  await expect(status).toHaveAttribute('aria-pressed', 'true')
  await orcaPage.keyboard.press('Escape')
  await expect(status).toHaveAttribute('aria-pressed', 'false')

  // Switching project resets it.
  await status.click()
  await expect(status).toHaveAttribute('aria-pressed', 'true')
  await square(orcaPage, ids.forca ?? '').click()
  await expect.poll(() => shownSpace(orcaPage)).toBe(ids.forca)
  expect(
    await orcaPage.evaluate(() => window.__forcaSpaces?.store.getState().chatFilter ?? null)
  ).toBeNull()
  // Nothing to show: a one-line note with Clear.
  await orcaPage.evaluate(
    (space) => window.__forcaSpaces?.store.setState({ chatFilter: { space, kind: 'done' } }),
    ids.forca ?? ''
  )
  const empty = orcaPage.locator('[data-forca-space-filter-empty]')
  await expect(empty).toContainText('No finished chats today.')
  await empty.getByRole('button', { name: 'Clear' }).click()
  await expect(empty).toHaveCount(0)

  // A busy project the dock does not show (scrolled out of a full dock) raises the All badge,
  // and sits in the sheet's Recent & busy row.
  await orcaPage.evaluate(
    (docked) => window.__forcaSpaces?.store.setState({ docked }),
    [first, ids.listio, ids.deqo, ids.vauly, ids.lab, ids.ideas, ids.storyjamas].map(
      (id) => id ?? ''
    )
  )
  await expect.poll(() => dockOrder(orcaPage)).toContain(ids.forca)
  const allButton = orcaPage.locator('[data-forca-space-all-button]')
  await expect(allButton.locator('[data-forca-space-all-working="1"]')).toBeVisible()
  await expect(allButton).toHaveAttribute(
    'title',
    '1 agent working in projects not shown in the dock'
  )
  await orcaPage.mouse.move(600, 300)
  await orcaPage
    .locator('[data-forca-space-dock]')
    .screenshot({ path: '/tmp/forca-dock-badges.png' })
  await allButton.click()
  await expect(
    orcaPage.locator(
      `[data-forca-space-sheet-section="recent"] [data-forca-space-sheet-card="${ids.forca}"]`
    )
  ).toBeVisible()
  await orcaPage.keyboard.press('Escape')
})
