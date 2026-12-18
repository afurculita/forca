import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import {
  getActiveWorktreeId,
  getBrowserTabs,
  switchToWorktree,
  waitForActiveWorktree,
  waitForSessionReady
} from '../desktop/renderer-probes/store'
import { closeToasts, makeSecondProject, turnSpacesOn } from './spaces-e2e-setup'

// Forca fork only (fleet/plans/link-routing-next.md, step 1): each landing is recorded, so a
// page's sidebar menu can say why it opened there long after the chip went, with Move and Undo.

function shownChip(page: Page): Locator {
  return page
    .locator(
      '[data-sonner-toast]:not([data-removed="true"]) [data-testid="fleet-link-landing-chip"]'
    )
    .first()
}

test('a page a link opened says why it is there, and can still be moved or undone', async ({
  electronApp,
  orcaPage
}, testInfo) => {
  await waitForSessionReady(orcaPage)
  const home = await waitForActiveWorktree(orcaPage)
  const repoId = await makeSecondProject(orcaPage, 'whyhere')
  const firstWorktreeOf = (id: string): Promise<string | null> =>
    orcaPage.evaluate(
      (repo) => window.__store?.getState().worktreesByRepo[repo]?.[0]?.id ?? null,
      id
    )
  await expect.poll(() => firstWorktreeOf(repoId)).not.toBeNull()
  const other = (await firstWorktreeOf(repoId)) ?? ''
  const sendLink = (link: string) =>
    electronApp.evaluate(({ app }, target) => {
      app.emit('open-url', { preventDefault: () => undefined }, target)
    }, link)
  const tabOf = async (worktreeId: string, address: string) =>
    (await getBrowserTabs(orcaPage, worktreeId)).find((tab) => tab.url === address) ?? null
  const rowMenu = async (worktreeId: string, browserTabId: string) => {
    const rowId = await orcaPage.evaluate(
      ({ worktreeId, browserTabId }) =>
        window.__store
          ?.getState()
          .unifiedTabsByWorktree[worktreeId]?.find((tab) => tab.entityId === browserTabId)?.id ??
        null,
      { worktreeId, browserTabId }
    )
    await orcaPage.locator(`[data-forca-workspace-open-tab="${rowId}"]`).click({ button: 'right' })
    return orcaPage.locator('[data-forca-tab-why-here]')
  }

  await turnSpacesOn(orcaPage)
  // The project's GitHub repo, so its links have a sure place. Set late: turning spaces on
  // reloads the repos.
  await orcaPage.evaluate((id) => {
    const store = window.__store
    store?.setState({
      repos: store.getState().repos.map((repo) =>
        repo.id === id
          ? {
              ...repo,
              gitRemoteIdentity: {
                canonicalKey: 'github.com/forca-e2e/whyhere',
                remoteName: 'origin',
                remoteUrl: 'https://github.com/forca-e2e/whyhere.git'
              }
            }
          : repo
      )
    })
  }, repoId)
  await switchToWorktree(orcaPage, home)
  await closeToasts(orcaPage)

  // 1. A link lands in the other workspace; its chip goes.
  const first = 'https://github.com/forca-e2e/whyhere/issues/1'
  await sendLink(first)
  await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(other)
  await expect.poll(async () => (await tabOf(other, first)) !== null).toBe(true)
  await closeToasts(orcaPage)

  // 2. Its sidebar menu says why it is here, in a chip that stays until closed.
  const firstTab = (await tabOf(other, first))?.id ?? ''
  const why = await rowMenu(other, firstTab)
  await expect(why).toBeVisible()
  await why.click()
  const chip = shownChip(orcaPage)
  await expect(chip).toContainText('Opened in')
  await expect(chip).toContainText('A link to forca-e2e/whyhere')
  await expect(chip.getByTestId('fleet-link-landing-when')).toContainText(/just now|ago/)
  // Past the toast's slide-in, so the picture shows the whole chip.
  await chip.evaluate((element) =>
    Promise.all(
      (element.closest('[data-sonner-toast]') ?? element)
        .getAnimations({ subtree: true })
        .map((animation) => animation.finished)
    )
  )
  await orcaPage.screenshot({ path: testInfo.outputPath('why-here.png') })
  // It stays until closed, so it brings its own close button (a landing chip has none).
  await expect(chip.getByTestId('fleet-link-landing-close')).toBeVisible()

  // 3. Move still works from it: back to the first workspace.
  await chip.getByRole('button', { name: 'Move' }).click()
  const picker = orcaPage.getByTestId('fleet-link-move-picker')
  // A search with no match says so; clearing it brings "Back to …" again.
  const find = picker.getByPlaceholder('Find a space or workspace…')
  await find.fill('zzz-no-such-place')
  await expect(picker).toContainText('No space or workspace matches')
  await find.fill('')
  await picker.getByRole('option', { name: /^Back to / }).click()
  await expect.poll(async () => (await tabOf(home, first)) !== null).toBe(true)
  await expect.poll(async () => (await tabOf(other, first)) === null).toBe(true)

  // 4. Undo from the menu closes a page you have not used.
  await switchToWorktree(orcaPage, home)
  await closeToasts(orcaPage)
  const second = 'https://github.com/forca-e2e/whyhere/issues/2'
  await sendLink(second)
  await expect.poll(async () => (await tabOf(other, second)) !== null).toBe(true)
  await closeToasts(orcaPage)
  const secondTab = (await tabOf(other, second))?.id ?? ''
  await (await rowMenu(other, secondTab)).click()
  await shownChip(orcaPage).getByRole('button', { name: 'Undo' }).click()
  await expect.poll(async () => (await tabOf(other, second)) === null).toBe(true)

  // 5. Close puts the chip away and leaves the page where it is.
  const third = 'https://github.com/forca-e2e/whyhere/issues/3'
  await sendLink(third)
  await expect.poll(async () => (await tabOf(other, third)) !== null).toBe(true)
  await closeToasts(orcaPage)
  await (await rowMenu(other, (await tabOf(other, third))?.id ?? '')).click()
  await shownChip(orcaPage).getByTestId('fleet-link-landing-close').click()
  await expect(shownChip(orcaPage)).toHaveCount(0)
  expect(await tabOf(other, third)).not.toBeNull()
  // A page you used since it landed keeps Undo away (link-log.test.ts).
})
