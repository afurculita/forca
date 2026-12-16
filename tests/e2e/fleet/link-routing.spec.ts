import { createServer, type Server } from 'node:http'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import {
  getActiveWorktreeId,
  getBrowserTabs,
  switchToWorktree,
  waitForActiveWorktree,
  waitForSessionReady
} from '../desktop/renderer-probes/store'
import { closeToasts, makeSecondProject } from './spaces-e2e-helpers'

// Forca fork only (fleet/plans/link-routing.md, step 1): a link from another app goes where Forca
// already knows it belongs, and a chip says where, with Undo. Fails when an upstream change
// breaks the outside-link hook.

function servePage(): Promise<{ server: Server; url: string }> {
  const server = createServer((_request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end('<title>Routed page</title><h1>Routed page</h1>')
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, url: `http://127.0.0.1:${port}/report` })
    })
  })
}

test('outside links go to the tab already open, and to the workspace of their repo', async ({
  electronApp,
  orcaPage
}, testInfo) => {
  await waitForSessionReady(orcaPage)
  const home = await waitForActiveWorktree(orcaPage)
  const repoId = await makeSecondProject(orcaPage, 'routed')
  const firstWorktreeOf = (id: string): Promise<string | null> =>
    orcaPage.evaluate(
      (repo) => window.__store?.getState().worktreesByRepo[repo]?.[0]?.id ?? null,
      id
    )
  await expect.poll(() => firstWorktreeOf(repoId)).not.toBeNull()
  const other = (await firstWorktreeOf(repoId)) ?? ''
  const { server, url } = await servePage()
  const sendLink = (link: string) =>
    electronApp.evaluate(({ app }, target) => {
      app.emit('open-url', { preventDefault: () => undefined }, target)
    }, link)

  try {
    // 1. The page is open in the other workspace: the link goes to that tab, no copy.
    const tabId = await orcaPage.evaluate(
      ({ worktreeId, page }) => window.__store?.getState().createBrowserTab(worktreeId, page).id,
      { worktreeId: other, page: url }
    )
    await switchToWorktree(orcaPage, home)
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(home)
    await closeToasts(orcaPage)

    await sendLink(`${url}#section`)
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(other)
    expect((await getBrowserTabs(orcaPage, other)).map((tab) => tab.id)).toEqual([tabId])
    const chip = orcaPage.getByTestId('fleet-link-landing-chip')
    await expect(chip).toContainText('It was already open here')
    // Past the toast's slide-in, so the picture shows the whole chip.
    await chip.evaluate((element) =>
      Promise.all(
        (element.closest('[data-sonner-toast]') ?? element)
          .getAnimations({ subtree: true })
          .map((animation) => animation.finished)
      )
    )
    await orcaPage.screenshot({ path: testInfo.outputPath('already-open-chip.png') })

    // Undo goes back to where you were.
    await chip.getByRole('button', { name: 'Undo' }).click()
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(home)
    await expect(chip).toHaveCount(0)

    // 2. A GitHub link to the other project's repo opens in its workspace.
    await orcaPage.evaluate((id) => {
      const store = window.__store
      if (!store) {
        return
      }
      store.setState({
        repos: store.getState().repos.map((repo) =>
          repo.id === id
            ? {
                ...repo,
                gitRemoteIdentity: {
                  canonicalKey: 'github.com/forca-e2e/routed',
                  remoteName: 'origin',
                  remoteUrl: 'https://github.com/forca-e2e/routed.git'
                }
              }
            : repo
        )
      })
    }, repoId)
    // A repo that does not exist: GitHub answers 404 and keeps the address.
    const repoLink = 'https://github.com/forca-e2e/routed'
    await sendLink(repoLink)
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(other)
    await expect.poll(async () => (await getBrowserTabs(orcaPage, other)).length).toBe(2)
    await expect(chip).toContainText('A link to forca-e2e/routed')

    // Move sends the new page back to where you were.
    await chip.getByRole('button', { name: 'Move' }).click()
    await orcaPage.getByRole('menuitem', { name: /^Back to / }).click()
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(home)
    await expect
      .poll(async () => (await getBrowserTabs(orcaPage, other)).map((tab) => tab.id))
      .toEqual([tabId])
    await expect
      .poll(async () => (await getBrowserTabs(orcaPage, home)).some((tab) => tab.url === repoLink))
      .toBe(true)

    // 3. A link no clue knows opens on screen, with no chip.
    await closeToasts(orcaPage)
    await sendLink(`${url}?unknown`)
    await expect
      .poll(async () =>
        (await getBrowserTabs(orcaPage, home)).some((tab) => tab.url === `${url}?unknown`)
      )
      .toBe(true)
    expect(await getActiveWorktreeId(orcaPage)).toBe(home)
    await expect(chip).toHaveCount(0)
  } finally {
    server.close()
  }
})
