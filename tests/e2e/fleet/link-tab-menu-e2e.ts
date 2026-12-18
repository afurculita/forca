import { expect, type Locator, type Page } from '@stablyai/playwright-test'

// Forca fork only (fleet/plans/link-routing-next.md): helpers for the link routing e2e tests.

/** The newest landing chip on screen (a replaced chip lingers a moment while it fades). */
export function landingChip(page: Page): Locator {
  return page
    .locator(
      '[data-sonner-toast]:not([data-removed="true"]) [data-testid="fleet-link-landing-chip"]'
    )
    .first()
}

/** The browser tab id of a page open at this address in a workspace. */
export async function pageTabId(
  page: Page,
  worktreeId: string,
  address: string
): Promise<string | null> {
  return page.evaluate(
    ({ worktreeId, address }) =>
      window.__store
        ?.getState()
        .browserTabsByWorktree[worktreeId]?.find((tab) => tab.url === address)?.id ?? null,
    { worktreeId, address }
  )
}

/**
 * Opens "Why did this open here?" from the page's sidebar row (the space sidebar must be on) and
 * returns its chip, which stays until closed.
 */
export async function whyHere(page: Page, worktreeId: string, address: string): Promise<Locator> {
  await expect.poll(() => pageTabId(page, worktreeId, address)).not.toBeNull()
  const browserTabId = await pageTabId(page, worktreeId, address)
  const rowId = await page.evaluate(
    ({ worktreeId, browserTabId }) =>
      window.__store
        ?.getState()
        .unifiedTabsByWorktree[worktreeId]?.find((tab) => tab.entityId === browserTabId)?.id ??
      null,
    { worktreeId, browserTabId }
  )
  // The row re-renders while the page loads, which can close its menu: open it again.
  await expect(async () => {
    await page.locator(`[data-forca-workspace-open-tab="${rowId}"]`).click({ button: 'right' })
    await page.locator('[data-forca-tab-why-here]').click({ timeout: 2_000 })
  }).toPass()
  const chip = landingChip(page)
  await expect(chip).toBeVisible()
  return chip
}

/** Moves a page a link opened to another workspace from its "Why here?" chip, which teaches Forca. */
export async function moveFromTabMenu(
  page: Page,
  worktreeId: string,
  address: string,
  target: string
): Promise<void> {
  const chip = await whyHere(page, worktreeId, address)
  await chip.getByRole('button', { name: 'Move' }).click()
  // The picker searches every space and workspace: type the space, then pick the place.
  const picker = page.getByTestId('fleet-link-move-picker')
  await picker.getByPlaceholder('Find a space or workspace…').fill(target.split(' · ')[0] ?? target)
  await picker.getByRole('option', { name: target }).click()
}
