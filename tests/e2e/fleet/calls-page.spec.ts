import { mkdtempSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only (fleet/plans/calls.md, phase 1): the Calls page takes in a transcript file,
// shows it, names its speakers and says which project (or You) it is about.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

async function shot(orca: Page, name: string): Promise<void> {
  if (SCREENSHOTS) {
    await orca.screenshot({ path: path.join(SCREENSHOTS, name) })
  }
}

const VTT = `WEBVTT

1
00:00:01.000 --> 00:00:03.000
<v Speaker 1>We drop Redis for the cache.</v>

2
00:00:04.000 --> 00:00:06.000
<v Speaker 2>Agreed. I will send the migration plan by Friday.</v>
`

test('calls page: import a transcript, name a speaker, pick an owner', async ({ orcaPage }) => {
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)
  const file = path.join(mkdtempSync(path.join(os.tmpdir(), 'calls-e2e-')), 'Weekly sync e2e.vtt')
  writeFileSync(file, VTT)

  await orcaPage.evaluate(() => window.__store?.getState().openCallsPage())
  const page = orcaPage.getByTestId('fleet-calls-page')
  await expect(page).toBeVisible()

  await page.locator('input[type="file"]').setInputFiles(file)
  const row = page.getByTestId('fleet-calls-list').getByRole('button', { name: /Weekly sync e2e/ })
  await expect(row).toBeVisible({ timeout: 15_000 })
  await row.click()

  const detail = page.getByTestId('fleet-call-detail')
  await expect(detail.getByTestId('fleet-call-transcript')).toContainText(
    'We drop Redis for the cache.'
  )

  const name = detail.getByPlaceholder('Real name').first()
  await name.fill('Katrina')
  await name.press('Enter')
  await expect(detail.getByTestId('fleet-call-transcript')).toContainText('Katrina')

  await detail.getByTestId('fleet-call-owner').click()
  await orcaPage.getByRole('option', { name: 'You (not a project)' }).click()
  await expect(detail.getByTestId('fleet-call-owner')).toContainText('You (not a project)')
  await expect(row).toContainText('You')
  await shot(orcaPage, 'calls-page.png')
})
