import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { chooseOnboardingAgentSurface } from '../desktop/renderer-probes/onboarding-navigation'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

// Forca fork only (fleet/plans/spaces-rooms.md, step 6): Settings → Spaces, the Chats & rooms
// rows on the Chat UI page, and the onboarding Spaces step.

type SpacesSnapshot = { on: boolean; sleepAfter: string }

function spaces(page: Page): Promise<SpacesSnapshot | null> {
  return page.evaluate(() => {
    // What the spaces store saves (forca.spaces.v1); every change writes it at once.
    const saved: unknown = JSON.parse(localStorage.getItem('forca.spaces.v1') ?? 'null')
    if (!saved || typeof saved !== 'object') {
      return { on: false, sleepAfter: '30m' }
    }
    const on = 'on' in saved && saved.on === true
    const sleepAfter =
      'sleepAfter' in saved && typeof saved.sleepAfter === 'string' ? saved.sleepAfter : '30m'
    return { on, sleepAfter }
  })
}

function savedRunDefault(page: Page): Promise<unknown> {
  return page.evaluate(() =>
    JSON.parse(localStorage.getItem('forca.chatRooms.runDefault.v1') ?? 'null')
  )
}

async function openSettings(page: Page, pane: 'appearance' | 'chat'): Promise<void> {
  await page.evaluate((target) => {
    const state = window.__store!.getState()
    state.openSettingsTarget({ pane: target, repoId: null })
    state.openSettingsPage()
  }, pane)
  await expect(page.locator('[data-settings-sidebar]')).toBeVisible()
}

async function closeSettings(page: Page): Promise<void> {
  await page.evaluate(() => window.__store!.getState().closeSettingsPage())
  await expect(page.locator('[data-settings-sidebar]')).toHaveCount(0)
}

async function settle(page: Page, selector: string): Promise<void> {
  await page
    .locator(selector)
    .first()
    .evaluate((element) =>
      Promise.all(
        element
          .getAnimations({ subtree: true })
          // The sidebar previews loop forever; wait only for the ones that end.
          .filter((animation) => animation.effect?.getTiming().iterations !== Infinity)
          .map((animation) => animation.finished)
      )
    )
    .catch(() => undefined)
}

test('settings: Spaces turns spaces mode on and off, and sets the sleep time', async ({
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  await dismissSetupScriptPrompts(orcaPage)
  await expect.poll(() => spaces(orcaPage)).toMatchObject({ on: false, sleepAfter: '30m' })
  await expect(orcaPage.locator('[data-forca-space-sidebar]')).toHaveCount(0)

  await openSettings(orcaPage, 'appearance')
  await orcaPage
    .locator('[data-settings-sidebar]')
    .getByRole('button', { name: 'Spaces', exact: true })
    .click()
  const list = orcaPage.locator('[data-forca-sidebar-style="list"]')
  const oneAtATime = orcaPage.locator('[data-forca-sidebar-style="spaces"]')
  await expect(list).toHaveAttribute('aria-checked', 'true')

  // Spaces mode on: the sidebar shows one project at a time.
  await oneAtATime.click()
  await expect(oneAtATime).toHaveAttribute('aria-checked', 'true')
  await expect.poll(async () => (await spaces(orcaPage))?.on).toBe(true)

  // The sleep time.
  await orcaPage
    .locator('#workspaces-sleep-after')
    .getByRole('radio', { name: '1 hour', exact: true })
    .click()
  await expect.poll(async () => (await spaces(orcaPage))?.sleepAfter).toBe('1h')

  await orcaPage.setViewportSize({ width: 1280, height: 1000 })
  await settle(orcaPage, '[data-forca-spaces-options]')
  await expect(orcaPage.locator('#workspaces-sleep-after')).toContainText(
    'Put tabs to sleep after leaving a space'
  )
  await orcaPage.screenshot({ path: '/tmp/forca-fix3-settings.png' })

  await closeSettings(orcaPage)
  await expect(orcaPage.locator('[data-forca-space-sidebar]')).toBeVisible()

  // Back to one list: today's sidebar again.
  await openSettings(orcaPage, 'appearance')
  await orcaPage
    .locator('[data-settings-sidebar]')
    .getByRole('button', { name: 'Spaces', exact: true })
    .click()
  await list.click()
  await expect.poll(async () => (await spaces(orcaPage))?.on).toBe(false)
  await closeSettings(orcaPage)
  await expect(orcaPage.locator('[data-forca-space-sidebar]')).toHaveCount(0)
})

test('settings: Chats & rooms picks how new chats start', async ({ orcaPage }) => {
  await waitForSessionReady(orcaPage)
  await openSettings(orcaPage, 'chat')
  const group = orcaPage.locator('#chat-rooms')
  await group.scrollIntoViewIfNeeded()
  const runDefault = orcaPage.locator('#chat-rooms-run-default')
  // Nothing picked yet: the built-in default, Room.
  await expect(runDefault.getByRole('radio', { name: 'Room', exact: true })).toHaveAttribute(
    'aria-checked',
    'true'
  )
  expect(await savedRunDefault(orcaPage)).toBeNull()

  await runDefault.getByRole('radio', { name: 'Chat', exact: true }).click()
  await expect.poll(() => savedRunDefault(orcaPage)).toEqual({ mode: 'chat', picked: true })
  await runDefault.getByRole('radio', { name: 'Room', exact: true }).click()
  await expect.poll(() => savedRunDefault(orcaPage)).toEqual({ mode: 'room', picked: true })

  await group.screenshot({ path: '/tmp/forca-step6-chats-rooms.png' })
})

test.describe('onboarding', () => {
  test.use({ dismissOnboarding: false })

  test('the Spaces step after Look picks spaces mode', async ({ orcaPage }) => {
    await chooseOnboardingAgentSurface(orcaPage)
    const modal = orcaPage.locator('[data-onboarding-modal]')
    const heading = modal.getByRole('heading').first()
    const footer = modal.locator('footer')
    // Agent, then Look.
    await footer.getByRole('button', { name: /^Continue\b/ }).click()
    await expect(heading).toHaveText('Make it feel like home')
    await footer.getByRole('button', { name: /^Continue\b/ }).click()
    await expect(heading).toHaveText('How should the sidebar show your projects?')

    // "One project at a time" is picked for a new person.
    const oneAtATime = modal.locator('[data-forca-sidebar-style="spaces"]')
    await expect(oneAtATime).toHaveAttribute('aria-checked', 'true')
    await expect(modal).toContainText('Settings → Spaces')
    await modal.locator('[data-forca-sidebar-style="list"]').click()
    await oneAtATime.click()
    await settle(orcaPage, '[data-onboarding-modal]')
    await modal.screenshot({ path: '/tmp/forca-step6-onboarding.png' })
    expect((await spaces(orcaPage))?.on).toBe(false)

    await footer.getByRole('button', { name: /^Continue\b/ }).click()
    await expect(heading).not.toHaveText('How should the sidebar show your projects?')
    await expect.poll(async () => (await spaces(orcaPage))?.on).toBe(true)
  })
})
