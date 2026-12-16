import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only (LOCAL-263): the dev badge's light follows the dev server's live-reload socket.
// A real Vite server runs in the test: a broken module turns the light red with Vite's error,
// and fixing it turns the light green again.

const PORT = 51_884
const GOOD =
  'if (import.meta.hot) import.meta.hot.accept()\nconst ok: number = 1\nconsole.log(ok)\n'
const BROKEN = 'if (import.meta.hot) import.meta.hot.accept()\nconst ok: number = ;\n'

test('build status: the dev badge light follows Vite builds', async ({ orcaPage }) => {
  // Why: it waits for a port scan, the page's live-reload socket and two rebuilds.
  test.setTimeout(120_000)
  const root = mkdtempSync(path.join(os.tmpdir(), 'forca-build-status-'))
  const entry = path.join(root, 'main.ts')
  writeFileSync(
    path.join(root, 'index.html'),
    '<!doctype html><title>Build 263</title><p>hi</p><script type="module" src="/main.ts"></script>'
  )
  writeFileSync(entry, GOOD)
  const { createServer } = await import('vite')
  const server = await createServer({
    root,
    configFile: false,
    logLevel: 'silent',
    server: { port: PORT, strictPort: true, host: '127.0.0.1' }
  })
  await server.listen()
  try {
    await waitForSessionReady(orcaPage)
    await orcaPage.evaluate((url) => {
      const state = window.__store?.getState()
      state?.createBrowserTab(state.activeWorktreeId ?? '', url, {
        browserRuntimeEnvironmentId: null
      })
    }, `http://127.0.0.1:${PORT}/`)

    const badge = orcaPage.locator('[data-forca-dev-badge]:visible')
    const light = badge.locator('[data-forca-build-status]')
    await expect(badge).toBeVisible({ timeout: 45_000 })
    await expect(light).toHaveAttribute('data-forca-build-status', 'ok', { timeout: 30_000 })

    writeFileSync(entry, BROKEN)
    await expect(light).toHaveAttribute('data-forca-build-status', 'error', { timeout: 30_000 })
    await expect(badge).toHaveAttribute('aria-label', /build failed: .*Unexpected token/)
    await badge.click()
    const menu = orcaPage.getByRole('menu')
    await expect(menu).toContainText('Build failed')
    await expect(menu.getByRole('menuitem', { name: 'Fix with agent' })).toBeVisible()
    await orcaPage.keyboard.press('Escape')

    writeFileSync(entry, GOOD)
    await expect(light).toHaveAttribute('data-forca-build-status', 'ok', { timeout: 30_000 })
  } finally {
    await server.close()
    rmSync(root, { recursive: true, force: true })
  }
})
