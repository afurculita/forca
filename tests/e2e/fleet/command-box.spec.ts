import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { ensureTerminalVisible, waitForSessionReady } from '../desktop/renderer-probes/store'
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

/** Every argument list the fake `claude` was started with. */
function startedArgs(): string[][] {
  if (!existsSync(stubLog)) {
    return []
  }
  return readFileSync(stubLog, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => (JSON.parse(line) as { args?: string[] }).args ?? [])
}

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

test('command box: a message carries the terminal output, asks in this room, or goes to a chat', async ({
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

  // The terminal on screen prints a line the agent should see.
  await ensureTerminalVisible(orcaPage)
  const terminal = orcaPage.locator('.xterm').first()
  await expect(terminal).toBeVisible(T)
  await terminal.click()
  await orcaPage.keyboard.type('echo forca-ctx-$((40+2))')
  await orcaPage.keyboard.press('Enter')

  const box = orcaPage.getByTestId('sidebar-start-box')
  const list = orcaPage.getByTestId('start-box-list')
  const input = list.getByTestId('command-box-composer').locator('[contenteditable="true"]').first()
  const results = list.locator('#tab-create-entry-results')
  const pill = list.getByTestId('command-box-context')

  // A short word is a search: no pill. A message gets the terminal's output as a pill.
  await box.click()
  await expect(input).toBeFocused(T)
  await orcaPage.keyboard.type('fix')
  await expect(results.getByRole('option').first()).toBeVisible(T)
  await expect(pill).toHaveCount(0)
  await orcaPage.keyboard.type(' the failing echo please')
  await expect(pill).toBeVisible(T)
  await expect(pill).toContainText('Output of')

  // "Ask in this room" offers a new chat for the terminal on screen, after the Ask rows.
  const options = results.getByRole('option')
  // The agents load a moment after the box opens.
  await expect(options.filter({ hasText: /^Ask Claude/ }).first()).toBeVisible(T)
  await expect(options.filter({ hasText: 'Ask in this room' })).toBeVisible(T)
  const labels = await options.allInnerTexts()
  const askAt = labels.findIndex((text) => text.startsWith('Ask Claude'))
  const roomAt = labels.findIndex((text) => text.startsWith('Ask in this room'))
  expect(askAt).toBeGreaterThanOrEqual(0)
  expect(roomAt).toBeGreaterThan(askAt)

  // × leaves the output out; the pill stays gone while the message is written.
  await pill.getByRole('button').click()
  await expect(pill).toHaveCount(0)
  await expect(input).toBeFocused(T)
  await orcaPage.keyboard.type(' now')
  await expect(pill).toHaveCount(0)

  // A new message gets it again; "Ask Claude" sends it with the output under the text.
  await orcaPage.keyboard.press('Escape')
  await expect(input).toBeFocused(T)
  await orcaPage.keyboard.type('why does the echo print that?')
  await expect(pill).toBeVisible(T)
  const tabs = () =>
    orcaPage.evaluate(() => {
      const state = window.__store!.getState()
      return (state.unifiedTabsByWorktree[state.activeWorktreeId ?? ''] ?? []).map((tab) => ({
        id: tab.id,
        label: tab.label
      }))
    })
  const before = await tabs()
  await expect(options.first()).toContainText('Ask Claude', T)
  await orcaPage.keyboard.press('Enter')
  await expect.poll(async () => (await tabs()).length, T).toBe(before.length + 1)
  await expect(list).toHaveCount(0, T)
  await expect
    .poll(() => startedPrompts().find((prompt) => prompt.startsWith('why does the echo')) ?? '', T)
    .toContain('Last output of the terminal')
  expect(startedPrompts().find((prompt) => prompt.startsWith('why does the echo'))).toContain(
    'forca-ctx-42'
  )

  // The new chat can be @-mentioned: "Send to" it shows under the "Ask" rows, so Enter still
  // starts a new chat; only picking "Send to" puts the message into the chat that exists.
  const chat = (await tabs()).find((tab) => !before.some((old) => old.id === tab.id))!
  // Back on the terminal first, so sending shows the chat.
  await orcaPage.evaluate((tabId) => {
    const state = window.__store!.getState()
    state.activateTab(tabId, { worktreeId: state.activeWorktreeId ?? undefined })
  }, before[0].id)
  await box.click()
  await expect(input).toBeFocused(T)
  // `@` lists the open chats; Enter picks the one named.
  await orcaPage.keyboard.type(`@${chat.label}`)
  await expect(
    orcaPage.locator('[data-focus-behavior="composer-suggestions"]').getByText(chat.label).first()
  ).toBeVisible(T)
  await orcaPage.keyboard.press('Enter')
  await expect(input).toContainText(`@${chat.label}`)
  await orcaPage.keyboard.type('also check the logs')
  await expect(options.first()).toContainText('Ask Claude', T)
  const sendTo = options.filter({ hasText: `Send to ${chat.label}` })
  await expect(sendTo).toBeVisible(T)
  // Picking it sends to that chat. The fake `claude` never reports a running agent, so the chat
  // can't take it here: a notice names the chat, and the message stays in the box.
  await sendTo.click()
  await expect(orcaPage.getByText(`${chat.label} can’t take a message right now`)).toBeVisible(T)
  await expect(input).toContainText('also check the logs')
  await expect(list).toBeVisible()

  // ⌘J pops the same box out wide over the page: same text, same pill, same rows, focus kept.
  const narrowWidth = (await list.boundingBox())!.width
  await orcaPage.keyboard.press('Meta+J')
  await expect(list).toHaveAttribute('data-wide', '', T)
  expect((await list.boundingBox())!.width).toBeGreaterThan(narrowWidth + 100)
  await expect(input).toBeFocused()
  await expect(input).toContainText('also check the logs')
  await expect(list.getByTestId('command-box-context')).toBeVisible()
  await expect(options.filter({ hasText: `Send to ${chat.label}` })).toBeVisible()
  if (process.env.COMMAND_BOX_WIDE_SHOT) {
    await orcaPage.screenshot({ path: process.env.COMMAND_BOX_WIDE_SHOT })
  }
  // It is drawn on top of the page under it, and the upstream ⌘J palette stays shut.
  expect(
    await list.evaluate((card) => {
      const rect = card.getBoundingClientRect()
      return card.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.top + 12))
    })
  ).toBe(true)
  expect(await orcaPage.evaluate(() => window.__store!.getState().activeModal)).not.toBe(
    'worktree-palette'
  )
  // Esc puts it back in the sidebar with the text kept. ⌘J and ⌘T make the same round trip.
  await orcaPage.keyboard.press('Escape')
  await expect(list).not.toHaveAttribute('data-wide', '', T)
  await expect(input).toContainText('also check the logs')
  await orcaPage.keyboard.press('Meta+J')
  await expect(list).toHaveAttribute('data-wide', '', T)
  await orcaPage.keyboard.press('Meta+T')
  await expect(list).not.toHaveAttribute('data-wide', '', T)
  await expect(list).toBeVisible()
  await expect(input).toContainText('also check the logs')
})

