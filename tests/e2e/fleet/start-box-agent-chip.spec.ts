import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { turnSpacesOn } from './spaces-e2e-setup'

// Forca fork only (fleet/plans/start-box-results.md, step 4): the agent chip under the Start box
// shows and sets the same default agent as Settings. Two fake agents are on PATH: `claude`
// (claude-prompts-stub.cjs) and a bare `codex`.

const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-start-box-chip-'))
const claudePath = path.join(stubRoot, 'claude')
writeFileSync(
  claudePath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'claude-prompts-stub.cjs')
  )} ${JSON.stringify(path.join(stubRoot, 'claude-stub.jsonl'))} "$@"\n`
)
chmodSync(claudePath, 0o755)
const codexPath = path.join(stubRoot, 'codex')
writeFileSync(codexPath, '#!/bin/sh\necho "codex-cli 0.0.0"\n')
chmodSync(codexPath, 0o755)

test.use({ orcaAppExtraEnv: { PATH: `${stubRoot}${path.delimiter}${process.env.PATH ?? ''}` } })

const T = { timeout: 15_000 }

test('start box agent chip: shows the Settings default agent, and a pick changes it', async ({
  orcaPage
}) => {
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)
  await turnSpacesOn(orcaPage)
  await orcaPage.evaluate(async () => {
    ;(
      window as unknown as { __forcaStartBox: { setOwnList: (on: boolean) => void } }
    ).__forcaStartBox.setOwnList(true)
    await window.__store!.getState().updateSettings({ defaultTuiAgent: 'claude' })
  })
  const savedDefault = () =>
    orcaPage.evaluate(() => window.__store!.getState().settings?.defaultTuiAgent ?? null)

  const box = orcaPage.getByTestId('sidebar-start-box')
  const list = orcaPage.getByTestId('start-box-list')
  const field = list.getByRole('combobox')
  const chip = list.getByTestId('start-box-agent-chip')
  const menu = orcaPage.getByTestId('start-box-agent-menu')

  // The chip shows the default agent under the empty box.
  await box.click()
  await expect(field).toBeFocused(T)
  await expect(chip).toHaveAttribute('data-agent', 'claude', T)

  // Its menu lists both agents; Esc closes only the menu and the cursor goes back to the box.
  await chip.click()
  await expect(menu.getByRole('menuitemradio', { name: 'Codex' })).toBeVisible(T)
  await expect(menu.getByRole('menuitemradio', { name: 'Claude' })).toHaveAttribute(
    'aria-checked',
    'true'
  )
  await orcaPage.keyboard.press('Escape')
  await expect(menu).toHaveCount(0, T)
  await expect(box).toHaveAttribute('aria-expanded', 'true')
  await expect(field).toBeFocused(T)

  // Picking Codex makes it the default agent in Settings; the box stays open.
  await chip.click()
  await menu.getByRole('menuitemradio', { name: 'Codex' }).click()
  await expect.poll(savedDefault, T).toBe('codex')
  await expect(chip).toHaveAttribute('data-agent', 'codex', T)
  await expect(box).toHaveAttribute('aria-expanded', 'true')
  await expect(field).toBeFocused(T)
  // Typed text: the chip stays, and the first "Ask" row asks Codex.
  await orcaPage.keyboard.type('fix the cookie path')
  await expect(list.getByText(/^Ask /).first()).toHaveText(/^Ask Codex/, T)
  await expect(chip).toBeVisible()
  if (process.env.START_BOX_CHIP_SHOT) {
    await chip.click()
    await expect(menu).toBeVisible(T)
    // Let the menu finish fading in.
    await orcaPage.waitForTimeout(400)
    await orcaPage.screenshot({
      path: process.env.START_BOX_CHIP_SHOT,
      clip: { x: 0, y: 280, width: 560, height: 520 }
    })
    await orcaPage.keyboard.press('Escape')
  }
})
