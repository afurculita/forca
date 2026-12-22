import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { turnSpacesOn } from './spaces-e2e-setup'

// Forca fork only (fleet/plans/sidebar-commands.md): quick commands live at the foot of the left
// sidebar. The run bar runs the last one, the sheet lists them all, and a running or failed run
// gets a card that follows the shell's exit code.

async function seedCommands(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await window.__store?.getState().updateSettings({
      terminalQuickCommands: [
        {
          id: 'e2e-pass',
          label: 'Say hello',
          command: 'echo hello-from-sidebar',
          appendEnter: true,
          scope: { type: 'global' }
        },
        {
          id: 'e2e-fail',
          label: 'Break build',
          command: 'echo broken-build-output; false',
          appendEnter: true,
          scope: { type: 'global' }
        },
        {
          id: 'e2e-serve',
          label: 'Dev server',
          command: 'echo "  Local:   http://localhost:5199/"; sleep 120',
          appendEnter: true,
          scope: { type: 'global' }
        }
      ]
    })
  })
}

async function runFromSheet(page: Page, label: string): Promise<void> {
  await page.getByRole('button', { name: 'All quick commands' }).click()
  const sheet = page.locator('[data-forca-sidebar-command-sheet]')
  await expect(sheet).toBeVisible()
  await sheet.getByRole('textbox').fill(label)
  await page.keyboard.press('Enter')
  await expect(sheet).toBeHidden()
}

test('sidebar commands: run from the sheet, cards follow the exit code', async ({ orcaPage }) => {
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)
  await turnSpacesOn(orcaPage)
  await seedCommands(orcaPage)

  const commands = orcaPage.locator('[data-forca-sidebar-commands]')
  await expect(commands).toBeVisible()
  // The tab bar no longer has its own run button.
  await expect(orcaPage.getByRole('button', { name: /^Run quick command/ })).toHaveCount(0)

  // A failing command gets a failed card with the exit code and the agent hand-off.
  await runFromSheet(orcaPage, 'Break')
  const failed = commands.locator('[data-forca-sidebar-run-card="failed"]')
  await expect(failed).toBeVisible({ timeout: 30_000 })
  await expect(failed).toContainText('Break build')
  await expect(failed).toContainText('exit 1')
  // A row's actions show on hover.
  await failed.hover()
  await expect(failed.getByRole('button', { name: 'Ask agent to fix' })).toBeVisible()

  // A passing command leaves no card; the run bar now shows it with a check.
  await runFromSheet(orcaPage, 'hello')
  const bar = commands.getByRole('button', { name: 'Run Say hello' })
  await expect(bar).toBeVisible()
  await expect(commands.locator('[data-forca-sidebar-run-card]')).toHaveCount(1)

  // A dev server stays running, shows its address, and stops on Stop.
  await runFromSheet(orcaPage, 'Dev')
  const running = commands.locator('[data-forca-sidebar-run-card="running"]')
  await expect(running).toBeVisible({ timeout: 30_000 })
  await expect(running.getByRole('button', { name: 'Open :5199' })).toBeVisible({
    timeout: 15_000
  })
  await running.hover()
  await running.getByRole('button', { name: 'Stop' }).click()
  await expect(running).toBeHidden({ timeout: 15_000 })

  // Dismissing the failed card hides it.
  await failed.hover()
  await failed.getByRole('button', { name: 'Hide this card' }).click()
  await expect(commands.locator('[data-forca-sidebar-run-card]')).toHaveCount(0)

  // A command marked as a dev app starts from the sheet's "Start dev apps" button.
  await orcaPage.getByRole('button', { name: 'All quick commands' }).click()
  const sheet = orcaPage.locator('[data-forca-sidebar-command-sheet]')
  await expect(sheet).toBeVisible()
  await sheet.getByRole('textbox').fill('Dev')
  await sheet.getByRole('button', { name: /^Mark as a dev app/ }).click()
  await expect(sheet.getByRole('button', { name: 'Remove from dev apps' })).toBeVisible()
  await sheet.getByRole('textbox').fill('')
  await sheet.getByRole('button', { name: 'Start dev apps (1)' }).click()
  await expect(sheet).toBeHidden()
  await expect(running).toBeVisible({ timeout: 30_000 })
  await expect(running).toContainText('Dev server')
  await running.hover()
  await running.getByRole('button', { name: 'Stop' }).click()
  await expect(running).toBeHidden({ timeout: 15_000 })
})