test('command box: units in =, the grey suggestion, and "Solved before" from memory', async ({
  orcaPage
}) => {
  test.setTimeout(150_000)
  await waitForSessionReady(orcaPage)
  await turnSpacesOn(orcaPage)
  // The command box is on by default now: this test turns no switch on. A message sent before,
  // and a lesson in memory (this run's own home folder, not the person's).
  await orcaPage.evaluate(async () => {
    window.localStorage.setItem(
      'forca.commandBox.history.v1',
      JSON.stringify(['fix the failing link-routing e2e test'])
    )
    await window.api.runtime.call({
      method: 'memory.add',
      params: {
        scope: 'you',
        kind: 'lesson',
        fact: 'Lesson: the widget build fails when its cache folder is stale'
      }
    })
  })

  const box = orcaPage.getByTestId('sidebar-start-box')
  const list = orcaPage.getByTestId('start-box-list')
  const input = list.getByTestId('command-box-composer').locator('[contenteditable="true"]').first()
  const options = list.locator('#tab-create-entry-results').getByRole('option')

  await box.click()
  await expect(input).toBeFocused(T)

  // `=` converts units.
  await orcaPage.keyboard.type('=3 km in mi')
  await expect(options.first()).toContainText('1.86411 mi', T)
  await orcaPage.keyboard.press('Escape')
  await expect(input).toHaveText('', T)

  // The start of a message sent before shows the rest in grey; Tab takes it.
  await orcaPage.keyboard.type('fix the fa')
  const ghost = list.getByTestId('command-box-ghost')
  await expect(ghost).toContainText('iling link-routing e2e test', T)
  await orcaPage.keyboard.press('Tab')
  await expect(input).toHaveText('fix the failing link-routing e2e test', T)
  await expect(ghost).toHaveCount(0)
  await expect(input).toBeFocused()
  await orcaPage.keyboard.press('Escape')
  await expect(input).toHaveText('', T)

  // A question finds the lesson in memory, under the "Ask" rows; picking it opens Memory.
  await orcaPage.keyboard.type('why does the widget build fail?')
  const solved = options.filter({ hasText: 'the widget build fails when its cache folder' })
  await expect(solved).toBeVisible(T)
  await expect(solved).toContainText('Solved before · your memory')
  await expect(options.first()).not.toContainText('Solved before')
  if (process.env.COMMAND_BOX_SOLVED_SHOT) {
    await orcaPage.screenshot({ path: process.env.COMMAND_BOX_SOLVED_SHOT })
  }
  await solved.click()
  await expect
    .poll(() => orcaPage.evaluate(() => window.__store!.getState().activeView), T)
    .toBe('memory')
})

