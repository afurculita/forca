import { expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { createRestartSession } from '../desktop/electron-fixtures/orca-restart'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { attachGitRepo } from '../golden-journeys/multi-window/multi-window-golden-steps'
import { cleanupTestRepository } from '../global-teardown'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'
import { createSeededTestRepo } from '../workspaces/repository-fixtures/seeded-test-repo'
import { cookieServer } from './browser-containers-server'

// Forca fork only (fleet/plans/browser-containers.md, LOCAL-235): a link opened from a container
// tab stays in the container, a container tab comes back after quitting with its cookies, and the
// Tint and Dot tab styles show.

type TabInfo = { id: string; url: string; profileId: string | null; title: string }

function browserTabs(page: Page, worktreeId: string): Promise<TabInfo[]> {
  return page.evaluate((wt) => {
    const state = window.__store?.getState()
    return (state?.browserTabsByWorktree[wt] ?? []).map((tab) => ({
      id: tab.id,
      url: tab.url,
      profileId: tab.sessionProfileId ?? null,
      title: state?.browserPagesByWorkspace[tab.id]?.[0]?.title ?? ''
    }))
  }, worktreeId)
}

async function showTab(page: Page, worktreeId: string, tabId: string): Promise<void> {
  await page.evaluate(
    ({ wt, tabId }) => {
      const store = window.__store!.getState()
      store.setActiveView('terminal')
      store.setActiveWorktree(wt, undefined, { skipActivationSpawn: true })
      const unified = (store.unifiedTabsByWorktree[wt] ?? []).find(
        (tab) => tab.contentType === 'browser' && tab.entityId === tabId
      )
      if (unified) {
        store.activateTab(unified.id)
        store.focusGroup(wt, unified.groupId)
      }
    },
    { wt: worktreeId, tabId }
  )
}

/** Clicks the page's link as a person would, so the new-tab rules see a real click. */
async function clickLinkIn(app: ElectronApplication, pageUrl: string): Promise<void> {
  await expect
    .poll(
      () =>
        app.evaluate(async ({ webContents }, url) => {
          const guest = webContents.getAllWebContents().find((wc) => wc.getURL() === url)
          if (!guest) {
            return false
          }
          await guest.executeJavaScript("document.getElementById('out').click()", true)
          return true
        }, pageUrl),
      { timeout: 20_000 }
    )
    .toBe(true)
}

test('container tabs keep their container through links and a restart, in every tab style', async (// oxlint-disable-next-line no-empty-pattern -- manages its own restart session and repo
{}, testInfo) => {
  // Two full app launches, each loading several pages, outlast the default timeout.
  test.setTimeout(180_000)
  const repoPath = createSeededTestRepo({ publishPath: false })
  const { server, base } = await cookieServer()
  const session = createRestartSession(testInfo)
  let currentApp: ElectronApplication | undefined
  try {
    const first = await session.launch()
    currentApp = first.app
    await waitForSessionReady(first.page)
    await dismissSetupScriptPrompts(first.page)
    const { primaryWorktreeId: wt } = await attachGitRepo(first.page, repoPath, 1)

    const container = await first.page.evaluate(() =>
      window.api.fleet?.browserContainers.create('default', {
        name: 'Work',
        color: '#ea580c',
        icon: '💼'
      })
    )
    expect(container?.partition).toMatch(/^persist:/)
    const openInContainer = (url: string): Promise<string> =>
      first.page.evaluate(
        ({ wt, url, id, partition }) =>
          window.__store?.getState().createBrowserTab(wt, url, {
            sessionProfileId: id,
            sessionPartition: partition,
            activate: true
          })?.id ?? '',
        { wt, url, id: container!.id, partition: container!.partition }
      )

    const setTab = await openInContainer(`${base}/set?v=work`)
    await showTab(first.page, wt, setTab)
    await expect
      .poll(async () => (await browserTabs(first.page, wt)).find((t) => t.id === setTab)?.title)
      .toBe('set')

    // A link that opens a new tab keeps the container, so the new page sees the container's cookie.
    const openerTab = await openInContainer(`${base}/opener`)
    await showTab(first.page, wt, openerTab)
    await clickLinkIn(currentApp, `${base}/opener`)
    await expect
      .poll(
        async () => (await browserTabs(first.page, wt)).find((t) => t.url.includes('from=link')),
        {
          timeout: 20_000
        }
      )
      .toMatchObject({ profileId: container!.id, title: 'who:work' })

    // Pick Tint before quitting; the choice and the container tabs come back after restart.
    await first.page.evaluate(() =>
      localStorage.setItem('forca.browserContainers.v1', JSON.stringify({ indicator: 'tint' }))
    )
    await session.close(currentApp)
    currentApp = undefined

    const second = await session.launch()
    currentApp = second.app
    const page = second.page
    await waitForSessionReady(page)
    await expect
      .poll(
        async () =>
          (await browserTabs(page, wt)).filter((t) => t.profileId === container!.id).length,
        {
          timeout: 30_000
        }
      )
      .toBeGreaterThanOrEqual(3)
    const restored = (await browserTabs(page, wt)).find((t) => t.url.includes('from=link'))!
    await showTab(page, wt, restored.id)
    await expect
      .poll(async () => (await browserTabs(page, wt)).find((t) => t.id === restored.id)?.title, {
        timeout: 20_000
      })
      .toBe('who:work')
    await expect(page.locator('[data-forca-container-indicator="tint"]').first()).toBeAttached()

    // Dot, picked in Settings › Browser › Default › Containers.
    await page.evaluate(() => {
      const store = window.__store!.getState()
      store.openSettingsTarget({
        pane: 'browser',
        repoId: null,
        sectionId: 'browser-session-cookies'
      })
      store.openSettingsPage()
    })
    await page
      .getByRole('button', { name: /^Containers/ })
      .first()
      .click()
    await page.getByRole('button', { name: 'Dot', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Dot', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    await page.evaluate(() => window.__store!.getState().setActiveView('terminal'))
    await expect(page.locator('[data-forca-container-indicator="dot"]').first()).toBeAttached()
  } finally {
    server.close()
    await session.dispose(currentApp)
    cleanupTestRepository(repoPath)
  }
})
