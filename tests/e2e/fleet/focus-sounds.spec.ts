import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only: focus sounds (fleet/plans/focus-tools.md, step 5). A sound picked at the start
// plays during the focus time, can change mid-session, stops for the break, and is remembered for
// the mood. The window marks what it plays on <html data-forca-focus-sound>; the audio itself is
// not listened to.

const FOCUS_KEY = 'forca.focus.v1'

type Saved = {
  session?: { startedAt: number; sound?: string }
  soundByMood?: Record<string, string>
  volume?: number
}

function readSaved(orca: Page): Promise<Saved> {
  return orca.evaluate((name) => JSON.parse(localStorage.getItem(name) ?? '{}'), FOCUS_KEY)
}

function playing(orca: Page): Promise<string | null> {
  return orca.evaluate(() => document.documentElement.dataset.forcaFocusSound ?? null)
}

/** Moves the session's start back, as if that many minutes had passed. */
async function shiftSessionStart(orca: Page, minutes: number): Promise<void> {
  const saved = await readSaved(orca)
  if (!saved.session) {
    throw new Error('no session to shift')
  }
  const next: Saved = {
    ...saved,
    session: { ...saved.session, startedAt: saved.session.startedAt - minutes * 60_000 }
  }
  await orca.evaluate(
    ({ key, raw }) => {
      localStorage.setItem(key, raw)
      window.dispatchEvent(
        new StorageEvent('storage', { key, newValue: raw, storageArea: localStorage })
      )
    },
    { key: FOCUS_KEY, raw: JSON.stringify(next) }
  )
}

test('focus sounds: play in focus time, change, stop for the break', async ({ orcaPage }) => {
  await waitForSessionReady(orcaPage)
  const popover = orcaPage.locator('[data-forca-focus-popover]')

  // Pick Brown noise in the start panel; the volume slider shows once a sound is on.
  await orcaPage.locator('[data-forca-focus-pill="idle"]').click()
  await popover.locator('[data-forca-focus-mood="deep"]').click()
  await expect(popover.locator('[data-forca-focus-volume]')).toHaveCount(0)
  await popover.locator('[data-forca-focus-sound="brown"]').click()
  await expect(popover.locator('[data-forca-focus-volume="50"]')).toBeVisible()
  await popover.locator('[data-forca-focus-begin]').click()
  await expect.poll(() => playing(orcaPage)).toBe('brown')
  expect((await readSaved(orcaPage)).session?.sound).toBe('brown')

  // Mid-session: switch to Rain and turn the volume down with the keyboard.
  await orcaPage.locator('[data-forca-focus-pill="focus"]').click()
  await popover.locator('[data-forca-focus-sound="rain"]').click()
  await expect.poll(() => playing(orcaPage)).toBe('rain')
  await popover.locator('[data-forca-focus-volume] [role="slider"]').press('ArrowLeft')
  await expect.poll(async () => (await readSaved(orcaPage)).volume).toBe(0.45)
  await expect.poll(() => playing(orcaPage)).toBe('rain')
  await orcaPage.keyboard.press('Escape')

  // The break is quiet.
  await shiftSessionStart(orcaPage, 52)
  await expect(orcaPage.locator('[data-forca-focus-break="break"]')).toBeVisible()
  await expect.poll(() => playing(orcaPage)).toBeNull()
  await orcaPage.locator('[data-forca-focus-break="break"] [data-forca-focus-next]').click()
  // The next session keeps the sound.
  await expect.poll(() => playing(orcaPage)).toBe('rain')

  // Ending the session stops it; the mood remembers Rain for the next start.
  await orcaPage.locator('[data-forca-focus-pill="focus"]').click()
  await popover.locator('[data-forca-focus-end]').click()
  await expect.poll(() => playing(orcaPage)).toBeNull()
  expect((await readSaved(orcaPage)).soundByMood).toMatchObject({ deep: 'rain' })
  await orcaPage.locator('[data-forca-focus-pill="idle"]').click()
  await expect(popover.locator('[data-forca-focus-sounds="rain"]')).toBeVisible()
})