test('command box: ⌘A selects the whole message and the selection stays', async ({
  orcaPage,
  electronApp
}) => {
  await waitForSessionReady(orcaPage)
  await turnSpacesOn(orcaPage)
  await orcaPage.getByTestId('sidebar-start-box').click()
  const input = orcaPage
    .getByTestId('start-box-list')
    .getByTestId('command-box-composer')
    .locator('[contenteditable="true"]')
    .first()
  await expect(input).toBeFocused(T)
  await orcaPage.keyboard.type('hello there world')
  // ⌘A goes through Edit > Select All, which hands the action to the page.
  await electronApp.evaluate(({ BrowserWindow }) => {
    BrowserWindow.getAllWindows()[0]?.webContents.send('ui:appMenuSelectionAction', 'select-all')
  })
  const selected = () => orcaPage.evaluate(() => window.getSelection()?.toString() ?? '')
  await expect.poll(selected, T).toBe('hello there world')
  await orcaPage.waitForTimeout(300)
  expect(await selected()).toBe('hello there world')
  await expect(input).toBeFocused()
})

test('command box: Enter on a message always starts a chat, even before the list is ready', async ({
  orcaPage
}) => {
  // The user found Enter doing nothing: only typing worked. Starting a chat fast comes first.
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)
  await turnSpacesOn(orcaPage)
  const box = orcaPage.getByTestId('sidebar-start-box')
  const list = orcaPage.getByTestId('start-box-list')
  const input = list.getByTestId('command-box-composer').locator('[contenteditable="true"]').first()

  // Enter right after typing, with no wait for the list to rank its rows.
  await box.click()
  await expect(input).toBeFocused(T)
  // A chat started here gets its message once the agent is ready, so count the starts.
  const before = startedArgs().length
  await orcaPage.keyboard.type('check the payment webhooks', { delay: 0 })
  await orcaPage.keyboard.press('Enter')
  await expect(box).toHaveAttribute('aria-expanded', 'false', T)
  await expect.poll(() => startedArgs().length, T).toBeGreaterThan(before)

  // A menu marked open that is not on screen does not take Enter.
  await box.click()
  await expect(input).toBeFocused(T)
  const second = startedArgs().length
  await orcaPage.keyboard.type('rename the billing module')
  await input.evaluate((field) => {
    field.setAttribute('aria-expanded', 'true')
    field.setAttribute('aria-controls', 'forca-gone-menu')
  })
  await orcaPage.keyboard.press('Enter')
  await expect(box).toHaveAttribute('aria-expanded', 'false', T)
  await expect.poll(() => startedArgs().length, T).toBeGreaterThan(second)
})

