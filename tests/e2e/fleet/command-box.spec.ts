import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { turnSpacesOn } from './spaces-e2e-setup'

// Forca fork only (fleet/plans/command-box.md, step 3): the chat's own input is the Start box's
// text field. Its text drives the list under it; ↑↓, Enter and Esc work the list; an "Ask" row
// sends the input's whole message, lines and all. A fake `claude` (claude-prompts-stub.cjs)
// logs how it was started, so the test reads the first prompt it got.

const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-command-box-'))
const stubLog = path.join(stubRoot, 'claude-stub.jsonl')
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'claude-prompts-stub.cjs')
  )} ${JSON.stringify(stubLog)} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

test.use({ orcaAppExtraEnv: { PATH: `${stubRoot}${path.delimiter}${process.env.PATH ?? ''}` } })

const T = { timeout: 15_000 }

/** The first prompts the fake `claude` was started with (the text after `--`). */
function startedPrompts(): string[] {
  if (!existsSync(stubLog)) {
    return []
  }
  return readFileSync(stubLog, 'utf8')
    .split('\n')
    .filter(Boolean)
    .flatMap((line) => {
      const args = (JSON.parse(line) as { args?: string[] }).args ?? []
      const dashes = args.indexOf('--')
      return dashes !== -1 && args[dashes + 1] ? [args[dashes + 1]] : []
    })
}

test('command box: the chat input is the Start box field and sends a many-line message', async ({
  orcaPage
}) => {
  test.setTimeout(150_000)
  await waitForSessionReady(orcaPage)
  await turnSpacesOn(orcaPage)
  await orcaPage.evaluate(() => {
    const forca = window as unknown as {
      __forcaStartBox: { setOwnList: (on: boolean) => void }
      __forcaCommandBox: { setOn: (on: boolean) => void }
    }
    forca.__forcaStartBox.setOwnList(true)
    forca.__forcaCommandBox.setOn(true)
  })

  const box = orcaPage.getByTestId('sidebar-start-box')
  const list = orcaPage.getByTestId('start-box-list')
  const composer = list.getByTestId('command-box-composer')
  const input = composer.locator('[contenteditable="true"]').first()
  const field = list.getByRole('combobox')
  const results = list.locator('#tab-create-entry-results')

  // The box opens with the chat input focused; the plain search field stays out of sight.
  await box.click()
  await expect(input).toBeFocused(T)
  await expect(list.getByTestId('command-box-sigils')).toBeVisible(T)

  // Its text reaches the list: `!` offers to run the command.
  await orcaPage.keyboard.type('!echo hi')
  await expect(field).toHaveValue('!echo hi', T)
  await expect(results.getByText('Run “echo hi”')).toBeVisible(T)
  if (process.env.COMMAND_BOX_SHOT) {
    await orcaPage.screenshot({ path: process.env.COMMAND_BOX_SHOT })
  }

  // Esc clears the text and keeps the box open; Esc on the empty box closes it.
  await orcaPage.keyboard.press('Escape')
  await expect(field).toHaveValue('', T)
  await expect(composer).toBeVisible()
  await expect(input).toBeFocused(T)
  await orcaPage.keyboard.press('Escape')
  await expect(list).toHaveCount(0, T)
  await expect(box).toHaveAttribute('aria-expanded', 'false')

  // ↓ moves in the list, not in the input.
  await box.click()
  await expect(input).toBeFocused(T)
  await orcaPage.keyboard.type('fix the cookie path')
  const ask = results.getByRole('option').filter({ hasText: /^Ask Claude/ })
  await expect(ask.first()).toBeVisible(T)
  const firstOption = results.getByRole('option').first()
  await expect(firstOption).toHaveAttribute('aria-selected', 'true', T)
  await orcaPage.keyboard.press('ArrowDown')
  await expect(firstOption).toHaveAttribute('aria-selected', 'false', T)
  await orcaPage.keyboard.press('ArrowUp')
  await expect(firstOption).toHaveAttribute('aria-selected', 'true', T)

  // While writing a message ⇧Enter adds a line; Enter on "Ask Claude" sends both lines.
  await orcaPage.keyboard.press('Shift+Enter')
  await orcaPage.keyboard.type('and the domain too')
  await expect(input).toContainText('and the domain too')
  const tabs = () =>
    orcaPage.evaluate(() => {
      const state = window.__store!.getState()
      return (state.unifiedTabsByWorktree[state.activeWorktreeId ?? ''] ?? []).length
    })
  const before = await tabs()
  await expect(ask.first()).toBeVisible(T)
  await orcaPage.keyboard.press('Enter')
  await expect.poll(tabs, T).toBe(before + 1)
  await expect(list).toHaveCount(0, T)
  // Claude starts with both lines, as the plain box's "Ask Claude" starts it with one.
  await expect.poll(startedPrompts, T).toContain('fix the cookie path\nand the domain too')

  // The sent message is gone from the box.
  await box.click()
  await expect(input).toBeFocused(T)
  await expect(field).toHaveValue('')
})
