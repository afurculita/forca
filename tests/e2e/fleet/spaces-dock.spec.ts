import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { activeRepo, makeSecondProject, shownSpace, turnSpacesOn } from './spaces-e2e-helpers'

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
  await orcaPage.mouse.up()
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
  await orcaPage.mouse.up()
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
  await orcaPage.mouse.up()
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
  await orcaPage.mouse.up()
  await expect(sheet).not.toHaveAttribute('data-dragging', 'true')
  await expect
    .poll(() => dockOrder(orcaPage))
    .toEqual([ids.lab, ids.vauly, ids.ideas, first, ids.listio])
  await orcaPage.keyboard.press('Escape')
  await expect(sheet).toHaveCount(0)
})
