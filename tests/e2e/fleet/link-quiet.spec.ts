import { createServer, type Server } from 'node:http'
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

// Forca fork only (fleet/plans/link-routing.md, step 6): with "Land quietly" on, a link for
// another space opens there without leaving your screen, and that space's dock square counts it
// (or its All-sheet card and the All button, when the dock does not show it).
// With unsure links set to the Unsorted list, they wait in the sidebar instead of opening.

function shownChip(page: Page): Locator {
  return page
    .locator(
      '[data-sonner-toast]:not([data-removed="true"]) [data-testid="fleet-link-landing-chip"]'
    )
    .first()
}

function servePage(): Promise<{ server: Server; url: string }> {
  const server = createServer((_request, response) => {
    response.writeHead(200, { 'content-type': 'text/html' })
    response.end('<!doctype html><title>Unsure page</title><p>unsure</p>')
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, url: `http://127.0.0.1:${port}/notes` })
    })
  })
}

test('links land quietly with a count on the dock, and unsure links wait in Unsorted', async ({
  electronApp,
  orcaPage
}, testInfo) => {
  await waitForSessionReady(orcaPage)
  const home = await waitForActiveWorktree(orcaPage)
  const repoId = await makeSecondProject(orcaPage, 'quietly')
  const firstWorktreeOf = (id: string): Promise<string | null> =>
    orcaPage.evaluate(
      (repo) => window.__store?.getState().worktreesByRepo[repo]?.[0]?.id ?? null,
      id
    )
  await expect.poll(() => firstWorktreeOf(repoId)).not.toBeNull()
  const other = (await firstWorktreeOf(repoId)) ?? ''
  const { server, url } = await servePage()
  const sendLink = (link: string) =>
    electronApp.evaluate(({ app }, target) => {
      app.emit('open-url', { preventDefault: () => undefined }, target)
    }, link)
  const hasTab = async (worktreeId: string, address: string) =>
    (await getBrowserTabs(orcaPage, worktreeId)).some((tab) => tab.url === address)
  const linkDot = orcaPage.locator('[data-forca-space-dock-square] [data-forca-space-links]')

  try {
    // The space sidebar, with its dock.
    await turnSpacesOn(orcaPage)
    // Settings › Links: land quietly, and unsure links go to the Unsorted list.
    await switchToWorktree(orcaPage, home)
    await orcaPage.evaluate(() => {
      const state = window.__store?.getState()
      state?.openSettingsTarget({ pane: 'appearance', repoId: null })
      state?.openSettingsPage()
    })
    await orcaPage
      .locator('[data-settings-sidebar]')
      .getByRole('button', { name: 'Links', exact: true })
      .click()
    await orcaPage.getByRole('switch', { name: 'Land quietly' }).click()
    await orcaPage.getByRole('radio', { name: 'Unsorted list' }).click()
    await expect(orcaPage.getByRole('switch', { name: 'Land quietly' })).toBeChecked()
    await orcaPage.evaluate(() => window.__store?.getState().closeSettingsPage())
    await closeToasts(orcaPage)

    // 1. A link for the other project opens there, but the screen stays put.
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
                  canonicalKey: 'github.com/forca-e2e/quietly',
                  remoteName: 'origin',
                  remoteUrl: 'https://github.com/forca-e2e/quietly.git'
                }
              }
            : repo
        )
      })
    }, repoId)
    const repoLink = 'https://github.com/forca-e2e/quietly'
    await sendLink(repoLink)
    await expect.poll(() => hasTab(other, repoLink)).toBe(true)
    expect(await getActiveWorktreeId(orcaPage)).toBe(home)
    const chip = shownChip(orcaPage)
    await expect(chip).toContainText('Sent to')
    await expect(linkDot).toHaveAttribute('data-forca-space-links', '1')
    await orcaPage.screenshot({ path: testInfo.outputPath('quiet-landing.png') })

    // A click on the dock square opens the link, and the count goes.
    await closeToasts(orcaPage)
    await linkDot.locator('xpath=..').click()
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(other)
    await expect(linkDot).toHaveCount(0)

    // 2. An unsure link waits in Unsorted: nothing opens.
    await switchToWorktree(orcaPage, home)
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(home)
    const unsure = `${url}?first`
    await sendLink(unsure)
    const rows = orcaPage.getByTestId('fleet-unsorted-link')
    await expect(rows).toHaveCount(1)
    await expect(rows.first()).toContainText('127.0.0.1')
    expect(await hasTab(home, unsure)).toBe(false)
    // Nothing opened, so a chip says where the link went.
    const unsortedChip = orcaPage
      .locator(
        '[data-sonner-toast]:not([data-removed="true"]) [data-testid="fleet-link-unsorted-chip"]'
      )
      .first()
    await expect(unsortedChip).toContainText('Kept in Unsorted')
    await expect(unsortedChip).toContainText('127.0.0.1')
    // The toast stacks above the space dock, so the dock stays usable while it shows.
    const dockTop = (await orcaPage.locator('[data-forca-space-dock]').boundingBox())?.y ?? 0
    expect(dockTop).toBeGreaterThan(0)
    await expect
      .poll(async () => {
        const box = await unsortedChip
          .locator('xpath=ancestor::*[@data-sonner-toast][1]')
          .boundingBox()
        return box ? box.y + box.height : Number.POSITIVE_INFINITY
      })
      .toBeLessThanOrEqual(dockTop)
    await orcaPage.screenshot({ path: testInfo.outputPath('unsorted-list.png') })
    // The Links page lists it under "Needs you" too.
    await orcaPage.evaluate(() => window.__store?.getState().openLinksPage())
    const needsYou = orcaPage.locator(
      '[data-testid="fleet-links-section"][data-section="needs-you"]'
    )
    await expect(needsYou.getByTestId('fleet-unsorted-link')).toContainText('127.0.0.1')
    await orcaPage.evaluate(() => window.__store?.getState().closeLinksPage())

    // A click opens it where you are.
    await rows
      .first()
      .getByRole('button', { name: /127\.0\.0\.1/ })
      .click()
    await expect.poll(() => hasTab(home, unsure)).toBe(true)
    await expect(rows).toHaveCount(0)

    // Move sends one to a workspace you pick: quietly, so the dock counts it.
    await closeToasts(orcaPage)
    const second = `${url}?second`
    await sendLink(second)
    await expect(rows).toHaveCount(1)
    await rows.first().hover()
    await rows.first().getByRole('button', { name: 'Move to a workspace' }).click()
    await orcaPage
      .getByTestId('fleet-link-move-picker')
      .getByRole('option', { name: /quietly/ })
      .first()
      .click()
    await expect.poll(() => hasTab(other, second)).toBe(true)
    expect(await getActiveWorktreeId(orcaPage)).toBe(home)
    await expect(linkDot).toHaveAttribute('data-forca-space-links', '1')
    await expect(rows).toHaveCount(0)

    // Remove drops a link without opening it.
    const third = `${url}?third`
    await sendLink(third)
    await expect(rows).toHaveCount(1)
    await rows.first().hover()
    await rows.first().getByRole('button', { name: 'Remove' }).click()
    await expect(orcaPage.getByTestId('fleet-unsorted-links')).toHaveCount(0)
    expect(await hasTab(home, third)).toBe(false)

    // The chip's Open here opens it where you are and takes it off the list.
    const fourth = `${url}?fourth`
    await sendLink(fourth)
    await expect(rows).toHaveCount(1)
    await unsortedChip.getByRole('button', { name: 'Open here' }).click()
    await expect.poll(() => hasTab(home, fourth)).toBe(true)
    await expect(orcaPage.getByTestId('fleet-unsorted-links')).toHaveCount(0)

    // 3. A space not on the dock: its card in the All sheet shows the count, and the All button
    // adds it up. Opening the card goes to the link.
    const allButton = orcaPage.locator('[data-forca-space-all-button]')
    await allButton.click()
    const card = orcaPage.locator('[data-forca-space-sheet-card]', { hasText: 'quietly' }).first()
    await expect(card.locator('[data-forca-space-links]')).toHaveAttribute(
      'data-forca-space-links',
      '1'
    )
    const spaceId = (await card.getAttribute('data-forca-space-sheet-card')) ?? ''
    const pin = orcaPage.locator(`[data-forca-space-sheet-pin="${spaceId}"]`).first()
    await card.hover()
    await pin.click()
    await expect(pin).toHaveAttribute('aria-pressed', 'false')
    await orcaPage.keyboard.press('Escape')
    await expect(orcaPage.locator(`[data-forca-space-dock-square="${spaceId}"]`)).toHaveCount(0)
    await expect(allButton.locator('[data-forca-space-all-links]')).toHaveAttribute(
      'data-forca-space-all-links',
      '1'
    )
    await expect(allButton).toHaveAttribute('aria-label', /1 new link in projects not shown/)
    await orcaPage.screenshot({ path: testInfo.outputPath('all-button-links.png') })
    await allButton.click()
    await card.click()
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(other)
    await expect(allButton.locator('[data-forca-space-all-links]')).toHaveCount(0)
  } finally {
    server.close()
  }
})
