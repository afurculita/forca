import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

// Forca fork only (LOCAL-349): Settings → Mobile → Relay server, "Orca" or "My server".
// FORCA_E2E_SHOT_DIR=<dir> also saves screenshots of the setting there.

const shotDir = process.env.FORCA_E2E_SHOT_DIR

// Example launch settings, so the test never reads the real ones from the shell.
const LAUNCH_ENV = {
  ORCA_CLOUD_API_URL: 'https://launch-sign-in.example.com',
  ORCA_CLOUD_CLIENT_ID: 'forca-desktop',
  ORCA_RELAY_URL: 'https://launch-relay.example.com'
}

test.use({ launchEnv: LAUNCH_ENV })

async function shot(page: Page, name: string): Promise<void> {
  if (shotDir) {
    await page.getByTestId('forca-relay-server').screenshot({ path: `${shotDir}/${name}.png` })
  }
}

function signInOrigin(page: Page): Promise<string | null> {
  return page.evaluate(() => window.__store!.getState().orcaProfileAuthStatus?.signInOrigin ?? null)
}

async function openRelayServerSetting(page: Page) {
  await page.setViewportSize({ width: 1280, height: 900 })
  await waitForSessionReady(page)
  await dismissSetupScriptPrompts(page)
  await page.evaluate(() => {
    const state = window.__store!.getState()
    state.openSettingsTarget({ pane: 'mobile', repoId: null })
    state.openSettingsPage()
  })
  const setting = page.getByTestId('forca-relay-server')
  await setting.scrollIntoViewIfNeeded()
  await expect(setting).toBeVisible()
  return setting
}

test('settings: Relay server switches to my server, checks addresses, and asks to sign in', async ({
  orcaPage
}) => {
  const setting = await openRelayServerSetting(orcaPage)
  await expect(setting.getByTestId('relay-server-in-use')).toHaveText(
    'In use: launch-sign-in.example.com · launch-relay.example.com (from launch settings)'
  )
  await shot(orcaPage, 'relay-server-1-start')

  await setting.getByRole('radio', { name: /My server/ }).click()
  const signIn = setting.getByRole('textbox', { name: 'Sign-in server' })
  const relay = setting.getByRole('textbox', { name: 'Relay server' })
  await signIn.fill('http://sign-in.example.com')
  await relay.fill('https://relay.example.com/v1')
  await setting.getByTestId('relay-server-save').click()
  await expect(setting.getByRole('alert')).toHaveText([
    /starts with https:\/\//,
    /only the server address/
  ])
  await shot(orcaPage, 'relay-server-2-errors')
  // Nothing was saved.
  await expect
    .poll(() => orcaPage.evaluate(async () => (await window.api.fleet!.relayServer.get()).saved))
    .toBeNull()

  await signIn.fill('https://sign-in.example.com')
  await relay.fill('https://relay.example.com/')
  await expect(setting.getByRole('alert')).toHaveCount(0)
  await setting.getByTestId('relay-server-save').click()
  await expect(setting.getByTestId('relay-server-sign-in')).toBeVisible()
  await expect(
    setting.getByTestId('relay-server-sign-in').getByRole('button', { name: 'Sign in' })
  ).toBeVisible()
  await expect(setting.getByTestId('relay-server-in-use')).toHaveText(
    'In use: sign-in.example.com · relay.example.com'
  )
  await shot(orcaPage, 'relay-server-3-saved')

  // Saved in main, and sign-in uses the new server without a restart.
  await expect
    .poll(() => orcaPage.evaluate(async () => (await window.api.fleet!.relayServer.get()).saved))
    .toEqual({
      kind: 'own',
      signInUrl: 'https://sign-in.example.com',
      relayUrl: 'https://relay.example.com'
    })
  await expect.poll(() => signInOrigin(orcaPage)).toBe('https://sign-in.example.com')

  // And back to Orca's servers.
  await setting
    .getByRole('radio', { name: /^Or\u2060ca Or\u2060ca’s sign-in and relay servers/ })
    .click()
  await expect(signIn).toHaveCount(0)
  await setting.getByTestId('relay-server-save').click()
  await expect(setting.getByTestId('relay-server-in-use')).toHaveText(
    'In use: login.onorca.dev · relay.onorca.dev'
  )
  await expect.poll(() => signInOrigin(orcaPage)).toBe('https://login.onorca.dev')
})

test.describe('signed in', () => {
  // The fake dev sign-in: a session with no server behind it.
  test.use({ launchEnv: { ...LAUNCH_ENV, ORCA_CLOUD_DEV_AUTH: '1' } })

  test('settings: switching the Relay server signs out and asks to sign in again', async ({
    orcaPage
  }) => {
    const setting = await openRelayServerSetting(orcaPage)
    await orcaPage.evaluate(() => window.__store!.getState().connectCurrentOrcaProfile())
    await expect
      .poll(() => orcaPage.evaluate(() => window.__store!.getState().orcaProfileAuthStatus?.state))
      .toBe('connected')

    await setting
      .getByRole('radio', { name: /^Or\u2060ca Or\u2060ca’s sign-in and relay servers/ })
      .click()
    const save = setting.getByTestId('relay-server-save')
    await expect(save).toHaveText('Save and sign out')
    await save.click()
    await expect(setting.getByTestId('relay-server-sign-in')).toContainText('You were signed out')
    await expect
      .poll(() => orcaPage.evaluate(() => window.__store!.getState().orcaProfileAuthStatus?.state))
      .not.toBe('connected')
    await expect.poll(() => signInOrigin(orcaPage)).toBe('https://login.onorca.dev')
    await shot(orcaPage, 'relay-server-4-signed-out')
  })
})