test('command box: the agent chip picks the model for this task only', async ({ orcaPage }) => {
  // FOR-467: a blind study found no way to run a typed task on another model.
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)
  await turnSpacesOn(orcaPage)
  const box = orcaPage.getByTestId('sidebar-start-box')
  const list = orcaPage.getByTestId('start-box-list')
  const input = list.getByTestId('command-box-composer').locator('[contenteditable="true"]').first()
  await box.click()
  await expect(input).toBeFocused(T)
  await orcaPage.keyboard.type('fix the flaky checkout test')
  await expect(list.getByText(/^Ask Claude/).first()).toBeVisible(T)

  // The chip names the model; its menu picks another for this task, and the text stays.
  const chip = list.getByTestId('start-box-agent-chip')
  await expect(chip.getByTestId('start-box-model-label')).toBeVisible(T)
  const savedModel = await chip.getByTestId('start-box-model-label').innerText()
  await chip.click()
  const models = orcaPage.getByTestId('start-box-model-menu')
  await expect(models).toBeVisible(T)
  await models.getByRole('menuitemradio', { name: 'Fable' }).click()
  await expect(chip.getByTestId('start-box-model-label')).toHaveText(' · Fable', T)
  await expect(input).toBeFocused(T)
  await expect(input).toHaveText('fix the flaky checkout test')
  await expect(list.getByText('Ask Claude · Fable').first()).toBeVisible(T)
  if (process.env.COMMAND_BOX_MODEL_SHOT) {
    await orcaPage.screenshot({ path: process.env.COMMAND_BOX_MODEL_SHOT })
  }

  // Enter starts Claude on Fable with the task (the fake claude logs how it was started).
  await orcaPage.keyboard.press('Enter')
  await expect(box).toHaveAttribute('aria-expanded', 'false', T)
  await expect
    .poll(() => startedArgs().find((args) => args.includes('fix the flaky checkout test')), T)
    .toEqual(expect.arrayContaining(['--model', 'fable']))

  // The pick was for that task: the box opens on the saved model again.
  await box.click()
  await expect(input).toBeFocused(T)
  await expect(chip.getByTestId('start-box-model-label')).toHaveText(savedModel, T)
})

test('command box: /model picks the model for the next send', async ({ orcaPage }) => {
  // FOR-468: every blind-study participant tried /model and found nothing.
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)
  await turnSpacesOn(orcaPage)
  const box = orcaPage.getByTestId('sidebar-start-box')
  const list = orcaPage.getByTestId('start-box-list')
  const input = list.getByTestId('command-box-composer').locator('[contenteditable="true"]').first()
  const chipModel = list.getByTestId('start-box-agent-chip').getByTestId('start-box-model-label')
  await box.click()
  await expect(input).toBeFocused(T)

  // "/mod" finds the command in the input's own "/" menu; picking it writes "/model ".
  await orcaPage.keyboard.type('/mod')
  const command = orcaPage.getByRole('option', { name: /model/i }).first()
  await expect(command).toBeVisible(T)
  await orcaPage.keyboard.press('Enter')
  await expect(input).toHaveText(/^\/model\s*$/, T)

  // The list shows the agent's models; typing narrows them, Enter picks the first.
  const fable = list.getByRole('option', { name: /Fable/ }).first()
  await expect(fable).toBeVisible(T)
  await orcaPage.keyboard.type('fab')
  if (process.env.COMMAND_BOX_MODEL_SHOT) {
    await orcaPage.screenshot({ path: process.env.COMMAND_BOX_MODEL_SHOT })
  }
  await orcaPage.keyboard.press('Enter')
  await expect(chipModel).toHaveText(' · Fable', T)
  await expect(box).toHaveAttribute('aria-expanded', 'true')
  await expect(input).toHaveText('', T)
  await expect(input).toBeFocused(T)

  // The task typed next goes to Fable.
  await orcaPage.keyboard.type('fix the flaky checkout test')
  await expect(list.getByText('Ask Claude · Fable').first()).toBeVisible(T)
})

test('command box: an Ask row opens a launch panel with the task, the model and clear buttons', async ({
  orcaPage
}) => {
  // FOR-469: a blind study found this panel lost the typed task, ticked no model and cut its labels.
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)
  await turnSpacesOn(orcaPage)
  const box = orcaPage.getByTestId('sidebar-start-box')
  const list = orcaPage.getByTestId('start-box-list')
  const input = list.getByTestId('command-box-composer').locator('[contenteditable="true"]').first()
  await box.click()
  await expect(input).toBeFocused(T)
  await orcaPage.keyboard.type('fix the flaky checkout test')
  await expect(list.getByText(/^Ask Claude/).first()).toBeVisible(T)
  const chipModel = (await list.getByTestId('start-box-model-label').innerText()).replace(' · ', '')

  // → at the end of the text opens the selected Ask row's panel, with the task as its prompt.
  await orcaPage.keyboard.press('ArrowRight')
  const card = orcaPage.locator('[data-agent-launch-card]').first()
  await expect(card).toBeVisible(T)
  await expect(card.locator('[contenteditable="true"]').first()).toHaveText(
    'fix the flaky checkout test',
    T
  )
  await expect(card.getByRole('button', { name: 'Launch in chat' })).toBeVisible(T)
  await expect(card.getByRole('button', { name: 'Launch in terminal' })).toBeVisible(T)

  // The model button names the chip's model, and its list ticks it.
  const modelButton = card.locator('button[aria-haspopup="dialog"]').first()
  await expect(modelButton).toContainText(chipModel, T)
  if (process.env.COMMAND_BOX_PANEL_SHOT) {
    await orcaPage.screenshot({ path: process.env.COMMAND_BOX_PANEL_SHOT })
  }
  await modelButton.click()
  const models = orcaPage.getByRole('dialog', { name: 'Configure Claude' })
  await expect(models.locator('[aria-current="true"]')).toContainText(chipModel, T)
  await expect(models.getByTestId('launch-option-tips')).toHaveAttribute('aria-label', /Effort:/, T)
  if (process.env.COMMAND_BOX_PANEL_SHOT) {
    await orcaPage.screenshot({
      path: process.env.COMMAND_BOX_PANEL_SHOT.replace('.png', '-models.png')
    })
  }
  await orcaPage.keyboard.press('Escape')

  // Launch in terminal starts Claude with the task from the panel.
  await card.getByRole('button', { name: 'Launch in terminal' }).click()
  await expect
    .poll(
      () => startedPrompts().some((prompt) => prompt.includes('fix the flaky checkout test')),
      T
    )
    .toBe(true)
})

