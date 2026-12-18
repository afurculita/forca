import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import {
  getActiveWorktreeId,
  switchToWorktree,
  waitForActiveWorktree,
  waitForSessionReady
} from '../desktop/renderer-probes/store'
import { closeToasts, makeSecondProject } from './spaces-e2e-setup'

// Forca fork only (fleet/plans/link-routing-next.md, step 6): a preview deploy, a task link and a
// sign-in return go to the one workspace they belong to. Fails when an upstream change breaks the
// outside-link hook or the workspace fields these clues read.

function shownChip(page: Page): Locator {
  return page
    .locator(
      '[data-sonner-toast]:not([data-removed="true"]) [data-testid="fleet-link-landing-chip"]'
    )
    .first()
}

test('preview deploys, task links and sign-in returns go to their workspace', async ({
  electronApp,
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  const home = await waitForActiveWorktree(orcaPage)
  const repoId = await makeSecondProject(orcaPage, 'clues')
  const firstWorktreeOf = (id: string): Promise<string | null> =>
    orcaPage.evaluate(
      (repo) => window.__store?.getState().worktreesByRepo[repo]?.[0]?.id ?? null,
      id
    )
  await expect.poll(() => firstWorktreeOf(repoId)).not.toBeNull()
  const other = (await firstWorktreeOf(repoId)) ?? ''
  const sendLink = (link: string) =>
    electronApp.evaluate(({ app }, target) => {
      app.emit('open-url', { preventDefault: () => undefined }, target)
    }, link)
  const sendFromHome = async (link: string) => {
    await switchToWorktree(orcaPage, home)
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(home)
    await closeToasts(orcaPage)
    await sendLink(link)
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(other)
  }

  // The other workspace has PR #42 and Linear issue FOR-12 linked.
  await orcaPage.evaluate(
    ({ repo, worktreeId }) => {
      const store = window.__store
      if (!store) {
        return
      }
      const byRepo = store.getState().worktreesByRepo
      store.setState({
        worktreesByRepo: {
          ...byRepo,
          [repo]: (byRepo[repo] ?? []).map((worktree) =>
            worktree.id === worktreeId
              ? { ...worktree, linkedPR: 42, linkedLinearIssue: 'FOR-12' }
              : worktree
          )
        }
      })
    },
    { repo: repoId, worktreeId: other }
  )
  const chip = shownChip(orcaPage)

  // 1. A Netlify preview of PR #42.
  await sendFromHome('https://deploy-preview-42--forca-e2e.netlify.app/')
  await expect(chip).toContainText('A preview of PR #42, linked here')

  // 2. The Linear issue linked to that workspace.
  await sendFromHome('https://linear.app/forca-e2e/issue/FOR-12/fix-the-thing')
  await expect(chip).toContainText('This workspace is linked to FOR-12')

  // 3. A sign-in callback for a site open only in that workspace.
  await orcaPage.evaluate(
    (worktreeId) =>
      window.__store?.getState().createBrowserTab(worktreeId, 'https://app.forca-e2e.test/home'),
    other
  )
  await sendFromHome('https://app.forca-e2e.test/auth/callback?code=abc&state=xyz')
  await expect(chip).toContainText('A sign-in for forca-e2e.test')
})
