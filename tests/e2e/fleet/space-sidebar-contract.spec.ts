import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { turnSpacesOn } from './spaces-e2e-setup'

// Forca fork only: spaces mode draws ForcaSidebarBody in place of upstream's sidebar sections
// (fleet/plans/space-sidebar-sections.md). If an upstream sync brings its sections, nav or
// sections intro back into the space sidebar, this fails.

const T = { timeout: 15_000 }

test('spaces mode shows only the space sidebar, whatever upstream sections are on', async ({
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  await turnSpacesOn(orcaPage)
  await orcaPage.evaluate(async () => {
    await window.__store!.getState().updateSettings({
      experimentalAppRail: true,
      showProjectsSection: true,
      showBotsSection: true,
      showThreadsSection: true
    })
  })

  await expect(orcaPage.locator('[data-forca-space-sidebar]')).toBeVisible(T)
  await expect(orcaPage.locator('[data-sidebar-bots-split]')).toHaveCount(0)
  await expect(orcaPage.locator('[data-sidebar-threads-split]')).toHaveCount(0)
  await expect(orcaPage.locator('[data-contextual-tour-target="sidebar-navigation"]')).toHaveCount(
    0
  )
  await expect(orcaPage.getByText('Make the sidebar yours')).toHaveCount(0)

  // The rail's Spaces button (the default) shows our sidebar; Workspaces shows upstream's list.
  const spacesButton = orcaPage.getByTestId('forca-rail-spaces')
  const workspacesButton = orcaPage.locator('[data-app-rail-item="workspaces"]')
  await expect(spacesButton).toHaveAttribute('aria-current', 'page', T)
  await workspacesButton.click()
  await expect(orcaPage.locator('[data-forca-space-sidebar]')).toHaveCount(0, T)
  await expect(orcaPage.locator('[data-sidebar-threads-split]').first()).toBeVisible(T)
  await expect(workspacesButton).toHaveAttribute('aria-current', 'page')
  await expect(spacesButton).not.toHaveAttribute('aria-current', 'page')
  await spacesButton.click()
  await expect(orcaPage.locator('[data-forca-space-sidebar]')).toBeVisible(T)
  await expect(spacesButton).toHaveAttribute('aria-current', 'page')

  // With spaces off, upstream's own sidebar comes back.
  await orcaPage.evaluate(() => window.__forcaSpaces?.store.setState({ on: false }))
  await expect(orcaPage.locator('[data-forca-space-sidebar]')).toHaveCount(0, T)
  await expect(orcaPage.locator('[data-sidebar-threads-split]').first()).toBeVisible(T)
})