test('command box: Make default saves the chip model as the default', async ({ orcaPage }) => {
  // FOR-469: the chip's model menu can keep its pick for every new task.
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)
  await turnSpacesOn(orcaPage)
  const box = orcaPage.getByTestId('sidebar-start-box')
  const list = orcaPage.getByTestId('start-box-list')
  const input = list.getByTestId('command-box-composer').locator('[contenteditable="true"]').first()
  await box.click()
  await expect(input).toBeFocused(T)
  const chip = list.getByTestId('start-box-agent-chip')
  await chip.click()
  const menu = orcaPage.getByTestId('start-box-agent-menu')
  // The saved model needs no "Make default".
  await expect(menu.getByTestId('start-box-model-make-default')).toHaveCount(0)
  await menu.getByRole('menuitemradio', { name: 'Haiku' }).click()
  await expect(chip.getByTestId('start-box-model-label')).toHaveText(' · Haiku', T)
  await chip.click()
  await menu.getByTestId('start-box-model-make-default').click()

  // Settings now holds Haiku, and a fresh box opens on it.
  await expect
    .poll(() =>
      orcaPage.evaluate(
        () => window.__store?.getState().settings?.agentLaunchChoices?.claude?.model ?? null
      )
    )
    .toBe('haiku')
  await orcaPage.keyboard.press('Escape')
  await box.click()
  await expect(input).toBeFocused(T)
  await expect(chip.getByTestId('start-box-model-label')).toHaveText(' · Haiku', T)
})

test('command box: a file dropped on the box attaches to its message', async ({ orcaPage }) => {
  // A dropped file did nothing: the box's input had no drop target around it.
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)
  await turnSpacesOn(orcaPage)
  const box = orcaPage.getByTestId('sidebar-start-box')
  const list = orcaPage.getByTestId('start-box-list')
  const composer = list.getByTestId('command-box-composer')
  const input = composer.locator('[contenteditable="true"]').first()
  await box.click()
  await expect(input).toBeFocused(T)
  await orcaPage.keyboard.type('look at this')

  // A real drag with a file on disk, sent through Chrome's own input (page scripts cannot make one).
  const file = path.join(stubRoot, 'notes.txt')
  writeFileSync(file, 'hello')
  const area = await input.boundingBox()
  if (!area) {
    throw new Error('The command box input has no box on screen')
  }
  const at = { x: area.x + area.width / 2, y: area.y + area.height / 2 }
  const data = { items: [], files: [file], dragOperationsMask: 1 }
  const cdp = await orcaPage.context().newCDPSession(orcaPage)
  await cdp.send('Input.dispatchDragEvent', { type: 'dragEnter', ...at, data })
  await cdp.send('Input.dispatchDragEvent', { type: 'dragOver', ...at, data })
  // The box shows the chat's "Drop to attach" overlay while the file is over it.
  await expect(composer.locator('[data-native-chat-drop-overlay="true"]')).toBeVisible(T)
  if (process.env.COMMAND_BOX_DROP_SHOT) {
    await orcaPage.screenshot({ path: process.env.COMMAND_BOX_DROP_SHOT })
  }
  await cdp.send('Input.dispatchDragEvent', { type: 'drop', ...at, data })
  await expect(composer.locator('[data-native-chat-drop-overlay="true"]')).toHaveCount(0, T)
  await expect(composer.getByText('notes.txt').first()).toBeVisible(T)
  await expect(input).toContainText('look at this')
})
