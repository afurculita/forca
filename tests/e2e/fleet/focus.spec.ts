import { expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { waitForActivePanePtyId } from '../terminal/input/terminal'
import { execInTerminal } from '../terminal/layout/terminal-pane-operations'

// Forca fork only: focus sessions (fleet/plans/focus-tools.md, step 1). The pill starts a session,
// an agent or terminal asking for a look during it is held instead of notified, and the break card lists it.

const FOCUS_KEY = 'forca.focus.v1'

async function storedFocus(page: Page): Promise<{
  session: { mood: string; task: string; minutes: number } | null
  held?: Record<string, { title: string; kind: string }>
}> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), FOCUS_KEY)
}

/** Moves the running session's start back, as another window saving it would. */
async function shiftSessionStart(page: Page, minutes: number): Promise<void> {
  await page.evaluate(
    ({ key, minutes }) => {
      const value = JSON.parse(localStorage.getItem(key) ?? '{}')
      value.session.startedAt -= minutes * 60_000
      const raw = JSON.stringify(value)
      localStorage.setItem(key, raw)
      window.dispatchEvent(
        new StorageEvent('storage', { key, newValue: raw, storageArea: localStorage })
      )
    },
    { key: FOCUS_KEY, minutes }
  )
}

/** Records the "focus time is up" notices main is asked for, instead of showing them. */
async function recordFocusNotices(app: ElectronApplication): Promise<void> {
  await app.evaluate(({ ipcMain }) => {
    const notices: unknown[] = []
    Object.assign(globalThis, { __forcaFocusNotices: notices })
    ipcMain.removeHandler('fleet:focus:notify-ended')
    ipcMain.handle('fleet:focus:notify-ended', (_event, notice: unknown) => {
      notices.push(notice)
      return true
    })
  })
}

async function focusNotices(app: ElectronApplication): Promise<unknown[]> {
  return app.evaluate(() => {
    const value: unknown = Reflect.get(globalThis, '__forcaFocusNotices')
    return Array.isArray(value) ? value : []
  })
}

test('focus: start a session, hold agent news, list it on the break card', async ({
  orcaPage,
  electronApp
}) => {
  await waitForSessionReady(orcaPage)
  await recordFocusNotices(electronApp)
  // Bell notices are off by default; a session holds only what Settings would show.
  await orcaPage.evaluate(async () => {
    const state = window.__store!.getState()
    await state.updateSettings({
      notifications: { ...state.settings!.notifications, terminalBell: true }
    })
  })

  // The idle pill opens the start panel; a mood, a task and Enter start the session.
  await orcaPage.locator('[data-forca-focus-pill="idle"]').click()
  const popover = orcaPage.locator('[data-forca-focus-popover]')
  await popover.locator('[data-forca-focus-mood="write"]').click()
  await popover.locator('[data-forca-focus-task]').fill('Write the focus plan')
  await popover.locator('[data-forca-focus-task]').press('Enter')
  const pill = orcaPage.locator('[data-forca-focus-pill="focus"]')
  await expect(pill).toContainText('Write the focus plan')
  await expect(pill).toContainText(/2[45]:\d\d/)
  await expect(popover).toHaveCount(0)
  expect((await storedFocus(orcaPage)).session).toMatchObject({
    mood: 'write',
    task: 'Write the focus plan',
    minutes: 25
  })

  // A terminal asking for a look (a bell) during the session waits for the break.
  const ptyId = await waitForActivePanePtyId(orcaPage)
  await execInTerminal(orcaPage, ptyId, "printf '\\a'")
  await expect
    .poll(async () => Object.values((await storedFocus(orcaPage)).held ?? {}).map((n) => n.kind))
    .toEqual(['bell'])

  // When the focus time is up, the break card lists it and offers the next session.
  await shiftSessionStart(orcaPage, 26)
  const card = orcaPage.locator('[data-forca-focus-break="break"]')
  await expect(card).toBeVisible()
  await expect(card).toContainText('25 minutes of Write')
  // Main is asked for the system notice; it shows it only when Forca is in the background.
  await expect
    .poll(() => focusNotices(electronApp))
    .toEqual([
      {
        key: expect.stringMatching(/:break$/),
        title: 'Focus time is up: Write the focus plan',
        body: '25 minutes of Write done. Take a 5 minute break. Agent updates waiting: 1'
      }
    ])
  await expect(card.locator('[data-forca-focus-notice="bell"]')).toHaveCount(1)
  await expect(orcaPage.locator('[data-forca-focus-pill="break"]')).toContainText('Break')
  await card.locator('[data-forca-focus-next]').click()
  await expect(card).toHaveCount(0)
  await expect(pill).toBeVisible()
  expect((await storedFocus(orcaPage)).held ?? {}).toEqual({})

  // ⌥⇧⌘F opens the popover; End session goes back to idle.
  await orcaPage.keyboard.press('Meta+Alt+Shift+KeyF')
  await popover.locator('[data-forca-focus-end]').click()
  await expect(orcaPage.locator('[data-forca-focus-pill="idle"]')).toBeVisible()
})

test('focus: an agent asking you something shows as a count on the pill', async ({ orcaPage }) => {
  await waitForSessionReady(orcaPage)
  await orcaPage.locator('[data-forca-focus-pill="idle"]').click()
  await orcaPage.locator('[data-forca-focus-popover] [data-forca-focus-mood="write"]').click()
  await orcaPage.locator('[data-forca-focus-popover] [data-forca-focus-begin]').click()
  const pill = orcaPage.locator('[data-forca-focus-pill="focus"]')
  await expect(pill).toBeVisible()
  await expect(pill.locator('[data-forca-focus-questions]')).toHaveCount(0)

  // Two agents ask something and one finishes, as the notification path would hold them.
  const saved = await storedFocus(orcaPage)
  const at = Date.now()
  const held = {
    'tab-1:leaf-1': { id: 'tab-1:leaf-1', at, title: 'Finisher', kind: 'done' },
    'tab-2:leaf-1': { id: 'tab-2:leaf-1', at: at + 1, title: 'Asker one', kind: 'question' },
    'tab-3:leaf-1': { id: 'tab-3:leaf-1', at: at + 2, title: 'Asker two', kind: 'question' }
  }
  await orcaPage.evaluate(
    ({ key, raw }) => {
      localStorage.setItem(key, raw)
      window.dispatchEvent(
        new StorageEvent('storage', { key, newValue: raw, storageArea: localStorage })
      )
    },
    { key: FOCUS_KEY, raw: JSON.stringify({ ...saved, held }) }
  )
  const count = pill.locator('[data-forca-focus-questions="2"]')
  await expect(count).toContainText('?2')
  await expect(count).toContainText('Agents asking you something: 2')

  // At the break the questions come first.
  await shiftSessionStart(orcaPage, 26)
  const card = orcaPage.locator('[data-forca-focus-break="break"]')
  await expect(card).toBeVisible()
  await expect(card.locator('[data-forca-focus-notice]')).toHaveText([
    /Asker one.*asks you something/,
    /Asker two.*asks you something/,
    /Finisher.*finished/
  ])
  // The pill shows the break now, without the count.
  await expect(orcaPage.locator('[data-forca-focus-questions]')).toHaveCount(0)
})
