import { mkdtempSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import {
  getBrowserTabs,
  switchToWorktree,
  waitForActiveWorktree,
  waitForSessionReady
} from '../desktop/renderer-probes/store'
import { closeToasts, makeSecondProject, turnSpacesOn } from './spaces-e2e-setup'

// Forca fork only (fleet/plans/link-routing-next.md, step 7): Arc's routes are offered once under
// "Needs you"; a space named in an unsure link's address is suggested; and a new rule that fits
// links waiting in Unsorted files them in its space, with Undo. Fails when an upstream change
// breaks the outside-link hook, the Links page or the toasts these use.

function servePage(): Promise<{ server: Server; url: string }> {
  const server = createServer((_request, response) => {
    response.writeHead(200, { 'content-type': 'text/html' })
    response.end('<!doctype html><title>Waiting page</title><p>waiting</p>')
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, url: `http://127.0.0.1:${port}` })
    })
  })
}

/** A made-up Arc folder with one route to a space named like the test project. */
function writeArcFolder(spaceName: string): string {
  const folder = mkdtempSync(path.join(tmpdir(), 'forca-arc-offer-'))
  writeFileSync(
    path.join(folder, 'StorableLinkRouting.json'),
    JSON.stringify({
      rules: [
        {
          id: 'docs',
          sourceComponents: [
            { id: 'docs-c', componentType: { urlMatch: { _0: { contains: {} }, _1: 'acme-docs' } } }
          ],
          destination: { space: { _0: { space: { _0: 'ARC-1' } } } }
        }
      ],
      version: 1
    })
  )
  writeFileSync(
    path.join(folder, 'StorableSidebar.json'),
    JSON.stringify({
      sidebarSyncState: {
        spaceModels: ['ARC-1', { value: { id: 'ARC-1', title: spaceName, containerIDs: [] } }]
      }
    })
  )
  return folder
}

test('Arc is offered once, names suggest a space, and a new rule files Unsorted links', async ({
  electronApp,
  orcaPage
}, testInfo) => {
  await waitForSessionReady(orcaPage)
  const home = await waitForActiveWorktree(orcaPage)
  const repoId = await makeSecondProject(orcaPage, 'acme')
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
  const page = orcaPage.getByTestId('fleet-links-page')
  const needsYou = page.locator('[data-testid="fleet-links-section"][data-section="needs-you"]')

  try {
    await turnSpacesOn(orcaPage)
    // 1. Arc is looked for once at start: point Forca at a made-up Arc and start again.
    const arcFolder = writeArcFolder('acme')
    await electronApp.evaluate((_electron, folder) => {
      process.env.FORCA_ARC_DATA_DIR = folder
    }, arcFolder)
    await orcaPage.evaluate(() => localStorage.removeItem('forca.link-arc-offer.v1'))
    await orcaPage.reload()
    await waitForSessionReady(orcaPage)
    await switchToWorktree(orcaPage, home)
    await orcaPage.evaluate(() => window.__store?.getState().openLinksPage())
    const offer = needsYou.getByTestId('fleet-arc-offer')
    await expect(offer).toContainText('Arc has 1 link route Forca can use')
    await orcaPage.screenshot({ path: testInfo.outputPath('arc-offer.png') })
    await offer.getByRole('button', { name: 'Import…' }).click()
    const dialog = orcaPage.getByTestId('fleet-arc-import')
    await dialog.getByRole('button', { name: 'Import 1 rule', exact: true }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByTestId('fleet-arc-offer')).toHaveCount(0)
    await orcaPage.evaluate(() => window.__store?.getState().closeLinksPage())

    // Unsure links wait in Unsorted.
    await orcaPage.evaluate(() => {
      const state = window.__store?.getState()
      state?.openSettingsTarget({ pane: 'appearance', repoId: null })
      state?.openSettingsPage()
    })
    await orcaPage
      .locator('[data-settings-sidebar]')
      .getByRole('button', { name: 'Links', exact: true })
      .click()
    await orcaPage.getByRole('radio', { name: 'Unsorted list' }).click()
    await orcaPage.evaluate(() => window.__store?.getState().closeSettingsPage())

    // 2. An address that names the acme space: Forca suggests it, and moves nothing.
    const named = `${url}/acme/roadmap`
    await sendLink(named)
    // The sidebar's list (the Links page lists them under "Needs you" too).
    const rows = orcaPage.getByTestId('fleet-unsorted-links').getByTestId('fleet-unsorted-link')
    await expect(rows).toHaveCount(1)
    const suggestion = rows.first().getByTestId('fleet-unsorted-suggestion')
    await expect(suggestion).toContainText('acme')
    await expect(suggestion).toHaveAttribute('title', 'Its name points to acme')
    expect(await hasTab(other, named)).toBe(false)

    // 3. A second unsure link, then a rule for the site: both file themselves in acme.
    const plain = `${url}/notes?x`
    await sendLink(plain)
    await expect(rows).toHaveCount(2)
    await closeToasts(orcaPage)
    await orcaPage.evaluate(() => window.__store?.getState().openLinksPage())
    const acme = page
      .getByTestId('fleet-links-section')
      .filter({ has: orcaPage.getByRole('button', { name: /^acme\s*\d*$/ }) })
    await acme.getByRole('textbox', { name: 'Rule text' }).fill('127.0.0.1')
    await acme.getByRole('button', { name: 'Add rule' }).click()
    const receipt = orcaPage
      .locator(
        '[data-sonner-toast]:not([data-removed="true"]) [data-testid="fleet-link-learned-chip"]'
      )
      .first()
    await expect(receipt).toHaveAttribute('data-kind', 'filed')
    await expect(receipt).toContainText('Filed 2 Unsorted links in acme')
    await expect.poll(() => hasTab(other, named)).toBe(true)
    await expect.poll(() => hasTab(other, plain)).toBe(true)
    await expect(rows).toHaveCount(0)
    await orcaPage.screenshot({ path: testInfo.outputPath('filed.png') })

    // Undo puts them back in Unsorted and closes the pages.
    await receipt.getByRole('button', { name: 'Undo' }).click()
    await expect(rows).toHaveCount(2)
    await expect.poll(() => hasTab(other, named)).toBe(false)
    await expect.poll(() => hasTab(other, plain)).toBe(false)
    await orcaPage.evaluate(() => window.__store?.getState().closeLinksPage())
  } finally {
    server.close()
  }
})
