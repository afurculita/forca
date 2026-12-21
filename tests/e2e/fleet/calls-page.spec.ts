import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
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

const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-calls-stub-'))
const stubLog = path.join(stubRoot, 'claude-calls.jsonl')
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'calls-extract-stub.cjs')
  )} ${JSON.stringify(stubLog)} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

const VTT = `WEBVTT

1
00:00:01.000 --> 00:00:03.000
<v Speaker 1>We drop Redis for the cache.</v>

2
00:00:04.000 --> 00:00:06.000
<v Speaker 2>Agreed. I will send the migration plan by Friday.</v>
`

test('calls page: import a transcript, name a speaker, pick an owner', async ({ orcaPage }) => {
  // Launches the whole app and imports through the real file picker.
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

test('calls page: pull out items, keep them and apply to the project', async ({ orcaPage }) => {
  // Launches the whole app, runs the stub extract, then creates a real Local task.
  test.setTimeout(150_000)
  await waitForSessionReady(orcaPage)
  await orcaPage.evaluate(async (claude) => {
    await window.__store!.getState().updateSettings({ agentCmdOverrides: { claude } })
  }, wrapperPath)
  const project = await orcaPage.evaluate(() => window.__store!.getState().repos[0]?.displayName)
  expect(project).toBeTruthy()
  const file = path.join(mkdtempSync(path.join(os.tmpdir(), 'calls-e2e-')), 'Cache sync e2e.vtt')
  writeFileSync(file, VTT)

  await orcaPage.evaluate(() => window.__store?.getState().openCallsPage())
  const page = orcaPage.getByTestId('fleet-calls-page')
  await page.locator('input[type="file"]').setInputFiles(file)
  const row = page.getByTestId('fleet-calls-list').getByRole('button', { name: /Cache sync e2e/ })
  await row.click()
  const detail = page.getByTestId('fleet-call-detail')
  await detail.getByTestId('fleet-call-owner').click()
  await orcaPage.getByRole('option', { name: project ?? '' }).click()

  await detail.getByRole('tab', { name: 'Items' }).click()
  await detail.getByRole('button', { name: 'Pull out items' }).click()
  const items = detail.getByTestId('fleet-call-items')
  await expect(items).toContainText('The team agreed to drop Redis', { timeout: 30_000 })
  await expect(items.getByTestId('fleet-call-item')).toHaveCount(3)
  const asked = JSON.parse(readFileSync(stubLog, 'utf8').trim().split('\n').at(-1) ?? '{}')
  expect(asked.args).toEqual(expect.arrayContaining(['--model', 'sonnet']))
  expect(asked.prompt).toContain('We drop Redis for the cache.')

  await items
    .getByTestId('fleet-call-item')
    .filter({ hasText: 'Who owns' })
    .getByRole('button', { name: 'Drop' })
    .click()
  await detail.getByRole('button', { name: 'Keep the rest' }).click()
  await expect(detail.getByTestId('fleet-call-apply')).toHaveText('Apply 2 kept')
  await shot(orcaPage, 'calls-items.png')
  await detail.getByTestId('fleet-call-apply').click()
  await expect(items).toContainText(/sent to [A-Z]+-\d+/, { timeout: 20_000 })
  await expect(items).toContainText('sent to decision file')
  await shot(orcaPage, 'calls-applied.png')

  // A moment link opens the transcript at that line.
  await items.getByRole('button', { name: '0:04' }).click()
  await expect(detail.locator('[data-start-ms="4000"]')).toHaveClass(/bg-accent/)
})
