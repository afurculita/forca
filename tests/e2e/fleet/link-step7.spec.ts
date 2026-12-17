import { createServer, type Server } from 'node:http'
import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import {
  getActiveWorktreeId,
  getBrowserTabs,
  switchToWorktree,
  waitForActiveWorktree,
  waitForSessionReady
} from '../desktop/renderer-probes/store'
import { closeToasts, makeSecondProject } from './spaces-e2e-helpers'

// Forca fork only (fleet/plans/link-routing.md, step 7): a link opens in the one profile signed in
// to its site, a meeting link also opens the project its calendar event names with its notes, and
// Haiku (faked here) can suggest a space for an unsure link.

function shown(page: Page, testId: string): Locator {
  return page
    .locator(`[data-sonner-toast]:not([data-removed="true"]) [data-testid="${testId}"]`)
    .first()
}

function servePage(): Promise<{ server: Server; url: string }> {
  const server = createServer((request, response) => {
    response.writeHead(200, { 'content-type': 'text/html' })
    response.end(`<!doctype html><title>Page ${request.url}</title><p>page</p>`)
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, url: `http://127.0.0.1:${port}` })
    })
  })
}

test('links open in the signed-in profile, meetings open their project, Haiku suggests a space', async ({
  electronApp,
  orcaPage
}, testInfo) => {
  await waitForSessionReady(orcaPage)
  const home = await waitForActiveWorktree(orcaPage)
  const repoId = await makeSecondProject(orcaPage, 'ledger')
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
  const tabsOf = (worktreeId: string) => getBrowserTabs(orcaPage, worktreeId)

  try {
    // 1. Only the Work container is signed in to this site: the link's new tab opens in it.
    const container = await orcaPage.evaluate(() =>
      window.api.fleet?.browserContainers.create('default', {
        name: 'Work',
        color: '#ea580c',
        icon: '💼'
      })
    )
    expect(container?.partition).toMatch(/^persist:/)
    await expect
      .poll(() =>
        orcaPage.evaluate(
          (id) =>
            window.__store?.getState().browserSessionProfiles.some((profile) => profile.id === id),
          container!.id
        )
      )
      .toBe(true)
    await electronApp.evaluate(
      async ({ session }, { partition, address }) => {
        await session
          .fromPartition(partition)
          .cookies.set({ url: address, name: 'session_id', value: 'signed-in' })
      },
      { partition: container!.partition, address: url }
    )
    await switchToWorktree(orcaPage, home)
    await closeToasts(orcaPage)
    const signedIn = `${url}/account`
    await sendLink(signedIn)
    const profileOf = (address: string) =>
      orcaPage.evaluate(
        ({ worktreeId, address }) =>
          window.__store
            ?.getState()
            .browserTabsByWorktree[worktreeId]?.find((tab) => tab.url === address)
            ?.sessionProfileId ?? null,
        { worktreeId: home, address }
      )
    await expect.poll(() => profileOf(signedIn)).toBe(container!.id)
    await expect(shown(orcaPage, 'fleet-link-landing-profile')).toContainText('Work')
    await orcaPage.screenshot({ path: testInfo.outputPath('signed-in-profile.png') })

    // 2. A Zoom call goes to Zoom; its calendar event names "ledger", so that space opens its notes.
    const notes = `${url}/notes`
    await electronApp.evaluate(
      (_electron, event) => {
        process.env.FORCA_LINK_APPS_FAKE = '1'
        process.env.FORCA_LINK_APPS_OPENED = ''
        process.env.FORCA_MEETING_EVENT = JSON.stringify(event)
      },
      { title: 'Weekly ledger sync', description: '', notesUrl: notes }
    )
    await closeToasts(orcaPage)
    await sendLink('https://acme.zoom.us/j/12345678901')
    await expect
      .poll(() => electronApp.evaluate(() => process.env.FORCA_LINK_APPS_OPENED ?? ''))
      .toContain('zoommtg://')
    await expect.poll(async () => (await tabsOf(other)).some((tab) => tab.url === notes)).toBe(true)
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(other)
    await expect(shown(orcaPage, 'fleet-link-landing-chip')).toContainText(
      'Notes for “Weekly ledger sync”, which names ledger'
    )
    await orcaPage.screenshot({ path: testInfo.outputPath('meeting-notes.png') })

    // 3. With "Ask Haiku" on, an unsure link lands here, and Haiku's pick is offered as a move.
    await electronApp.evaluate(() => {
      process.env.FORCA_LINK_HAIKU_FAKE = 'name:ledger'
    })
    await switchToWorktree(orcaPage, home)
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(home)
    await orcaPage.evaluate(() => {
      const state = window.__store?.getState()
      state?.openSettingsTarget({ pane: 'appearance', repoId: null })
      state?.openSettingsPage()
    })
    await orcaPage
      .locator('[data-settings-sidebar]')
      .getByRole('button', { name: 'Links', exact: true })
      .click()
    const haikuSwitch = orcaPage.getByRole('switch', { name: 'Ask Haiku about unsure links' })
    await expect(haikuSwitch).not.toBeChecked()
    await haikuSwitch.click()
    await expect(haikuSwitch).toBeChecked()
    await orcaPage.evaluate(() => window.__store?.getState().closeSettingsPage())
    await closeToasts(orcaPage)

    const unsure = `${url}/unsure`
    await sendLink(unsure)
    await expect.poll(async () => (await tabsOf(home)).some((tab) => tab.url === unsure)).toBe(true)
    const suggestion = shown(orcaPage, 'fleet-link-suggestion-chip')
    await expect(suggestion).toContainText('Haiku thinks this is for ledger')
    await orcaPage.screenshot({ path: testInfo.outputPath('haiku-suggestion.png') })
    await suggestion.getByRole('button', { name: 'Move there' }).click()
    await expect
      .poll(async () => (await tabsOf(other)).some((tab) => tab.url === unsure))
      .toBe(true)
    await expect
      .poll(async () => (await tabsOf(home)).some((tab) => tab.url === unsure))
      .toBe(false)
  } finally {
    server.close()
  }
})
