import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import {
  openLocalSiteWithBadge,
  pageCookies,
  runInPage,
  setPageCookie,
  type LocalSite
} from './local-site-pages'

// Forca fork only (LOCAL-272): the dev badge's "Reset this site…" asks first, then clears the
// local address's storage, IndexedDB, cache storage and service workers, and its cookies unless
// they are kept, and reloads the page.

const PORT = 51_896

// Fills every kind of site data the reset clears.
const FILL = `(async () => {
  localStorage.setItem('user', 'admin')
  sessionStorage.setItem('tab', 'a')
  await new Promise((resolve, reject) => {
    const open = indexedDB.open('app-db')
    open.onsuccess = () => { open.result.close(); resolve(true) }
    open.onerror = () => reject(open.error)
  })
  await (await caches.open('app-cache')).put('/cached', new Response('1'))
  await navigator.serviceWorker.register('/sw.js')
  await navigator.serviceWorker.ready
  return true
})()`

const READ = `(async () => ({
  local: localStorage.length,
  session: sessionStorage.length,
  databases: (await indexedDB.databases()).map((db) => db.name),
  caches: await caches.keys(),
  workers: (await navigator.serviceWorker.getRegistrations()).length
}))()`

const FULL = { local: 1, session: 1, databases: ['app-db'], caches: ['app-cache'], workers: 1 }
const EMPTY = { local: 0, session: 0, databases: [], caches: [], workers: 0 }

test('reset this site clears its data, keeping cookies when asked', async ({
  orcaPage,
  electronApp
}) => {
  // Why: it starts a real server in a terminal, waits for a port scan, then resets twice.
  test.setTimeout(150_000)
  let site: LocalSite | null = null
  try {
    site = await openLocalSiteWithBadge(orcaPage, electronApp, PORT, 'reset-site-272', {
      'sw.js': "self.addEventListener('fetch', () => {})"
    })
    const url = `http://127.0.0.1:${PORT}/`
    const read = () => runInPage(electronApp, PORT, READ).catch(() => null)
    const fill = async (): Promise<void> => {
      expect(await runInPage(electronApp, PORT, FILL)).toBe(true)
      await setPageCookie(electronApp, url, { name: 'sid', value: 'admin-sid', httpOnly: true })
      await expect.poll(read).toEqual(FULL)
    }
    const reset = async (keepCookies: boolean): Promise<void> => {
      await orcaPage.locator('[data-forca-dev-badge]:visible').click()
      await orcaPage.locator('[data-forca-reset-site]:visible').click()
      const dialog = orcaPage.locator('[data-forca-reset-site-dialog]:visible')
      await expect(dialog).toContainText('Reset http://127.0.0.1:51896?')
      if (keepCookies) {
        await dialog.locator('[data-forca-reset-keep-cookies]').click()
      }
      await dialog.getByRole('button', { name: 'Reset and reload' }).click()
      await expect(dialog).toHaveCount(0)
    }

    await fill()
    await reset(true)
    await expect.poll(read, { timeout: 20_000 }).toEqual(EMPTY)
    expect(await pageCookies(electronApp, url)).toEqual([
      { name: 'sid', value: 'admin-sid', httpOnly: true }
    ])

    await fill()
    await reset(false)
    await expect.poll(read, { timeout: 20_000 }).toEqual(EMPTY)
    await expect.poll(() => pageCookies(electronApp, url)).toEqual([])
  } finally {
    site?.stop()
  }
})
